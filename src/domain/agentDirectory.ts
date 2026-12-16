import {
  CHECKOUT_COUNT,
  CHECKOUT_RADIUS,
  NEARBY_COUNT,
  NEARBY_RADIUS,
  SEARCH_MAX_CHARS,
} from '../config/settings';
import { fail, ok } from '../core/result';
import type { Result, ServerCode } from '../core/result';
import {
  buildAgentAccessCall,
  buildLocationSearchCall,
  buildNameSearchCall,
  parseAgentAccessRow,
  parseAgentRecord,
  parseAgentRows,
} from '../data/agentsSource';
import type { Position } from '../data/agentsSource';
import { gateway as appGateway } from '../data/gateway';
import type { ServerGateway } from '../data/gateway';
import { createRecentStore } from '../data/recentStore';
import type { RecentStore } from '../data/recentStore';
import { isAgentNumberSearch } from './agents';
import type {
  AgentRecord,
  AgentStatus,
  AgentSummary,
  RecentAgent,
} from './agents';
import { isCurrent, originOf } from './serverGuard';
import { session as appSession } from './session';
import type { Session } from './session';

export interface AgentSearchFilter {
  centre: Position;
  /** 10 to 1000; the unit is still to be confirmed by the API owner. */
  radius: number;
  /** Omitted from the call when all three are chosen. */
  statuses: AgentStatus[];
  assignedToMe: boolean;
  /** Up to 200. */
  maxAgents: number;
}

export interface SearchOptions {
  signal?: AbortSignal;
}

/**
 * Contract C5 (reads). `update` is U6's and is not built here.
 * Additions made by U2: `loadRecent`, `addRecentlyViewed`, `setLastViewed`
 * and `lastViewed` (functional-spec W5).
 */
export interface AgentDirectory {
  nearby(position: Position): Promise<Result<AgentSummary[]>>;
  withinCheckOutRange(position: Position): Promise<Result<AgentSummary[]>>;
  search(filter: AgentSearchFilter): Promise<Result<AgentSummary[]>>;
  searchByNameOrNumber(
    text: string,
    options?: SearchOptions,
  ): Promise<Result<AgentSummary[]>>;
  record(
    agentNumber: string,
    forceRefresh?: boolean,
  ): Promise<Result<AgentRecord>>;
  /** The selected server's list from memory, newest first. Call `loadRecent` first. */
  recentlyViewed(): RecentAgent[];
  /** Reads the selected server's list from storage into memory and returns it. */
  loadRecent(): Promise<RecentAgent[]>;
  addRecentlyViewed(agent: AgentSummary): Promise<void>;
  setLastViewed(agentNumber: string): Promise<void>;
  lastViewed(): Promise<string | null>;
}

export interface AgentDirectoryDeps {
  gateway: Pick<ServerGateway, 'send'>;
  session: Pick<
    Session,
    'serverCode' | 'epoch' | 'currentUser' | 'onServerChanged' | 'onSignedOut'
  >;
  recent: RecentStore;
  now: () => Date;
}

export const MSG_RADIUS_RANGE = 'The radius must be from 10 to 1000.';

export function createAgentDirectory(
  overrides: Partial<AgentDirectoryDeps> = {},
): AgentDirectory {
  const deps: AgentDirectoryDeps = {
    gateway: appGateway,
    session: appSession,
    recent: createRecentStore(),
    now: () => new Date(),
    ...overrides,
  };
  const { session, recent } = deps;
  const cache = new Map<ServerCode, Map<string, AgentRecord>>();
  const mirror = new Map<ServerCode, RecentAgent[]>();

  // A server switch drops the record cache and the last viewed agent; each
  // server keeps its own recently viewed list (W5 step 5).
  session.onServerChanged(() => {
    cache.clear();
    recent.clearLastViewed();
  });
  // Sign-out drops everything held, including both lists.
  session.onSignedOut(() => {
    cache.clear();
    mirror.clear();
    recent.clear();
  });

  async function searchBy(
    position: Position,
    count: number,
    radius: number,
  ): Promise<Result<AgentSummary[]>> {
    const sent = await deps.gateway.send(
      buildLocationSearchCall(session.serverCode(), position, count, radius),
      parseAgentRows,
    );
    return sent.ok ? ok(sent.value.slice(0, count)) : sent;
  }

  return {
    nearby: position => searchBy(position, NEARBY_COUNT, NEARBY_RADIUS),
    withinCheckOutRange: position =>
      searchBy(position, CHECKOUT_COUNT, CHECKOUT_RADIUS),

    async search(filter) {
      if (!(filter.radius >= 10 && filter.radius <= 1000)) {
        return fail({
          kind: 'invalid',
          field: 'radius',
          message: MSG_RADIUS_RANGE,
        });
      }
      const extra: Record<string, string> = {};
      if (filter.assignedToMe) {
        // The rep's own login is the marketing rep filter.
        const user = session.currentUser();
        if (!user) {
          return fail({ kind: 'notAllowed', reason: 'Sign in again' });
        }
        extra.mkt_rep = user.username.toLowerCase();
      }
      const unique = Array.from(new Set(filter.statuses));
      if (unique.length > 0 && unique.length < 3) {
        extra.agent_current_status = unique.join('::');
      }
      const count = Math.min(Math.max(filter.maxAgents, 1), 200);
      return deps.gateway.send(
        buildLocationSearchCall(
          session.serverCode(),
          filter.centre,
          count,
          filter.radius,
          undefined,
          extra,
        ),
        parseAgentRows,
      );
    },

    async searchByNameOrNumber(text, options = {}) {
      const trimmed = text.trim().slice(0, SEARCH_MAX_CHARS).trim();
      if (trimmed.length === 0) {
        return ok([]);
      }
      const serverCode = session.serverCode();
      if (isAgentNumberSearch(trimmed)) {
        return deps.gateway.send(
          buildAgentAccessCall(serverCode, trimmed, options.signal),
          parseAgentAccessRow,
        );
      }
      return deps.gateway.send(
        buildNameSearchCall(serverCode, trimmed, options.signal),
        parseAgentRows,
      );
    },

    async record(agentNumber, forceRefresh = false) {
      const origin = originOf(session);
      const held = cache.get(origin.serverCode)?.get(agentNumber);
      if (held && !forceRefresh) {
        return ok(held);
      }
      const sent = await deps.gateway.send(
        buildAgentAccessCall(origin.serverCode, agentNumber),
        parseAgentRecord,
      );
      // Cached only under the server it started on, and only while that is
      // still the selected server (W7 step 2). The answer is still returned.
      if (sent.ok && isCurrent(origin, session)) {
        const perServer =
          cache.get(origin.serverCode) ?? new Map<string, AgentRecord>();
        perServer.set(agentNumber, sent.value);
        cache.set(origin.serverCode, perServer);
      }
      return sent;
    },

    recentlyViewed: () => mirror.get(session.serverCode()) ?? [],

    async loadRecent() {
      const origin = originOf(session);
      const list = await recent.list(origin.serverCode);
      if (isCurrent(origin, session)) {
        mirror.set(origin.serverCode, list);
      }
      return list;
    },

    async addRecentlyViewed(agent) {
      const origin = originOf(session);
      const entry: RecentAgent = {
        agentNumber: agent.agentNumber,
        name: agent.name,
        city: agent.city,
        state: agent.state,
        status: agent.status,
        viewedAt: deps.now().toISOString(),
      };
      await recent.add(origin.serverCode, entry);
      if (isCurrent(origin, session)) {
        mirror.set(origin.serverCode, await recent.list(origin.serverCode));
      }
    },

    async setLastViewed(agentNumber) {
      await recent.setLastViewed(agentNumber);
    },

    lastViewed: () => recent.lastViewed(),
  };
}

export const agentDirectory: AgentDirectory = createAgentDirectory();
