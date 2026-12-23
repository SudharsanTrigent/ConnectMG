import { useCallback, useEffect, useRef, useState } from 'react';
import { RADIUS_DEFAULT } from '../../config/settings';
import { failureMessage } from '../../core/result';
import type { AgentSummary } from '../../domain/agents';
import type {
  Centre,
  FilterOptions,
  StatusChoice,
} from '../../domain/callPlan';
import {
  defaultFilterOptions,
  parseRadius,
  toggleStatus,
  toSearchFilter,
  withCentre,
} from '../../domain/regionFilter';
import { isCurrent, originOf } from '../../domain/serverGuard';
import { useCallPlan } from '../providers/CallPlanProvider';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';
import { usePlaceSearch } from './usePlaceSearch';

export interface SetRegion {
  options: FilterOptions;
  centre: Centre | null;
  centreName: string | null;
  radiusText: string;
  radiusError: string | null;
  /** True while the search runs. */
  searching: boolean;
  /** The place search is running. */
  looking: boolean;
  /** The failure message of the last search, or null. */
  message: string | null;
  /** "No place found" or the place search failure, or null. */
  placeMessage: string | null;
  canShowResults: boolean;
  toggle: (key: keyof StatusChoice) => void;
  setAssignedToMe: (value: boolean) => void;
  setRadiusText: (text: string) => void;
  searchPlace: (text: string) => void;
  clearPlace: () => void;
  locate: () => void;
  reset: () => void;
  showResults: () => void;
}

const uniqueAgents = (agents: AgentSummary[]): AgentSummary[] => {
  const seen = new Set<string>();
  return agents.filter(agent => {
    if (agent.agentNumber.length === 0 || seen.has(agent.agentNumber)) {
      return false;
    }
    seen.add(agent.agentNumber);
    return true;
  });
};

/**
 * The state of Set Region (W2, W3): the centre (position, last fix or place),
 * the filters, the radius check and the search. `onResults` runs once the
 * results are saved.
 */
export function useSetRegion(onResults: () => void): SetRegion {
  const { session } = useSession();
  const { location, agents } = useServices();
  const { store, now } = useCallPlan();
  const place = usePlaceSearch();
  const [options, setOptions] = useState<FilterOptions>(defaultFilterOptions);
  const [centre, setCentre] = useState<Centre | null>(null);
  const [centreName, setCentreName] = useState<string | null>(null);
  const [radiusText, setRadiusTextState] = useState(String(RADIUS_DEFAULT));
  const [radiusError, setRadiusError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const aliveRef = useRef(true);
  const busyRef = useRef(false);
  const services = useRef({ location, agents, store, now, onResults });
  services.current = { location, agents, store, now, onResults };

  /** The tablet's position, else the last fix of this session, else null. */
  const position = useCallback(async (): Promise<Centre | null> => {
    const { location: place_ } = services.current;
    if ((await place_.permission()) !== 'denied') {
      const read = await place_.currentPosition();
      if (read.ok) {
        return {
          latitude: read.value.latitude,
          longitude: read.value.longitude,
        };
      }
    }
    const last = place_.lastFix();
    return last ? { latitude: last.latitude, longitude: last.longitude } : null;
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    const origin = originOf(session);
    (async () => {
      const user = session.currentUser();
      const stored = user
        ? await services.current.store.loadResults(
            origin.serverCode,
            user.username,
          )
        : null;
      if (!aliveRef.current || !isCurrent(origin, session)) {
        return;
      }
      if (stored) {
        const {
          centre: storedCentre,
          centreName: name,
          ...rest
        } = stored.filter;
        setOptions(rest);
        setRadiusTextState(String(rest.radius));
        if (storedCentre) {
          setCentre(storedCentre);
          setCentreName(name ?? null);
          return;
        }
      }
      const found = await position();
      if (aliveRef.current && isCurrent(origin, session)) {
        setCentre(prev => prev ?? found);
      }
    })().catch(() => undefined);
    return () => {
      aliveRef.current = false;
    };
  }, [session, position]);

  const setRadiusText = useCallback((text: string) => {
    setRadiusTextState(text);
    const parsed = parseRadius(text);
    if (parsed.ok) {
      setRadiusError(null);
      setOptions(prev => ({ ...prev, radius: parsed.value }));
    } else {
      setRadiusError(
        parsed.failure.kind === 'invalid' ? parsed.failure.message : null,
      );
    }
  }, []);

  const searchPlace = useCallback(
    (text: string) => {
      place
        .search(text)
        .then(result => {
          if (aliveRef.current && result.status === 'found' && result.centre) {
            setCentre(result.centre);
            setCentreName(result.address);
            setMessage(null);
          }
        })
        .catch(() => undefined);
    },
    [place],
  );

  const locate = useCallback(() => {
    position()
      .then(found => {
        if (aliveRef.current && found) {
          setCentre(found);
          setCentreName(null);
          setMessage(null);
          place.clear();
        }
      })
      .catch(() => undefined);
  }, [position, place]);

  const reset = useCallback(() => {
    setOptions(defaultFilterOptions());
    setRadiusTextState(String(RADIUS_DEFAULT));
    setRadiusError(null);
    setCentreName(null);
    setMessage(null);
    place.clear();
    position()
      .then(found => {
        if (aliveRef.current) {
          setCentre(found);
        }
      })
      .catch(() => undefined);
  }, [position, place]);

  const showResults = useCallback(() => {
    if (busyRef.current || centre === null) {
      return;
    }
    const checked = parseRadius(radiusText);
    if (!checked.ok) {
      setRadiusError(
        checked.failure.kind === 'invalid' ? checked.failure.message : null,
      );
      return;
    }
    busyRef.current = true;
    setSearching(true);
    setMessage(null);
    const origin = originOf(session);
    const filter = withCentre(
      { ...options, radius: checked.value },
      centre,
      centreName ?? undefined,
    );
    (async () => {
      const {
        agents: directory,
        store: planning,
        now: clock,
      } = services.current;
      const result = await directory.search(toSearchFilter(filter));
      if (!isCurrent(origin, session)) {
        return;
      }
      if (!result.ok) {
        if (aliveRef.current) {
          setMessage(failureMessage(result.failure));
        }
        return;
      }
      const user = session.currentUser();
      if (user) {
        await planning.saveResults(origin.serverCode, user.username, {
          agents: uniqueAgents(result.value),
          filter,
          searchedAt: clock().toISOString(),
        });
      }
      if (aliveRef.current) {
        services.current.onResults();
      }
    })()
      .catch(() => {
        if (aliveRef.current) {
          setMessage('The search could not be completed.');
        }
      })
      .finally(() => {
        busyRef.current = false;
        if (aliveRef.current) {
          setSearching(false);
        }
      });
  }, [centre, centreName, options, radiusText, session]);

  return {
    options,
    centre,
    centreName,
    radiusText,
    radiusError,
    searching,
    looking: place.state.status === 'looking',
    message,
    placeMessage: place.state.message,
    canShowResults: centre !== null && !searching && radiusError === null,
    toggle: key =>
      setOptions(prev => ({
        ...prev,
        statuses: toggleStatus(prev.statuses, key),
      })),
    setAssignedToMe: value =>
      setOptions(prev => ({ ...prev, assignedToMe: value })),
    setRadiusText,
    searchPlace,
    clearPlace: () => {
      place.clear();
      setCentreName(null);
    },
    locate,
    reset,
    showResults,
  };
}
