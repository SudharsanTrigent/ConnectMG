import { useCallback, useEffect, useRef, useState } from 'react';
import { isCurrent, originOf } from '../../domain/serverGuard';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';
import { initialBlock, settle, startLoad } from './blockState';
import type { BlockState } from './blockState';

export interface VisitBlocks {
  week: BlockState<number>;
  month: BlockState<number>;
}

export interface VisitCountsBlock {
  state: VisitBlocks;
  reload: () => void;
  retry: () => void;
}

/**
 * The week and month visit counts (W3). One load sends both calls; each count
 * keeps its own state, so one can fail while the other shows.
 */
export function useVisitCounts(): VisitCountsBlock {
  const { session } = useSession();
  const { metrics } = useServices();
  const [state, setState] = useState<VisitBlocks>({
    week: initialBlock<number>(),
    month: initialBlock<number>(),
  });
  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;
  const loadingRef = useRef(false);
  const runRef = useRef(0);
  const aliveRef = useRef(true);

  const run = useCallback(
    (force: boolean) => {
      if (loadingRef.current && !force) {
        return;
      }
      const id = ++runRef.current;
      const origin = originOf(session);
      loadingRef.current = true;
      setState(prev => ({
        week: startLoad(prev.week),
        month: startLoad(prev.month),
      }));
      metricsRef.current.visitCounts().then(counts => {
        if (!aliveRef.current || id !== runRef.current) {
          return;
        }
        loadingRef.current = false;
        if (!isCurrent(origin, session)) {
          return;
        }
        setState(prev => ({
          week: settle(prev.week, counts.week),
          month: settle(prev.month, counts.month),
        }));
      });
    },
    [session],
  );

  useEffect(() => {
    aliveRef.current = true;
    run(false);
    const off = session.onServerChanged(() => {
      setState({ week: initialBlock<number>(), month: initialBlock<number>() });
      run(true);
    });
    return () => {
      aliveRef.current = false;
      off();
    };
  }, [run, session]);

  const reload = useCallback(() => run(false), [run]);
  return { state, reload, retry: reload };
}
