import { fail, ok } from '../core/result';
import type { Result } from '../core/result';
import { buildUpdateVisitsCall } from '../data/callPlanSource';
import { gateway as appGateway } from '../data/gateway';
import type { ServerGateway } from '../data/gateway';
import { planningStore as appStore } from '../data/planningStore';
import type { PlanningStore } from '../data/planningStore';
import type { AgentSummary } from './agents';
import type { Day, SchedulerDays } from './callPlan';
import { createCallPlanLookup } from './callPlanLookup';
import type { CallPlanLookup } from './callPlanLookup';
import { createCallPlanReads } from './callPlanReads';
import type { CallPlanReads } from './callPlanReads';
import {
  addAgent,
  cloneDays,
  daysFromVisits,
  dayOfAgent,
  emptyDays,
  mergeRead,
  removeAgent,
  reorderDay,
} from './scheduleRules';
import { isCurrent, originOf } from './serverGuard';
import { session as appSession } from './session';
import type { Session } from './session';

export const MSG_DEV_NOTICE =
  'This change was not sent to the server because this is a development build.';
export const MSG_REMOVE_BUSY = 'A change is already being sent.';
export const MSG_STALE_SCHEDULER = 'The server changed. Try again.';

export type SchedulerMode = 'create' | 'edit';

export interface SchedulerView {
  /** The Monday of the open week, or null before `open`. */
  weekStart: string | null;
  mode: SchedulerMode;
  days: SchedulerDays;
  selectedDay: Day;
  /** True while an updateVisits call runs: remove controls are disabled. */
  removing: boolean;
  /** The development notice, or null. */
  notice: string | null;
}

/**
 * Contract C8 (completed by U4). `mode`, `week`, `add`, `remove`, `reorder`,
 * `persist` and `clear` are the contract; the rest is what the screens need.
 */
export interface Scheduler {
  mode(): SchedulerMode;
  week(): { weekStart: string; days: SchedulerDays };
  add(day: Day, agent: AgentSummary): Result<void>;
  remove(day: Day, agentNumber: string): Promise<Result<void>>;
  reorder(day: Day, from: number, to: number): void;
  persist(): Promise<void>;
  clear(weekStart: string): Promise<void>;

  /** Saves the open week, then opens another with its saved tablet entries. */
  open(weekStart: string, mode: SchedulerMode): Promise<void>;
  /** Applies a read of the week's saved visits with the Edit-mode merge. */
  applyRead(visits: Parameters<typeof daysFromVisits>[0]): void;
  selectDay(day: Day): void;
  dismissNotice(): void;
  view(): SchedulerView;
  subscribe(listener: () => void): () => void;
}

export interface SchedulerDeps {
  gateway: Pick<ServerGateway, 'send'>;
  session: Pick<
    Session,
    'serverCode' | 'epoch' | 'currentUser' | 'onServerChanged' | 'onSignedOut'
  >;
  store: PlanningStore;
  reads: CallPlanReads;
  lookup: Pick<CallPlanLookup, 'refresh'>;
}

export function createScheduler(
  overrides: Partial<SchedulerDeps> = {},
): Scheduler {
  const session = overrides.session ?? appSession;
  const reads = overrides.reads ?? createCallPlanReads({ session });
  const deps: SchedulerDeps = {
    gateway: appGateway,
    store: appStore,
    lookup: createCallPlanLookup({ session, reads }),
    ...overrides,
    session,
    reads,
  };

  let state: SchedulerView = blank();
  const listeners = new Set<() => void>();

  function blank(): SchedulerView {
    return {
      weekStart: null,
      mode: 'create',
      days: emptyDays(),
      selectedDay: 'MON',
      removing: false,
      notice: null,
    };
  }

  const set = (patch: Partial<SchedulerView>): void => {
    state = { ...state, ...patch };
    Array.from(listeners).forEach(listener => listener());
  };

  // A server switch or a sign-out drops the open week from memory.
  deps.session.onServerChanged(() => set(blank()));
  deps.session.onSignedOut(() => set(blank()));

  async function persist(): Promise<void> {
    const user = deps.session.currentUser();
    if (!user || state.weekStart === null) {
      return;
    }
    await deps.store.saveSchedulerWeek(
      deps.session.serverCode(),
      user.username,
      {
        weekStart: state.weekStart,
        days: state.days,
        selectedDay: state.selectedDay,
      },
    );
  }

  function applyRead(visits: Parameters<typeof daysFromVisits>[0]): void {
    set({ days: mergeRead(state.days, daysFromVisits(visits)) });
    void persist();
  }

  /** Reads the open week again and merges it; true when the read worked. */
  async function reread(): Promise<Result<SchedulerDays>> {
    if (state.weekStart === null) {
      return fail({ kind: 'network' });
    }
    const week = state.weekStart;
    const origin = originOf(deps.session);
    const read = await deps.reads.readWeek(week);
    if (!isCurrent(origin, deps.session) || state.weekStart !== week) {
      return fail({ kind: 'notAllowed', reason: MSG_STALE_SCHEDULER });
    }
    if (!read.ok) {
      return fail(read.failure);
    }
    applyRead(read.value);
    return ok(state.days);
  }

  function removeLocal(day: Day, agentNumber: string): void {
    set({ days: removeAgent(state.days, day, agentNumber) });
    void persist();
  }

  return {
    mode: () => state.mode,
    week: () => ({
      weekStart: state.weekStart ?? '',
      days: cloneDays(state.days),
    }),
    view: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    add(day, agent) {
      const added = addAgent(state.days, day, agent);
      if (!added.ok) {
        return fail(added.failure);
      }
      set({ days: added.value });
      void persist();
      return ok(undefined);
    },

    async remove(day, agentNumber) {
      const agent = state.days[day].find(a => a.agentNumber === agentNumber);
      if (!agent) {
        return ok(undefined);
      }
      if (state.removing) {
        return fail({ kind: 'notAllowed', reason: MSG_REMOVE_BUSY });
      }
      const saved = agent.savedVisitId;
      if (state.mode !== 'edit' || saved === undefined) {
        // Added on the tablet: removed on the tablet only.
        removeLocal(day, agentNumber);
        return ok(undefined);
      }
      const user = deps.session.currentUser();
      if (!user) {
        return fail({ kind: 'notAllowed', reason: 'Sign in again' });
      }
      const origin = originOf(deps.session);
      set({ removing: true });
      try {
        const sent = await deps.gateway.send(
          buildUpdateVisitsCall(origin.serverCode, user.username, [saved]),
          () => undefined,
        );
        if (!isCurrent(origin, deps.session)) {
          return fail({ kind: 'notAllowed', reason: MSG_STALE_SCHEDULER });
        }
        if (sent.ok) {
          // Release build: read the week again so the screen matches the server.
          removeLocal(day, agentNumber);
          await reread();
          void deps.lookup.refresh({ force: true });
          return ok(undefined);
        }
        if (
          sent.failure.kind === 'blockedByGuard' &&
          sent.failure.actionKey === 'updateVisits'
        ) {
          // Development path: removed on the tablet, a notice, no re-read.
          removeLocal(day, agentNumber);
          set({ notice: MSG_DEV_NOTICE });
          return ok(undefined);
        }
        if (sent.failure.kind === 'network') {
          // The call may have worked before the timeout: read before putting it back.
          const read = await reread();
          if (read.ok && dayOfAgent(read.value, agentNumber) === null) {
            void deps.lookup.refresh({ force: true });
            return ok(undefined);
          }
        }
        // The agent was never taken off the day list, so it is back where it was.
        return fail(sent.failure);
      } finally {
        set({ removing: false });
      }
    },

    reorder(day, from, to) {
      const next = reorderDay(state.days, day, from, to);
      if (next !== state.days) {
        set({ days: next });
        void persist();
      }
    },

    persist,

    async clear(weekStart) {
      const user = deps.session.currentUser();
      if (state.weekStart === weekStart) {
        set({ days: emptyDays(), selectedDay: 'MON', notice: null });
      }
      if (user) {
        await deps.store.removeSchedulerWeek(
          deps.session.serverCode(),
          user.username,
          weekStart,
        );
      }
    },

    async open(weekStart, mode) {
      await persist();
      const user = deps.session.currentUser();
      const origin = originOf(deps.session);
      const saved = user
        ? (await deps.store.loadScheduler(origin.serverCode, user.username))[
            weekStart
          ]
        : undefined;
      if (!isCurrent(origin, deps.session)) {
        return;
      }
      set({
        weekStart,
        mode,
        days: saved ? saved.days : emptyDays(),
        selectedDay: saved ? saved.selectedDay : 'MON',
        removing: false,
        notice: null,
      });
    },

    applyRead,

    selectDay(day) {
      set({ selectedDay: day });
      void persist();
    },

    dismissNotice() {
      set({ notice: null });
    },
  };
}
