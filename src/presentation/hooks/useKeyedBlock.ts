import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result } from '../../core/result';
import { isCurrent, originOf } from '../../domain/serverGuard';
import type { Session } from '../../domain/session';
import { initialBlock, settle, startLoad } from './blockState';
import type { BlockState } from './blockState';

export interface KeyedBlock<T> {
  state: BlockState<T>;
  /** Reads again, bypassing a held value; the old value stays on screen meanwhile. */
  reload: () => void;
  /** Reads again and accepts a held value (after an edit the held value is fresh). */
  reread: () => void;
}

const EMPTY = { status: 'empty', value: null, message: null } as const;

/**
 * One block that belongs to a key (an agent number). A new key starts a new
 * read at once; a null key is the empty state and makes no call. With `hold`,
 * a value that loaded for a key is kept, so coming back to that key makes no
 * call. A failed reload keeps the old value (U6 S1, S2). The last read started
 * wins; an answer for a server no longer selected is dropped.
 */
export function useKeyedBlock<T>(
  session: Session,
  key: string | null,
  load: (key: string, force: boolean) => Promise<Result<T | null>>,
  options: { hold?: boolean; onLoaded?: (key: string, value: T) => void } = {},
): KeyedBlock<T> {
  const [state, setState] = useState<BlockState<T>>(
    key === null ? { ...EMPTY } : initialBlock<T>(),
  );
  const loadRef = useRef(load);
  loadRef.current = load;
  const onLoadedRef = useRef(options.onLoaded);
  onLoadedRef.current = options.onLoaded;
  const holdRef = useRef(options.hold === true);
  const heldRef = useRef(new Map<string, T>());
  const runRef = useRef(0);
  const aliveRef = useRef(true);
  const keyRef = useRef(key);
  keyRef.current = key;

  const run = useCallback(
    (target: string, force: boolean) => {
      const id = ++runRef.current;
      const held = heldRef.current.get(target);
      if (holdRef.current && !force && held !== undefined) {
        setState({ status: 'loaded', value: held, message: null });
        return;
      }
      const origin = originOf(session);
      setState(prev => startLoad(prev));
      loadRef
        .current(target, force)
        .then(result => {
          if (
            !aliveRef.current ||
            id !== runRef.current ||
            !isCurrent(origin, session)
          ) {
            return;
          }
          if (result.ok && result.value !== null) {
            heldRef.current.set(target, result.value);
            onLoadedRef.current?.(target, result.value);
          }
          setState(prev => settle(prev, result));
        })
        .catch(() => undefined);
    },
    [session],
  );

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (key === null) {
      runRef.current += 1;
      setState({ ...EMPTY });
      return;
    }
    setState(initialBlock<T>());
    run(key, false);
  }, [key, run]);

  useEffect(
    () =>
      session.onServerChanged(() => {
        heldRef.current.clear();
      }),
    [session],
  );

  const reload = useCallback(() => {
    if (keyRef.current !== null) {
      run(keyRef.current, true);
    }
  }, [run]);
  const reread = useCallback(() => {
    if (keyRef.current !== null) {
      run(keyRef.current, false);
    }
  }, [run]);
  return { state, reload, reread };
}
