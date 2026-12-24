import type { LatLng } from '../core/geo';
import { failureMessage } from '../core/result';
import type { Failure } from '../core/result';
import { DAYS } from './callPlan';
import type { Day, ScheduledAgent } from './callPlan';
import { NO_ROUTE_FIELD, stopsKeyOf } from './routePlanner';
import type { DayRoute, RoutePlanner } from './routePlanner';
import { isCurrent, originOf } from './serverGuard';
import type { Session } from './session';

export type RouteDayStatus =
  | 'idle'
  | 'asking'
  | 'optimized'
  | 'failed'
  | 'noRoute';

/** The state of one day's route (functional-spec Data Shapes). Held in memory only. */
export interface RouteDayState {
  status: RouteDayStatus;
  /** The day's agent numbers, in the rep's order, when the request was made. */
  stopsKey: string;
  route?: DayRoute;
  failure?: Failure;
  /** The plain sentence shown on the day for `failed` and `noRoute`. */
  message?: string;
}

export type RouteDays = Record<Day, RouteDayState>;

/**
 * One queue per open screen (performance-design, Route Request Queue). Days
 * with stops are asked one at a time, Monday to Friday; a tapped or retried
 * day goes to the front. A result is applied only while the week, the server
 * and the sign-out epoch it started under are unchanged and the queue is open.
 */
export interface RouteQueue {
  /** Sets the week's stops and queues every day that has stops and no current result. */
  load(
    weekStart: string,
    stops: Record<Day, ScheduledAgent[]>,
    origin: LatLng | null,
  ): void;
  /** A waiting day is asked next. */
  prioritise(day: Day): void;
  /** A failed day is asked again, next. */
  retry(day: Day): void;
  states(): RouteDays;
  subscribe(listener: () => void): () => void;
  /** Aborts the running request, empties the queue and the results. */
  close(): void;
}

export interface RouteQueueDeps {
  planner: RoutePlanner;
  session: Pick<
    Session,
    'serverCode' | 'epoch' | 'onServerChanged' | 'onSignedOut'
  >;
}

const noStops = (): Record<Day, ScheduledAgent[]> => ({
  MON: [],
  TUE: [],
  WED: [],
  THU: [],
  FRI: [],
});

export function createRouteQueue(deps: RouteQueueDeps): RouteQueue {
  let week = '';
  let stops = noStops();
  let origin: LatLng | null = null;
  let closed = false;
  let runId = 0;
  let running: { id: number; day: Day; controller: AbortController } | null =
    null;
  let queue: Day[] = [];
  const results = new Map<string, RouteDayState>();
  const listeners = new Set<() => void>();

  const keyOf = (day: Day): string => `${week}|${day}`;
  const emit = (): void => Array.from(listeners).forEach(l => l());

  function abortRunning(): void {
    if (running) {
      runId += 1;
      running.controller.abort();
      running = null;
    }
  }

  function apply(
    day: Day,
    stopsKey: string,
    result: Awaited<ReturnType<RoutePlanner['routeForDay']>>,
  ): void {
    if (result.ok) {
      results.set(keyOf(day), {
        status: 'optimized',
        stopsKey,
        route: result.value,
      });
      return;
    }
    const failure = result.failure;
    if (failure.kind === 'invalid' && failure.field === NO_ROUTE_FIELD) {
      results.set(keyOf(day), {
        status: 'noRoute',
        stopsKey,
        failure,
        message: failure.message,
      });
    } else {
      results.set(keyOf(day), {
        status: 'failed',
        stopsKey,
        failure,
        message: failureMessage(failure),
      });
    }
  }

  function pump(): void {
    if (closed || running || queue.length === 0) {
      return;
    }
    const day = queue.shift() as Day;
    const list = stops[day];
    if (list.length === 0) {
      results.delete(keyOf(day));
      pump();
      return;
    }
    const stopsKey = stopsKeyOf(list);
    const started = originOf(deps.session);
    const startedWeek = week;
    const id = ++runId;
    const controller = new AbortController();
    running = { id, day, controller };
    results.set(keyOf(day), { status: 'asking', stopsKey });
    emit();
    const finish = (
      result: Awaited<ReturnType<RoutePlanner['routeForDay']>>,
    ): void => {
      // A late answer for another run, week, server or sign-out is dropped.
      if (
        closed ||
        running?.id !== id ||
        week !== startedWeek ||
        !isCurrent(started, deps.session)
      ) {
        return;
      }
      running = null;
      apply(day, stopsKey, result);
      emit();
      pump();
    };
    deps.planner
      .routeForDay(list, origin, controller.signal)
      .then(finish, () => finish({ ok: false, failure: { kind: 'network' } }));
  }

  const queueFront = (day: Day): void => {
    queue = [day, ...queue.filter(d => d !== day)];
  };

  const stopListening = [
    deps.session.onServerChanged(() => close()),
    deps.session.onSignedOut(() => close()),
  ];

  function close(): void {
    if (closed) {
      return;
    }
    closed = true;
    abortRunning();
    queue = [];
    results.clear();
    stopListening.forEach(stop => stop());
    emit();
  }

  return {
    load(weekStart, nextStops, nextOrigin) {
      if (closed) {
        return;
      }
      if (week !== weekStart) {
        abortRunning();
        queue = [];
        results.clear();
        week = weekStart;
      }
      stops = { ...nextStops };
      origin = nextOrigin;
      DAYS.forEach(day => {
        const list = stops[day];
        const existing = results.get(keyOf(day));
        if (list.length === 0) {
          results.delete(keyOf(day));
          queue = queue.filter(d => d !== day);
          if (running?.day === day) {
            abortRunning();
          }
          return;
        }
        if (existing && existing.stopsKey === stopsKeyOf(list)) {
          return;
        }
        // The day's agents changed since the last request: ask again.
        if (running?.day === day) {
          abortRunning();
        }
        results.set(keyOf(day), {
          status: 'asking',
          stopsKey: stopsKeyOf(list),
        });
        if (!queue.includes(day)) {
          queue.push(day);
        }
      });
      emit();
      pump();
    },

    prioritise(day) {
      if (queue.includes(day)) {
        queueFront(day);
      }
    },

    retry(day) {
      const state = results.get(keyOf(day));
      if (!state || state.status !== 'failed' || stops[day].length === 0) {
        return;
      }
      results.set(keyOf(day), { status: 'asking', stopsKey: state.stopsKey });
      queueFront(day);
      emit();
      pump();
    },

    states() {
      const out = {} as RouteDays;
      DAYS.forEach(day => {
        out[day] = results.get(keyOf(day)) ?? {
          status: 'idle',
          stopsKey: stopsKeyOf(stops[day]),
        };
      });
      return out;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    close,
  };
}
