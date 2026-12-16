import { failureMessage } from '../../core/result';
import type { Result } from '../../core/result';

/** The state of one Home block (functional-spec State Machine). */
export type BlockStatus =
  | 'loading'
  | 'loaded'
  | 'empty'
  | 'error'
  | 'locationOff';

export interface BlockState<T> {
  status: BlockStatus;
  /** The last value that loaded. Kept while a reload runs and when it fails. */
  value: T | null;
  message: string | null;
}

export function initialBlock<T>(): BlockState<T> {
  return { status: 'loading', value: null, message: null };
}

/** A reload keeps the old value on screen and clears the old message. */
export function startLoad<T>(prev: BlockState<T>): BlockState<T> {
  return { status: 'loading', value: prev.value, message: null };
}

/** Applies one outcome to the block. A failed reload keeps the old value. */
export function settle<T>(
  prev: BlockState<T>,
  result: Result<T | null>,
  isEmpty: (value: T) => boolean = () => false,
): BlockState<T> {
  if (result.ok) {
    const value = result.value;
    if (value === null || isEmpty(value)) {
      return { status: 'empty', value, message: null };
    }
    return { status: 'loaded', value, message: null };
  }
  const message = failureMessage(result.failure);
  const held = prev.value !== null && !isEmpty(prev.value);
  return held
    ? { status: 'loaded', value: prev.value, message }
    : { status: 'error', value: null, message };
}
