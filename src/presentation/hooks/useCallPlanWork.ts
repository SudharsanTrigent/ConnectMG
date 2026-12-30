import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isValidPosition } from '../../core/geo';
import type { LatLng } from '../../core/geo';
import { failureMessage } from '../../core/result';
import { DAYS } from '../../domain/callPlan';
import type { Day, PlannedVisit, ScheduledAgent } from '../../domain/callPlan';
import { createRouteQueue } from '../../domain/routeQueue';
import type { RouteDays } from '../../domain/routeQueue';
import { visitToAgent } from '../../domain/scheduleRules';
import { isCurrent, originOf } from '../../domain/serverGuard';
import { tickKeyOf, visitedLine } from '../../domain/ticks';
import { shiftWeek } from '../../domain/weeks';
import type { WorkWeek } from '../../domain/workWeek';
import { MAX_NUMBERED_PINS } from '../map/mapBridge';
import type { RoutePin } from '../map/mapBridge';
import { useCallPlan } from '../providers/CallPlanProvider';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';
import { onCallPlanTabPressed } from '../navigation/callPlanTabPress';
import { useReturnToView } from './useReturnToView';
import { statusOfText } from '../../domain/callPlan';

export type WorkStatus = 'loading' | 'ready' | 'empty' | 'error';

export interface CallPlanWorkState {
  weekStart: string;
  status: WorkStatus;
  /** The failure message of the last week read. */
  error: string | null;
  isPast: boolean;
  selectedDay: Day;
  counts: Record<Day, number>;
  visits: PlannedVisit[];
  ticks: ReadonlySet<string>;
  /** "N of M visited" for the selected day. */
  visitedText: string;
  selectedVisit: string | null;
  routeDays: RouteDays;
  /** The message of the selected day's route line when it failed, else null. */
  lineError: string | null;
  line: LatLng[];
  pins: RoutePin[];
  tickedAgents: string[];
  selectedAgent: string | null;
  /** A tick that could not be saved. */
  tickMessage: string | null;
  selectDay: (day: Day) => void;
  selectVisit: (visitId: string) => void;
  selectAgent: (agentNumber: string) => void;
  toggleTick: (visit: PlannedVisit) => void;
  previousWeek: () => void;
  nextWeek: () => void;
  retryWeek: () => void;
  retryLine: () => void;
}

const NO_LINE: LatLng[] = [];

const emptyVisits = (): Record<Day, PlannedVisit[]> => ({
  MON: [],
  TUE: [],
  WED: [],
  THU: [],
  FRI: [],
});

// One shared value, so an unread week does not change identity on every render.
const EMPTY_DAYS = emptyVisits();

const noStops = (): Record<Day, ScheduledAgent[]> => ({
  MON: [],
  TUE: [],
  WED: [],
  THU: [],
  FRI: [],
});

/** The numbered pins of a day's visits; the numbers follow the saved list order. */
export function pinsOfVisits(visits: PlannedVisit[]): RoutePin[] {
  return visits
    .flatMap((visit, index) =>
      isValidPosition(visit.latitude, visit.longitude)
        ? [
            {
              number: index + 1,
              agentNumber: visit.agentNumber,
              latitude: visit.latitude as number,
              longitude: visit.longitude as number,
              status: statusOfText(visit.status),
            },
          ]
        : [],
    )
    .slice(0, MAX_NUMBERED_PINS);
}

/**
 * The Work view (W5 to W7): the week from the server, ticks on the tablet, and
 * the route line of each day. A late answer for another week is dropped.
 */
export function useCallPlanWork(
  initialWeek: string,
  onWeekChange?: (weekStart: string) => void,
  onLeave?: () => void,
): CallPlanWorkState {
  const { session } = useSession();
  const { work, planner } = useCallPlan();
  const { location } = useServices();
  const queue = useMemo(
    () => createRouteQueue({ planner, session }),
    [planner, session],
  );
  const [weekStart, setWeekStart] = useState(initialWeek);
  const [week, setWeek] = useState<WorkWeek | null>(null);
  const [status, setStatus] = useState<WorkStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [ticks, setTicks] = useState<ReadonlySet<string>>(new Set());
  const [selectedDay, setSelectedDay] = useState<Day>('MON');
  const [selectedVisit, setSelectedVisit] = useState<string | null>(null);
  const [routeDays, setRouteDays] = useState<RouteDays>(queue.states());
  const [tickMessage, setTickMessage] = useState<string | null>(null);
  const aliveRef = useRef(true);
  const runRef = useRef(0);
  const ticksRef = useRef(ticks);
  ticksRef.current = ticks;
  const originRef = useRef<Promise<LatLng | null> | null>(null);
  const leaveRef = useRef(onLeave);
  leaveRef.current = onLeave;

  const load = useCallback(
    async (target: string) => {
      const id = ++runRef.current;
      const started = originOf(session);
      setWeekStart(target);
      setStatus('loading');
      setError(null);
      setSelectedDay('MON');
      setSelectedVisit(null);
      // The old week's route requests and results are dropped at once (NFR2.3).
      queue.load(target, noStops(), null);
      const read = await work.readWeek(target);
      if (
        !aliveRef.current ||
        id !== runRef.current ||
        !isCurrent(started, session)
      ) {
        return;
      }
      if (!read.ok) {
        setError(failureMessage(read.failure));
        setStatus('error');
        return;
      }
      const loaded = read.value;
      setWeek(loaded);
      setTicks(new Set(loaded.ticks));
      const all = DAYS.flatMap(day => loaded.days[day]);
      setStatus(all.length === 0 ? 'empty' : 'ready');
      const origin = await (originRef.current ?? Promise.resolve(null));
      if (
        !aliveRef.current ||
        id !== runRef.current ||
        !isCurrent(started, session)
      ) {
        return;
      }
      const stops = noStops();
      DAYS.forEach(day => {
        stops[day] = loaded.days[day].map(visitToAgent);
      });
      queue.load(target, stops, origin);
    },
    [queue, session, work],
  );

  useEffect(() => {
    aliveRef.current = true;
    const stopQueue = queue.subscribe(() => setRouteDays(queue.states()));
    // A server switch or a sign-out ends the view (the queue closes itself).
    const stopServer = session.onServerChanged(() => leaveRef.current?.());
    const stopSignOut = session.onSignedOut(() => leaveRef.current?.());
    originRef.current = (async () => {
      const fix = await location.currentPosition();
      const held = fix.ok ? fix.value : location.lastFix();
      return held
        ? { latitude: held.latitude, longitude: held.longitude }
        : null;
    })().catch(() => null);
    work.open().catch(() => undefined);
    load(initialWeek).catch(() => undefined);
    return () => {
      aliveRef.current = false;
      stopQueue();
      stopServer();
      stopSignOut();
      queue.close();
    };
    // The first week is loaded once per screen; the arrows load the others.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue, session, location, work]);

  // Coming back to the Work view reads the week again.
  const weekRef = useRef(weekStart);
  weekRef.current = weekStart;
  useReturnToView(() => {
    load(weekRef.current).catch(() => undefined);
  });
  const reloadRef = useRef(() => {});
  reloadRef.current = () => {
    load(weekRef.current).catch(() => undefined);
  };
  useEffect(() => onCallPlanTabPressed(() => reloadRef.current()), []);

  const move = useCallback(
    (delta: number) => {
      const target = shiftWeek(weekStart, delta);
      onWeekChange?.(target);
      load(target).catch(() => undefined);
    },
    [weekStart, load, onWeekChange],
  );

  const days = week ? week.days : EMPTY_DAYS;
  const visits = days[selectedDay];
  const dayState = routeDays[selectedDay];
  const line = dayState.route ? dayState.route.path : NO_LINE;
  const pins = useMemo(() => pinsOfVisits(visits), [visits]);
  const tickedAgents = useMemo(
    () =>
      DAYS.flatMap(day => days[day])
        .filter(visit => ticks.has(tickKeyOf(visit)))
        .map(visit => visit.agentNumber),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [week, ticks],
  );
  const selectedAgent =
    visits.find(visit => visit.visitId === selectedVisit)?.agentNumber ?? null;

  const toggleTick = useCallback(
    (visit: PlannedVisit) => {
      if (!week || week.isPast || status !== 'ready') {
        return;
      }
      const key = tickKeyOf(visit);
      const next = !ticksRef.current.has(key);
      const apply = (value: boolean) =>
        setTicks(current => {
          const copy = new Set(current);
          if (value) {
            copy.add(key);
          } else {
            copy.delete(key);
          }
          return copy;
        });
      // The screen changes at once; the tablet write follows (NFR7.4).
      apply(next);
      setTickMessage(null);
      work
        .setTick(week.weekStart, visit, next)
        .then(result => {
          if (!result.ok && aliveRef.current) {
            apply(!next);
            setTickMessage(failureMessage(result.failure));
          }
        })
        .catch(() => undefined);
    },
    [week, status, work],
  );

  return {
    weekStart,
    status,
    error,
    isPast: week ? week.isPast : false,
    selectedDay,
    counts: {
      MON: days.MON.length,
      TUE: days.TUE.length,
      WED: days.WED.length,
      THU: days.THU.length,
      FRI: days.FRI.length,
    },
    visits,
    ticks,
    visitedText: visitedLine(visits, ticks),
    selectedVisit,
    routeDays,
    lineError: dayState.status === 'failed' ? dayState.message ?? null : null,
    line,
    pins,
    tickedAgents,
    selectedAgent,
    tickMessage,
    selectDay: day => {
      setSelectedDay(day);
      setSelectedVisit(null);
      queue.prioritise(day);
    },
    selectVisit: visitId =>
      setSelectedVisit(current => (current === visitId ? null : visitId)),
    selectAgent: agentNumber => {
      const found = visits.find(visit => visit.agentNumber === agentNumber);
      if (found) {
        setSelectedVisit(found.visitId);
      }
    },
    toggleTick,
    previousWeek: () => move(-1),
    nextWeek: () => move(1),
    retryWeek: () => {
      load(weekStart).catch(() => undefined);
    },
    retryLine: () => queue.retry(selectedDay),
  };
}
