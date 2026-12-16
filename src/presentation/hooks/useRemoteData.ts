import { useCallback, useEffect, useRef, useState } from 'react';
import { failureMessage } from '../../core/result';
import type { Failure, Result } from '../../core/result';

export type RemoteStatus = 'loading' | 'ready' | 'empty' | 'error';

export interface RemoteData<T> {
  status: RemoteStatus;
  /** The last data that loaded. Kept when a later call fails (W7.3). */
  data: T | null;
  failure: Failure | null;
  /** A plain message for the failure, or null. */
  message: string | null;
  /** Repeats the same call once per tap. No automatic retry loop. */
  retry: () => void;
}

interface Options<T> {
  isEmpty?: (value: T) => boolean;
}

interface State<T> {
  status: RemoteStatus;
  data: T | null;
  failure: Failure | null;
}

/** Loading, empty, error and ready states for one server call (NFR2.3). */
export function useRemoteData<T>(
  load: () => Promise<Result<T>>,
  options: Options<T> = {},
): RemoteData<T> {
  const [state, setState] = useState<State<T>>({
    status: 'loading',
    data: null,
    failure: null,
  });
  const loadRef = useRef(load);
  const optionsRef = useRef(options);
  loadRef.current = load;
  optionsRef.current = options;
  const requestRef = useRef(0);
  const aliveRef = useRef(true);

  const run = useCallback(() => {
    const request = ++requestRef.current;
    setState(prev =>
      prev.data === null ? { ...prev, status: 'loading' } : prev,
    );
    loadRef.current().then(result => {
      if (!aliveRef.current || request !== requestRef.current) {
        return;
      }
      if (result.ok) {
        const empty = optionsRef.current.isEmpty?.(result.value) ?? false;
        setState({
          status: empty ? 'empty' : 'ready',
          data: result.value,
          failure: null,
        });
      } else {
        setState(prev => ({
          status: 'error',
          data: prev.data,
          failure: result.failure,
        }));
      }
    });
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    run();
    return () => {
      aliveRef.current = false;
    };
  }, [run]);

  return {
    status: state.status,
    data: state.data,
    failure: state.failure,
    message: state.failure ? failureMessage(state.failure) : null,
    retry: run,
  };
}
