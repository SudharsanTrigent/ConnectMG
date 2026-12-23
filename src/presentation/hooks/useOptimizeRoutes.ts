import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isValidPosition } from '../../core/geo';
import type { LatLng } from '../../core/geo';
import { DAYS } from '../../domain/callPlan';
import type { Day, ScheduledAgent, SchedulerDays } from '../../domain/callPlan';
import type { PlanRoutes } from '../../domain/planService';
import { createRouteQueue } from '../../domain/routeQueue';
import type { RouteDays, RouteDayState } from '../../domain/routeQueue';
import { totalAgents } from '../../domain/scheduleRules';
import type { SchedulerMode, SchedulerView } from '../../domain/scheduler';
import { MAX_NUMBERED_PINS } from '../map/mapBridge';
import type { RoutePin } from '../map/mapBridge';
import { useCallPlan } from '../providers/CallPlanProvider';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';
import { usePlanSend } from './usePlanSend';
import type { DayMark } from '../components/RouteDayChips';

export interface Banner {
  kind: 'dev' | 'info' | 'error';
  message: string;
  /** Show Retry, which sends again only when the rep taps it. */
  canRetry: boolean;
}

export interface OptimizeRoutesState {
  weekStart: string;
  mode: SchedulerMode;
  selectedDay: Day;
  counts: Record<Day, number>;
  marks: Partial<Record<Day, DayMark>>;
  routeDays: RouteDays;
  /** The stops of the selected day in the order shown. */
  stops: ScheduledAgent[];
  dayState: RouteDayState;
  line: LatLng[];
  pins: RoutePin[];
  selectedStop: string | null;
  sending: boolean;
  canSend: boolean;
  banner: Banner | null;
  selectDay: (day: Day) => void;
  selectStop: (agentNumber: string) => void;
  retryDay: () => void;
  send: () => void;
  dismissBanner: () => void;
}

const NO_LINE: LatLng[] = [];

const countsOf = (days: SchedulerDays): Record<Day, number> => ({
  MON: days.MON.length,
  TUE: days.TUE.length,
  WED: days.WED.length,
  THU: days.THU.length,
  FRI: days.FRI.length,
});

/** The numbered pins of a stop list: only agents with a valid position, numbered by place in the list. */
export function pinsOfStops(stops: ScheduledAgent[]): RoutePin[] {
  return stops
    .flatMap((agent, index) =>
      isValidPosition(agent.latitude, agent.longitude)
        ? [
            {
              number: index + 1,
              agentNumber: agent.agentNumber,
              latitude: agent.latitude as number,
              longitude: agent.longitude as number,
              status: agent.status,
            },
          ]
        : [],
    )
    .slice(0, MAX_NUMBERED_PINS);
}

/**
 * Optimize Routes (W2 to W4, W7): the queue asks every day with stops, Monday
 * first; the rep's scheduler is never changed; Create or Update goes through
 * the one plan service.
 */
export function useOptimizeRoutes(
  weekStart: string,
  mode: SchedulerMode,
  onDone: () => void,
): OptimizeRoutesState {
  const { session } = useSession();
  const { scheduler, planner } = useCallPlan();
  const { location } = useServices();
  const { sending, send: sendPlan } = usePlanSend();
  const queue = useMemo(
    () => createRouteQueue({ planner, session }),
    // A new week or mode opens a new queue; the effect below closes the old one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [planner, session, weekStart, mode],
  );
  const [view, setView] = useState<SchedulerView>(scheduler.view());
  const [routeDays, setRouteDays] = useState<RouteDays>(queue.states());
  const [origin, setOrigin] = useState<{ value: LatLng | null } | null>(null);
  const [selectedDay, setSelectedDay] = useState<Day>('MON');
  const [selectedStop, setSelectedStop] = useState<string | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const aliveRef = useRef(true);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    aliveRef.current = true;
    const stopScheduler = scheduler.subscribe(() => setView(scheduler.view()));
    const stopQueue = queue.subscribe(() => setRouteDays(queue.states()));
    // A server switch or a sign-out sends the rep back to Call Plan home.
    const stopServer = session.onServerChanged(() => doneRef.current());
    const stopSignOut = session.onSignedOut(() => doneRef.current());
    (async () => {
      if (scheduler.view().weekStart !== weekStart) {
        await scheduler.open(weekStart, mode);
      }
      setView(scheduler.view());
      // The tablet's position, else the last one held; with neither, no origin (W2 step 2).
      const fix = await location.currentPosition();
      const held = fix.ok ? fix.value : location.lastFix();
      if (aliveRef.current) {
        setOrigin({
          value: held
            ? { latitude: held.latitude, longitude: held.longitude }
            : null,
        });
      }
    })().catch(() => undefined);
    return () => {
      aliveRef.current = false;
      stopScheduler();
      stopQueue();
      stopServer();
      stopSignOut();
      queue.close();
    };
  }, [scheduler, queue, session, location, weekStart, mode]);

  const days = view.days;
  useEffect(() => {
    if (origin !== null && view.weekStart === weekStart) {
      queue.load(weekStart, days, origin.value);
    }
  }, [queue, origin, days, view.weekStart, weekStart]);

  const dayState = routeDays[selectedDay];
  const own = days[selectedDay];
  const stops = useMemo(
    () =>
      dayState.status === 'optimized' && dayState.route
        ? dayState.route.orderedStops
        : own,
    [dayState, own],
  );
  const pins = useMemo(() => pinsOfStops(stops), [stops]);
  const line = dayState.route ? dayState.route.path : NO_LINE;

  const marks = useMemo(() => {
    const out: Partial<Record<Day, DayMark>> = {};
    DAYS.forEach(day => {
      const status = routeDays[day].status;
      if (status === 'asking') {
        out[day] = 'loading';
      } else if (status === 'failed' || status === 'noRoute') {
        out[day] = 'notOptimized';
      }
    });
    return out;
  }, [routeDays]);

  const selectDay = useCallback(
    (day: Day) => {
      setSelectedDay(day);
      setSelectedStop(null);
      // A waiting day is asked next (NFR7.2); an idle or failed day is not asked by a tap.
      queue.prioritise(day);
    },
    [queue],
  );

  const send = useCallback(() => {
    setBanner(null);
    const routes: PlanRoutes = {};
    const states = queue.states();
    DAYS.forEach(day => {
      const state = states[day];
      if (state.status === 'optimized' && state.route) {
        routes[day] = {
          stopsKey: state.stopsKey,
          orderedStops: state.route.orderedStops,
        };
      }
    });
    sendPlan(routes)
      .then(outcome => {
        if (!aliveRef.current) {
          return;
        }
        if (outcome.kind === 'done') {
          doneRef.current();
        } else if (outcome.kind === 'blocked') {
          setBanner({ kind: 'dev', message: outcome.message, canRetry: false });
        } else if (outcome.kind === 'exists' || outcome.kind === 'empty') {
          setBanner({
            kind: 'info',
            message: outcome.message,
            canRetry: false,
          });
        } else if (outcome.kind === 'failed') {
          setBanner({
            kind: 'error',
            message: outcome.message,
            canRetry: true,
          });
        }
      })
      .catch(() => undefined);
  }, [queue, sendPlan]);

  return {
    weekStart,
    mode: view.weekStart === weekStart ? view.mode : mode,
    selectedDay,
    counts: countsOf(days),
    marks,
    routeDays,
    stops,
    dayState,
    line,
    pins,
    selectedStop,
    sending,
    canSend: totalAgents(days) > 0,
    banner,
    selectDay,
    selectStop: agentNumber =>
      setSelectedStop(current =>
        current === agentNumber ? null : agentNumber,
      ),
    retryDay: () => queue.retry(selectedDay),
    send,
    dismissBanner: () => setBanner(null),
  };
}
