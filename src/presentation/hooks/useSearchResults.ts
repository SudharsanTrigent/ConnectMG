import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { failureMessage } from '../../core/result';
import type { AgentSummary } from '../../domain/agents';
import type {
  Centre,
  Day,
  ScheduledAgent,
  SchedulerDays,
  SearchResults,
} from '../../domain/callPlan';
import {
  dayOfAgent,
  scheduledNumbers,
  totalAgents,
} from '../../domain/scheduleRules';
import type { SchedulerMode, SchedulerView } from '../../domain/scheduler';
import { isCurrent, originOf } from '../../domain/serverGuard';
import { mondayIso, shiftWeek } from '../../domain/weeks';
import { useCallPlan } from '../providers/CallPlanProvider';
import { useSession } from '../providers/SessionProvider';

export type ViewMode = 'list' | 'map';
export type WeekState = 'loading' | 'ready' | 'error';

export interface SearchResultsState {
  results: SearchResults | null;
  /** True once the stored results were read. */
  resultsLoaded: boolean;
  viewMode: ViewMode;
  filterText: string;
  /** The agents the list shows after the text filter. */
  listAgents: AgentSummary[];
  centre: Centre | null;
  /** The week shown in the scheduler card (a Monday). */
  weekStart: string;
  weekState: WeekState;
  weekMessage: string | null;
  mode: SchedulerMode;
  days: SchedulerDays;
  selectedDay: Day;
  counts: Record<Day, number>;
  scheduled: string[];
  /** Agent number to the day it is on. */
  dayOfNumber: (agentNumber: string) => Day | null;
  total: number;
  canGoPrevious: boolean;
  removing: boolean;
  notice: string | null;
  /** The last add refusal or remove failure, or null. */
  actionMessage: string | null;
  canRetryRemove: boolean;
  canOptimize: boolean;
  setViewMode: (mode: ViewMode) => void;
  setFilterText: (text: string) => void;
  add: (agent: AgentSummary) => void;
  remove: (agent: ScheduledAgent) => void;
  retryRemove: () => void;
  moveUp: (index: number) => void;
  moveDown: (index: number) => void;
  selectDay: (day: Day) => void;
  previousWeek: () => void;
  nextWeek: () => void;
  retryWeek: () => void;
  dismissNotice: () => void;
}

const matches = (agent: AgentSummary, text: string): boolean => {
  const needle = text.trim().toLowerCase();
  return (
    needle.length === 0 ||
    agent.name.toLowerCase().includes(needle) ||
    agent.agentNumber.toLowerCase().includes(needle)
  );
};

const zeroCounts = (days: SchedulerDays): Record<Day, number> => ({
  MON: days.MON.length,
  TUE: days.TUE.length,
  WED: days.WED.length,
  THU: days.THU.length,
  FRI: days.FRI.length,
});

/**
 * Search Results with the scheduler (W4, W5, W6): the last results, the list
 * filter, the scheduler of one week, and the week switcher.
 */
export function useSearchResults(
  initialWeek: string,
  initialMode: SchedulerMode,
): SearchResultsState {
  const { session } = useSession();
  const { scheduler, reads, store, now } = useCallPlan();
  const [results, setResults] = useState<SearchResults | null>(null);
  const [resultsLoaded, setResultsLoaded] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [filterText, setFilterText] = useState('');
  const [shownWeek, setShownWeek] = useState(initialWeek);
  const [weekState, setWeekState] = useState<WeekState>(
    initialMode === 'edit' ? 'loading' : 'ready',
  );
  const [weekMessage, setWeekMessage] = useState<string | null>(null);
  const [view, setView] = useState<SchedulerView>(scheduler.view());
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [lastRemove, setLastRemove] = useState<ScheduledAgent | null>(null);
  const aliveRef = useRef(true);
  const runRef = useRef(0);
  const weekRef = useRef(shownWeek);
  weekRef.current = shownWeek;
  const weekStateRef = useRef(weekState);
  weekStateRef.current = weekState;
  const svc = useRef({ scheduler, reads, store, now });
  svc.current = { scheduler, reads, store, now };

  /** Opens the week in the scheduler, reading it first when it may have a plan. */
  const openWeek = useCallback(
    async (week: string, hint: SchedulerMode | null) => {
      const id = ++runRef.current;
      const origin = originOf(session);
      const { scheduler: sch, reads: r } = svc.current;
      setShownWeek(week);
      setActionMessage(null);
      if (hint === 'create') {
        await sch.open(week, 'create');
        if (aliveRef.current && id === runRef.current) {
          setWeekState('ready');
          setWeekMessage(null);
        }
        return;
      }
      setWeekState('loading');
      setWeekMessage(null);
      const read = await r.readWeek(week);
      if (
        !aliveRef.current ||
        id !== runRef.current ||
        !isCurrent(origin, session)
      ) {
        return;
      }
      if (!read.ok) {
        setWeekState('error');
        setWeekMessage(failureMessage(read.failure));
        return;
      }
      const hasPlan = read.value.length > 0;
      await sch.open(week, hasPlan || hint === 'edit' ? 'edit' : 'create');
      if (!aliveRef.current || id !== runRef.current) {
        return;
      }
      if (hasPlan) {
        sch.applyRead(read.value);
      }
      setWeekState('ready');
    },
    [session],
  );

  useEffect(() => {
    aliveRef.current = true;
    const origin = originOf(session);
    const unsubscribe = svc.current.scheduler.subscribe(() =>
      setView(svc.current.scheduler.view()),
    );
    (async () => {
      const user = session.currentUser();
      const stored = user
        ? await svc.current.store.loadResults(origin.serverCode, user.username)
        : null;
      if (aliveRef.current && isCurrent(origin, session)) {
        setResults(stored);
        setResultsLoaded(true);
      }
    })().catch(() => undefined);
    openWeek(initialWeek, initialMode).catch(() => undefined);
    return () => {
      aliveRef.current = false;
      unsubscribe();
    };
  }, [session, initialWeek, initialMode, openWeek]);

  const switchWeek = useCallback(
    (delta: number) => {
      const target = shiftWeek(weekRef.current, delta);
      if (target < mondayIso(svc.current.now())) {
        return;
      }
      openWeek(target, null).catch(() => undefined);
    },
    [openWeek],
  );

  const days = view.days;
  const ready = weekState === 'ready';
  const listAgents = useMemo(
    () => (results ? results.agents.filter(a => matches(a, filterText)) : []),
    [results, filterText],
  );
  const scheduled = useMemo(() => scheduledNumbers(days), [days]);

  const add = useCallback((agent: AgentSummary) => {
    if (weekStateRef.current !== 'ready') {
      return;
    }
    const { scheduler: sch } = svc.current;
    const added = sch.add(sch.view().selectedDay, agent);
    if (added.ok) {
      setActionMessage(null);
    } else {
      setActionMessage(failureMessage(added.failure));
    }
  }, []);

  const remove = useCallback((agent: ScheduledAgent) => {
    const { scheduler: sch } = svc.current;
    const day = dayOfAgent(sch.view().days, agent.agentNumber);
    if (day === null) {
      return;
    }
    setLastRemove(agent);
    setActionMessage(null);
    sch
      .remove(day, agent.agentNumber)
      .then(result => {
        if (!aliveRef.current) {
          return;
        }
        if (!result.ok) {
          setActionMessage(failureMessage(result.failure));
        } else {
          setLastRemove(null);
        }
      })
      .catch(() => undefined);
  }, []);

  const move = useCallback((index: number, delta: number) => {
    const { scheduler: sch } = svc.current;
    const day = sch.view().selectedDay;
    sch.reorder(day, index, index + delta);
  }, []);

  return {
    results,
    resultsLoaded,
    viewMode,
    filterText,
    listAgents,
    centre: results ? results.filter.centre : null,
    weekStart: shownWeek,
    weekState,
    weekMessage,
    mode: view.mode,
    days,
    selectedDay: view.selectedDay,
    counts: zeroCounts(days),
    scheduled,
    dayOfNumber: number => dayOfAgent(days, number),
    total: totalAgents(days),
    canGoPrevious: shownWeek > mondayIso(now()),
    removing: view.removing,
    notice: view.notice,
    actionMessage,
    canRetryRemove: lastRemove !== null && actionMessage !== null,
    canOptimize: ready && totalAgents(days) > 0,
    setViewMode,
    setFilterText,
    add,
    remove,
    retryRemove: () => {
      if (lastRemove) {
        remove(lastRemove);
      }
    },
    moveUp: index => move(index, -1),
    moveDown: index => move(index, 1),
    selectDay: day => svc.current.scheduler.selectDay(day),
    previousWeek: () => switchWeek(-1),
    nextWeek: () => switchWeek(1),
    retryWeek: () => {
      openWeek(weekRef.current, null).catch(() => undefined);
    },
    dismissNotice: () => svc.current.scheduler.dismissNotice(),
  };
}
