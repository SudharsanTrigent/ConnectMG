import { useCallback, useEffect, useRef, useState } from 'react';
import { failureMessage } from '../../core/result';
import type { Centre } from '../../domain/callPlan';
import { useCallPlan } from '../providers/CallPlanProvider';
import { MSG_MAP_MISSING_KEY } from '../map/MapView';

export const MSG_NO_PLACE = 'No place found for this search';

export interface PlaceState {
  status: 'idle' | 'looking' | 'found' | 'none' | 'failed';
  /** The first result's centre. */
  centre: Centre | null;
  /** The first result's full address. */
  address: string | null;
  message: string | null;
}

const IDLE: PlaceState = {
  status: 'idle',
  centre: null,
  address: null,
  message: null,
};

/**
 * One geocoding call per search tap (W2 step 3; NFR7.6). Typing sends nothing:
 * the screen calls `search` only from the search button or the keyboard key.
 * A place with no result and a failure both keep the previous centre, which the
 * screen holds.
 */
export function usePlaceSearch() {
  const { geocoding } = useCallPlan();
  const [state, setState] = useState<PlaceState>(IDLE);
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const search = useCallback(
    async (text: string): Promise<PlaceState> => {
      const typed = text.trim();
      if (typed.length === 0 || busy.current) {
        return IDLE;
      }
      busy.current = true;
      setState(prev => ({ ...prev, status: 'looking', message: null }));
      const result = await geocoding.search(typed);
      busy.current = false;
      let next: PlaceState;
      if (!result.ok) {
        next = {
          status: 'failed',
          centre: null,
          address: null,
          message:
            result.failure.kind === 'config'
              ? MSG_MAP_MISSING_KEY
              : failureMessage(result.failure),
        };
      } else if (result.value === null) {
        next = {
          status: 'none',
          centre: null,
          address: null,
          message: MSG_NO_PLACE,
        };
      } else {
        next = {
          status: 'found',
          centre: result.value.centre,
          address: result.value.address,
          message: null,
        };
      }
      if (alive.current) {
        setState(next);
      }
      return next;
    },
    [geocoding],
  );

  const clear = useCallback(() => setState(IDLE), []);
  return { state, search, clear };
}
