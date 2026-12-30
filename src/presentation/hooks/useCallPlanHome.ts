import { useCallback, useEffect, useRef, useState } from 'react';
import { failureMessage } from '../../core/result';
import type { Failure } from '../../core/result';
import type { WeekPlanStatus } from '../../domain/callPlan';
import { weekStatusOf, weekStatusesOf } from '../../domain/callPlanReads';
import { isCurrent, originOf } from '../../domain/serverGuard';
import { mondayIso, shiftWeek, weekInRange } from '../../domain/weeks';
import type { WeekActions } from '../../domain/weekActions';
import { weekActions } from '../../domain/weekActions';
import { useCallPlan } from '../providers/CallPlanProvider';
import { onCallPlanTabPressed } from '../navigation/callPlanTabPress';
import { useReturnToView } from './useReturnToView';
import { useSession } from '../providers/SessionProvider';

export interface CallPlanHome {
  /** The Monday of the selected week. */
  weekStart: string;
  /** What is known about the selected week, or null when it was not read. */
  status: WeekPlanStatus | null;
  actions: WeekActions;
  /** True while the range or a single week is being read. */
  loading: boolean;
  /** The failure message of the last read, or null. */
  message: string | null;
  /** Weeks from the current week onward that have a plan, by week start. */
  upcoming: WeekPlanStatus[];
  /** True once the range read finished at least once. */
  loaded: boolean;
  goPrevious: () => void;
  goNext: () => void;
  selectWeek: (weekStart: string) => void;
  retry: () => void;
}

/**
 * The week picker of Call Plan home (W1): reads the range once, marks the weeks
 * with a plan, and reads a single week alone when it is outside the range.
 * A week that was not read offers no action, so a plan is never created over an
 * unknown week.
 */
export function useCallPlanHome(): CallPlanHome {
  const { session } = useSession();
  const { reads, lookup, now, store } = useCallPlan();
  const [weekStart, setWeekStart] = useState(() => mondayIso(now()));
  const [statuses, setStatuses] = useState<Record<string, WeekPlanStatus>>({});
  const [rangeLoading, setRangeLoading] = useState(true);
  const [weekLoading, setWeekLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const aliveRef = useRef(true);
  const runRef = useRef(0);
  const weekRunRef = useRef(0);
  const weekRef = useRef(weekStart);
  weekRef.current = weekStart;
  const servicesRef = useRef({ reads, lookup, now, store });
  servicesRef.current = { reads, lookup, now, store };

  const loadRange = useCallback(async () => {
    const id = ++runRef.current;
    const origin = originOf(session);
    const {
      reads: r,
      lookup: l,
      now: clock,
      store: kept,
    } = servicesRef.current;
    setRangeLoading(true);
    const range = r.range();
    const result = await r.read(range);
    if (!aliveRef.current || id !== runRef.current) {
      return;
    }
    if (!isCurrent(origin, session)) {
      return;
    }
    setRangeLoading(false);
    if (result.ok) {
      setStatuses(weekStatusesOf(range, result.value, clock()));
      setMessage(null);
      setLoaded(true);
      // The same read refreshes the call plan copy (W7 step 1).
      l.refresh().catch(() => undefined);
      // Scheduler weeks that ended before this Monday are removed (NFR1.14).
      const user = session.currentUser();
      if (user) {
        kept
          .removePastWeeks(origin.serverCode, user.username, mondayIso(clock()))
          .catch(() => undefined);
      }
    } else {
      setMessage(failureMessage(result.failure as Failure));
    }
  }, [session]);

  const loadWeek = useCallback(
    async (week: string) => {
      const id = ++weekRunRef.current;
      const origin = originOf(session);
      const { reads: r, now: clock } = servicesRef.current;
      setWeekLoading(true);
      const result = await r.readWeek(week);
      if (!aliveRef.current || id !== weekRunRef.current) {
        return;
      }
      if (!isCurrent(origin, session)) {
        return;
      }
      setWeekLoading(false);
      if (result.ok) {
        setStatuses(prev => ({
          ...prev,
          [week]: weekStatusOf(week, result.value, clock()),
        }));
        setMessage(null);
      } else {
        setMessage(failureMessage(result.failure as Failure));
      }
    },
    [session],
  );

  useEffect(() => {
    aliveRef.current = true;
    loadRange().catch(() => undefined);
    const off = session.onServerChanged(() => {
      setStatuses({});
      setLoaded(false);
      setWeekStart(mondayIso(servicesRef.current.now()));
      loadRange().catch(() => undefined);
    });
    return () => {
      aliveRef.current = false;
      off();
    };
  }, [loadRange, session]);

  // A plan created or updated on another screen shows when this one returns,
  // as the Flutter app reads getCallPlan each time the screen opens.
  useReturnToView(() => {
    loadRange().catch(() => undefined);
  });
  const reloadRef = useRef(() => {});
  reloadRef.current = () => {
    loadRange().catch(() => undefined);
  };
  useEffect(() => onCallPlanTabPressed(() => reloadRef.current()), []);

  const move = useCallback(
    (week: string) => {
      setWeekStart(week);
      setMessage(null);
      const range = servicesRef.current.reads.range();
      if (!weekInRange(week, range)) {
        loadWeek(week).catch(() => undefined);
      }
    },
    [loadWeek],
  );

  const status = statuses[weekStart] ?? null;
  const today = now();
  const current = mondayIso(today);
  const upcoming = Object.values(statuses)
    .filter(s => s.hasPlan && s.weekStart >= current)
    .sort((a, b) => (a.weekStart < b.weekStart ? -1 : 1));

  const retry = useCallback(() => {
    const range = servicesRef.current.reads.range();
    if (weekInRange(weekRef.current, range)) {
      loadRange().catch(() => undefined);
    } else {
      loadWeek(weekRef.current).catch(() => undefined);
    }
  }, [loadRange, loadWeek]);

  return {
    weekStart,
    status,
    actions: weekActions(status),
    loading: rangeLoading || weekLoading,
    message,
    upcoming,
    loaded,
    goPrevious: () => move(shiftWeek(weekStart, -1)),
    goNext: () => move(shiftWeek(weekStart, 1)),
    selectWeek: move,
    retry,
  };
}
