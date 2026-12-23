import { fail, ok } from '../core/result';
import type { Result } from '../core/result';
import type { TickStore } from '../data/tickStore';
import { DAYS } from './callPlan';
import type { Day, PlannedVisit } from './callPlan';
import type { CallPlanReads } from './callPlanReads';
import { MSG_STALE } from './callPlanReads';
import { isCurrent, originOf } from './serverGuard';
import type { Session } from './session';
import { canTickWeek, tickKeyOf } from './ticks';
import { fridayOf } from './weeks';

export const MSG_PAST_WEEK_TICK = 'This week is over. Ticks cannot be changed.';

/** One week of the Work view (functional-spec Data Shapes). */
export interface WorkWeek {
  weekStart: string;
  isPast: boolean;
  /** The week's visits by day, in the order the server gave them. */
  days: Record<Day, PlannedVisit[]>;
  /** Tick keys of the visited rows. Always empty in a past week. */
  ticks: Set<string>;
}

export interface WorkService {
  /** Called when Work opens: removes the ticks of finished weeks. */
  open(): Promise<void>;
  readWeek(weekStart: string): Promise<Result<WorkWeek>>;
  /** Saves one tick on the tablet. No server call. A past week refuses. */
  setTick(
    weekStart: string,
    visit: PlannedVisit,
    ticked: boolean,
  ): Promise<Result<void>>;
}

export interface WorkServiceDeps {
  reads: Pick<CallPlanReads, 'readWeek'>;
  ticks: Pick<TickStore, 'cleanup' | 'pruneWeek' | 'set'>;
  session: Pick<Session, 'serverCode' | 'epoch' | 'currentUser'>;
  now: () => Date;
}

export function createWorkService(deps: WorkServiceDeps): WorkService {
  return {
    async open() {
      await deps.ticks.cleanup();
    },

    async readWeek(weekStart) {
      const user = deps.session.currentUser();
      if (!user) {
        return fail({ kind: 'notAllowed', reason: 'Sign in again' });
      }
      const origin = originOf(deps.session);
      const read = await deps.reads.readWeek(weekStart);
      if (!read.ok) {
        return fail(read.failure);
      }
      const friday = fridayOf(weekStart);
      const days = { MON: [], TUE: [], WED: [], THU: [], FRI: [] } as Record<
        Day,
        PlannedVisit[]
      >;
      read.value
        .filter(v => v.date >= weekStart && v.date <= friday)
        .forEach(v => days[v.day].push(v));
      const allVisits = DAYS.flatMap(day => days[day]);
      const isPast = !canTickWeek(weekStart, deps.now());
      let ticks = new Set<string>();
      if (!isPast) {
        // Ticks whose visit left the week are dropped, the rest restored.
        ticks = await deps.ticks.pruneWeek(
          origin.serverCode,
          user.username,
          weekStart,
          new Set(allVisits.map(tickKeyOf)),
        );
      }
      if (!isCurrent(origin, deps.session)) {
        return fail({ kind: 'notAllowed', reason: MSG_STALE });
      }
      return ok({ weekStart, isPast, days, ticks });
    },

    async setTick(weekStart, visit, ticked) {
      if (!canTickWeek(weekStart, deps.now())) {
        return fail({ kind: 'notAllowed', reason: MSG_PAST_WEEK_TICK });
      }
      const user = deps.session.currentUser();
      if (!user) {
        return fail({ kind: 'notAllowed', reason: 'Sign in again' });
      }
      return deps.ticks.set(
        deps.session.serverCode(),
        user.username,
        weekStart,
        tickKeyOf(visit),
        ticked,
      );
    },
  };
}
