import { RECENT_LIMIT } from '../config/settings';
import { fail, ok } from '../core/result';
import type { Result, ServerCode } from '../core/result';
import type { AgentStatus, RecentAgent } from '../domain/agents';
import * as localStore from './localStore';

/**
 * The two recently viewed lists (one per server) and the last viewed agent
 * (functional-spec W5). Memory first, written behind (performance-design).
 * Holds no credential, no position and no agent record.
 */
export const KEY_RECENT_TX = 'recentlyViewedAgentsTX';
export const KEY_RECENT_FL = 'recentlyViewedAgentsFL';
export const KEY_LAST_VIEWED = 'lastPlaceViewedID';

type Local = Pick<typeof localStore, 'readText' | 'writeText' | 'removeTexts'>;

export interface RecentStore {
  list(serverCode: ServerCode): Promise<RecentAgent[]>;
  add(serverCode: ServerCode, agent: RecentAgent): Promise<Result<void>>;
  /** The last viewed agent number, or null. */
  lastViewed(): Promise<string | null>;
  setLastViewed(agentNumber: string): Promise<Result<void>>;
  clearLastViewed(): Promise<void>;
  /** Drops what is held in memory and removes both lists and the last viewed agent. */
  clear(): Promise<void>;
}

const keyFor = (serverCode: ServerCode): string =>
  serverCode === 'TX' ? KEY_RECENT_TX : KEY_RECENT_FL;

function isStatus(value: unknown): value is AgentStatus {
  return value === 'A' || value === 'S' || value === 'C';
}

function readEntry(value: unknown): RecentAgent | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const entry = value as Record<string, unknown>;
  if (
    typeof entry.agentNumber !== 'string' ||
    entry.agentNumber.length === 0 ||
    typeof entry.name !== 'string' ||
    typeof entry.city !== 'string' ||
    typeof entry.state !== 'string' ||
    !isStatus(entry.status) ||
    typeof entry.viewedAt !== 'string'
  ) {
    return null;
  }
  return {
    agentNumber: entry.agentNumber,
    name: entry.name,
    city: entry.city,
    state: entry.state,
    status: entry.status,
    viewedAt: entry.viewedAt,
  };
}

/** An unreadable list is an empty list (W5 step 3). */
function parseList(text: string | null): RecentAgent[] {
  if (text === null) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map(readEntry)
      .filter((entry): entry is RecentAgent => entry !== null);
  } catch {
    return [];
  }
}

export function createRecentStore(local: Local = localStore): RecentStore {
  const held = new Map<ServerCode, RecentAgent[]>();

  async function list(serverCode: ServerCode): Promise<RecentAgent[]> {
    const cached = held.get(serverCode);
    if (cached) {
      return cached;
    }
    const loaded = parseList(await local.readText(keyFor(serverCode)));
    // A write made while this read was in progress wins.
    const current = held.get(serverCode) ?? loaded;
    held.set(serverCode, current);
    return current;
  }

  return {
    list,
    async add(serverCode, agent) {
      const existing = await list(serverCode);
      const next = [
        agent,
        ...existing.filter(item => item.agentNumber !== agent.agentNumber),
      ].slice(0, RECENT_LIMIT);
      held.set(serverCode, next);
      const saved = await local.writeText(
        keyFor(serverCode),
        JSON.stringify(next),
      );
      return saved.ok ? ok(undefined) : fail(saved.failure);
    },
    async lastViewed() {
      const text = await local.readText(KEY_LAST_VIEWED);
      return text && text.length > 0 ? text : null;
    },
    setLastViewed(agentNumber) {
      return local.writeText(KEY_LAST_VIEWED, agentNumber);
    },
    async clearLastViewed() {
      await local.removeTexts([KEY_LAST_VIEWED]);
    },
    async clear() {
      held.clear();
      await local.removeTexts([KEY_RECENT_TX, KEY_RECENT_FL, KEY_LAST_VIEWED]);
    },
  };
}
