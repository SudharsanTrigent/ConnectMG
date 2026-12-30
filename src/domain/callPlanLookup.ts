import { HOME_REFRESH_SKIP_MS } from '../config/settings';
import { fail, ok } from '../core/result';
import type { Failure, Result } from '../core/result';
import { MISSING_COPY, planningStore as appStore } from '../data/planningStore';
import type { PlanningStore } from '../data/planningStore';
import type { CallPlanCopy, PlannedVisit } from './callPlan';
import { createCallPlanReads } from './callPlanReads';
import type { CallPlanReads } from './callPlanReads';
import { isCurrent, originOf } from './serverGuard';
import { session as appSession } from './session';
import type { Session } from './session';
import { toIso } from './weeks';

/** Contract C7 (completed by U4): today's visit id from the call plan copy. */
export interface CallPlanLookup {
  /** The visit id when the agent is on today's list (visit type C), else null (type A). */
  todaysVisitId(agentNumber: string): Promise<Result<string | null>>;
  /** Never rejects; keeps the old copy on a failure. */
  refresh(options?: {
    skipIfRecent?: boolean;
    /** Waits for a read already running, then reads again (after a plan changed). */
    force?: boolean;
  }): Promise<void>;
  /** The copy held now (for the Goals overlay); `missing` until one was read. */
  copy(): Promise<CallPlanCopy>;
}

export interface CallPlanLookupDeps {
  reads: CallPlanReads;
  store: PlanningStore;
  session: Pick<
    Session,
    'serverCode' | 'epoch' | 'currentUser' | 'onServerChanged' | 'onSignedOut'
  >;
  now: () => Date;
}

const localDate = (iso: string): string => toIso(new Date(iso));

export function createCallPlanLookup(
  overrides: Partial<CallPlanLookupDeps> = {},
): CallPlanLookup {
  const session = overrides.session ?? appSession;
  const deps: CallPlanLookupDeps = {
    reads: createCallPlanReads({ session }),
    store: appStore,
    now: () => new Date(),
    ...overrides,
    session,
  };
  let held: { key: string; copy: CallPlanCopy } | null = null;
  let running: Promise<Result<void>> | null = null;

  const keyOf = (): string | null => {
    const user = deps.session.currentUser();
    return user ? `${deps.session.serverCode()}|${user.username}` : null;
  };

  const clearHeld = (): void => {
    held = null;
  };
  deps.session.onSignedOut(() => {
    clearHeld();
    running = null;
  });
  deps.session.onServerChanged(() => {
    clearHeld();
    running = null;
    // The new server is read at once (W7 step 1).
    void refresh();
  });

  async function current(): Promise<CallPlanCopy> {
    const user = deps.session.currentUser();
    const key = keyOf();
    if (!user || key === null) {
      return MISSING_COPY;
    }
    if (held && held.key === key) {
      return held.copy;
    }
    const origin = originOf(deps.session);
    const copy = await deps.store.loadCopy(origin.serverCode, user.username);
    if (!isCurrent(origin, deps.session)) {
      return MISSING_COPY;
    }
    held = { key, copy };
    return copy;
  }

  async function save(
    origin: ReturnType<typeof originOf>,
    username: string,
    copy: CallPlanCopy,
  ): Promise<void> {
    if (!isCurrent(origin, deps.session)) {
      return;
    }
    held = { key: `${origin.serverCode}|${username}`, copy };
    await deps.store.saveCopy(origin.serverCode, username, copy);
  }

  function run(): Promise<Result<void>> {
    if (running) {
      return running;
    }
    const user = deps.session.currentUser();
    if (!user) {
      return Promise.resolve(
        fail({ kind: 'notAllowed', reason: 'Sign in again' }),
      );
    }
    const origin = originOf(deps.session);
    const range = deps.reads.range();
    const work = (async (): Promise<Result<void>> => {
      const before = await current();
      const read = await deps.reads.read(range);
      if (!isCurrent(origin, deps.session)) {
        return fail({ kind: 'notAllowed', reason: 'The server changed.' });
      }
      if (!read.ok) {
        // The old copy stays; it is marked as failed (W7 step 2).
        await save(origin, user.username, { ...before, status: 'error' });
        return fail(read.failure);
      }
      const visitsByDate: Record<string, PlannedVisit[]> = {};
      read.value
        .filter(v => v.date >= range.start && v.date <= range.end)
        .forEach(v => {
          visitsByDate[v.date] = [...(visitsByDate[v.date] ?? []), v];
        });
      await save(origin, user.username, {
        status: read.value.length === 0 ? 'empty' : 'loaded',
        loadedAt: deps.now().toISOString(),
        visitsByDate,
      });
      return ok(undefined);
    })().finally(() => {
      if (running === work) {
        running = null;
      }
    });
    running = work;
    return work;
  }

  async function refresh(
    options: { skipIfRecent?: boolean; force?: boolean } = {},
  ): Promise<void> {
    try {
      if (options.force && running) {
        // That read may have started before the plan changed.
        await running.catch(() => undefined);
      }
      if (options.skipIfRecent) {
        const copy = await current();
        if (
          (copy.status === 'loaded' || copy.status === 'empty') &&
          copy.loadedAt !== null &&
          deps.now().getTime() - new Date(copy.loadedAt).getTime() <
            HOME_REFRESH_SKIP_MS
        ) {
          return;
        }
      }
      await run();
    } catch {
      // A refresh never rejects.
    }
  }

  const isFresh = (copy: CallPlanCopy): boolean =>
    (copy.status === 'loaded' || copy.status === 'empty') &&
    copy.loadedAt !== null &&
    localDate(copy.loadedAt) === toIso(deps.now());

  return {
    refresh,
    copy: current,

    async todaysVisitId(agentNumber) {
      let copy = await current();
      if (!isFresh(copy)) {
        // A stale copy never sets the visit type: one shared refresh first (W7 step 4).
        let failure: Failure | null = null;
        try {
          const refreshed = await run();
          if (!refreshed.ok) {
            failure = refreshed.failure;
          }
        } catch {
          failure = { kind: 'network' };
        }
        if (failure !== null) {
          return fail(failure);
        }
        copy = await current();
        if (!isFresh(copy)) {
          return fail({ kind: 'network' });
        }
      }
      const today = toIso(deps.now());
      const visit = (copy.visitsByDate[today] ?? []).find(
        v => v.agentNumber === agentNumber,
      );
      return ok(visit && visit.visitId.length > 0 ? visit.visitId : null);
    },
  };
}
