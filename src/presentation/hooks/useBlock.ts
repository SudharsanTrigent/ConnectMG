import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result } from '../../core/result';
import { isCurrent, originOf } from '../../domain/serverGuard';
import type { Session } from '../../domain/session';
import { initialBlock, settle, startLoad } from './blockState';
import type { BlockState } from './blockState';

export interface Block<T> {
  state: BlockState<T>;
  /** Reload on return into view or pull-to-refresh; ignored while this block is loading. */
  reload: () => void;
  /** The Retry button; also ignored while this block is loading. */
  retry: () => void;
}

/**
 * One Home block: its own state, reload rules and stale-answer check.
 * Never starts a second load while loading, except on a server switch.
 * A failed reload keeps the old value. No automatic retry (NFR2.2).
 */
export function useBlock<T>(
  session: Session,
  load: () => Promise<Result<T | null>>,
  isEmpty?: (value: T) => boolean,
): Block<T> {
  const [state, setState] = useState<BlockState<T>>(initialBlock<T>());
  const loadRef = useRef(load);
  loadRef.current = load;
  const emptyRef = useRef(isEmpty);
  emptyRef.current = isEmpty;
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
      setState(prev => startLoad(prev));
      loadRef.current().then(result => {
        if (!aliveRef.current || id !== runRef.current) {
          return;
        }
        loadingRef.current = false;
        // Dropped without a message when the server or the sign-in changed (W1 step 7).
        if (!isCurrent(origin, session)) {
          return;
        }
        setState(prev => settle(prev, result, emptyRef.current));
      });
    },
    [session],
  );

  useEffect(() => {
    aliveRef.current = true;
    run(false);
    const off = session.onServerChanged(() => {
      setState(initialBlock<T>());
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
