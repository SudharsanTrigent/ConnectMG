import { fail } from '../core/result';
import type { Result } from '../core/result';
import { buildGetCallPlanCall, parseCallPlan } from '../data/callPlanSource';
import { gateway as appGateway } from '../data/gateway';
import type { ServerGateway } from '../data/gateway';
import { DAYS } from './callPlan';
import type { PlannedVisit, WeekPlanStatus } from './callPlan';
import { isCurrent, originOf } from './serverGuard';
import { session as appSession } from './session';
import type { Session } from './session';
import {
  fridayOf,
  isPastWeek,
  readRange as planRange,
  toCompact,
  parseIso,
  weeksOf,
} from './weeks';
import type { ReadRange } from './weeks';

/**
 * The one owner of getCallPlan (NFR7.5, NFR2.2). Two requests for the same
 * server, user and date range while one is in flight share that one call. A
 * reading is checked with the server guard when it ends: an answer for a server
 * that is no longer selected, or from before a sign-out, is dropped.
 */
export interface CallPlanReads {
  /** The current Monday to two months ahead. */
  range(): ReadRange;
  read(range: ReadRange): Promise<Result<PlannedVisit[]>>;
  /** One week alone, Monday to Friday. */
  readWeek(weekStart: string): Promise<Result<PlannedVisit[]>>;
}

export const MSG_STALE = 'The server changed while the plan was loading.';

export interface CallPlanReadsDeps {
  gateway: Pick<ServerGateway, 'send'>;
  session: Pick<Session, 'serverCode' | 'epoch' | 'currentUser'>;
  now: () => Date;
}

export function createCallPlanReads(
  overrides: Partial<CallPlanReadsDeps> = {},
): CallPlanReads {
  const deps: CallPlanReadsDeps = {
    gateway: appGateway,
    session: appSession,
    now: () => new Date(),
    ...overrides,
  };
  const inFlight = new Map<string, Promise<Result<PlannedVisit[]>>>();

  function read(range: ReadRange): Promise<Result<PlannedVisit[]>> {
    const user = deps.session.currentUser();
    if (!user) {
      return Promise.resolve(
        fail({ kind: 'notAllowed', reason: 'Sign in again' }),
      );
    }
    const origin = originOf(deps.session);
    const key = `${origin.serverCode}|${origin.epoch}|${user.username}|${range.start}|${range.end}`;
    const held = inFlight.get(key);
    if (held) {
      return held;
    }
    const start = parseIso(range.start);
    const end = parseIso(range.end);
    if (!start || !end) {
      return Promise.resolve(
        fail({ kind: 'invalid', message: 'The dates are not valid.' }),
      );
    }
    const call = buildGetCallPlanCall(
      origin.serverCode,
      user.username,
      toCompact(start),
      toCompact(end),
    );
    const work = deps.gateway
      .send(call, parseCallPlan)
      .then((result): Result<PlannedVisit[]> => {
        if (!isCurrent(origin, deps.session)) {
          return fail({ kind: 'notAllowed', reason: MSG_STALE });
        }
        return result;
      })
      .finally(() => {
        inFlight.delete(key);
      });
    inFlight.set(key, work);
    return work;
  }

  return {
    range: () => planRange(deps.now()),
    read,
    readWeek: weekStart => read({ start: weekStart, end: fridayOf(weekStart) }),
  };
}

/** The status of one week from the visits read for it. */
export function weekStatusOf(
  weekStart: string,
  visits: PlannedVisit[],
  today: Date,
): WeekPlanStatus {
  const friday = fridayOf(weekStart);
  const inWeek = visits.filter(v => v.date >= weekStart && v.date <= friday);
  return {
    weekStart,
    hasPlan: inWeek.length > 0,
    plannedDays: DAYS.filter(day => inWeek.some(v => v.day === day)),
    isPast: isPastWeek(weekStart, today),
  };
}

/** The status of every week of the range. */
export function weekStatusesOf(
  range: ReadRange,
  visits: PlannedVisit[],
  today: Date,
): Record<string, WeekPlanStatus> {
  const statuses: Record<string, WeekPlanStatus> = {};
  weeksOf(range).forEach(week => {
    statuses[week] = weekStatusOf(week, visits, today);
  });
  return statuses;
}
