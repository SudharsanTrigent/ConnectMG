import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { POSITION_REUSE_MS } from '../../config/settings';
import type { AgentSummary } from '../../domain/agents';
import type { PermissionState } from '../../domain/location';
import { isCurrent, originOf } from '../../domain/serverGuard';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';
import { initialBlock, settle, startLoad } from './blockState';
import type { BlockState } from './blockState';

export const MSG_REFRESH_UNAVAILABLE =
  'Unable to refresh agents: location is unavailable. Turn on location and try again.';

export interface NearbyBlock {
  state: BlockState<AgentSummary[]>;
  /** True while the position is being found. */
  finding: boolean;
  /** Home load: may reuse a position newer than 4 minutes. */
  reload: () => void;
  /** The refresh button: always reads a fresh position. */
  refresh: () => void;
  retry: () => void;
  openSettings: () => void;
}

const granted = (state: PermissionState): boolean =>
  state === 'granted' || state === 'foregroundOnly';

const isEmpty = (agents: AgentSummary[]): boolean => agents.length === 0;

/**
 * The nearby agents block (W4): permission, position, then the search.
 * The 4 minute position reuse lives here, not in the Location provider.
 */
export function useNearbyAgents(): NearbyBlock {
  const { session } = useSession();
  const { agents, location } = useServices();
  const [state, setState] = useState<BlockState<AgentSummary[]>>(
    initialBlock<AgentSummary[]>(),
  );
  const [finding, setFinding] = useState(false);
  const servicesRef = useRef({ agents, location });
  servicesRef.current = { agents, location };
  const stateRef = useRef(state);
  stateRef.current = state;
  const loadingRef = useRef(false);
  const runRef = useRef(0);
  const aliveRef = useRef(true);
  const askedRef = useRef(false);

  const run = useCallback(
    async (fresh: boolean, force: boolean) => {
      if (loadingRef.current && !force) {
        return;
      }
      const id = ++runRef.current;
      const origin = originOf(session);
      const { agents: directory, location: place } = servicesRef.current;
      const gone = (): boolean => !aliveRef.current || id !== runRef.current;
      loadingRef.current = true;
      setState(prev => startLoad(prev));
      setFinding(true);
      const held = stateRef.current.value;
      const hasList = held !== null && held.length > 0;
      const unavailable = (message: string): void => {
        setFinding(false);
        loadingRef.current = false;
        setState(prev =>
          hasList
            ? { status: 'loaded', value: prev.value, message }
            : { status: 'locationOff', value: prev.value, message: null },
        );
      };

      let permission = await place.permission();
      if (gone()) {
        return;
      }
      if (!granted(permission) && !askedRef.current) {
        askedRef.current = true;
        permission = await place.requestPermission(false);
        if (gone()) {
          return;
        }
      }
      if (permission === 'denied') {
        unavailable(MSG_REFRESH_UNAVAILABLE);
        return;
      }

      let fix = fresh ? null : place.lastFix();
      if (fix && Date.now() - Date.parse(fix.updatedAt) >= POSITION_REUSE_MS) {
        fix = null;
      }
      if (!fix) {
        const read = await place.currentPosition();
        if (gone()) {
          return;
        }
        if (!read.ok) {
          unavailable(MSG_REFRESH_UNAVAILABLE);
          return;
        }
        fix = read.value;
      }
      setFinding(false);

      const result = await directory.nearby(fix);
      if (gone()) {
        return;
      }
      loadingRef.current = false;
      if (!isCurrent(origin, session)) {
        return;
      }
      setState(prev => settle(prev, result, isEmpty));
    },
    [session],
  );

  useEffect(() => {
    aliveRef.current = true;
    run(false, false);
    const off = session.onServerChanged(() => {
      setState(initialBlock<AgentSummary[]>());
      stateRef.current = initialBlock<AgentSummary[]>();
      run(false, true);
    });
    // Back from the tablet's settings: look at the permission again, once.
    const appState = AppState.addEventListener('change', next => {
      if (next === 'active' && stateRef.current.status === 'locationOff') {
        askedRef.current = false;
        run(false, false);
      }
    });
    return () => {
      aliveRef.current = false;
      off();
      appState.remove();
    };
  }, [run, session]);

  const reload = useCallback(() => {
    run(false, false);
  }, [run]);
  const refresh = useCallback(() => {
    run(true, false);
  }, [run]);
  const openSettings = useCallback(() => {
    Linking.openSettings().catch(() => undefined);
  }, []);

  return { state, finding, reload, refresh, retry: reload, openSettings };
}
