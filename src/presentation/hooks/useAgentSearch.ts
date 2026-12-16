import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SEARCH_MAX_CHARS,
  SEARCH_MIN_CHARS,
  SEARCH_ROW_LIMIT,
  SEARCH_WAIT_MS,
} from '../../config/settings';
import { failureMessage } from '../../core/result';
import {
  MSG_AGENT_NUMBER_MISSING,
  MSG_PRODUCER_NOT_FOUND,
} from '../../domain/agents';
import type { AgentSummary } from '../../domain/agents';
import { isCurrent, originOf } from '../../domain/serverGuard';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';

export type SearchStatus = 'idle' | 'loading' | 'results' | 'message';

export interface AgentSearch {
  text: string;
  setText: (text: string) => void;
  clear: () => void;
  status: SearchStatus;
  /** At most 50 rows. */
  results: AgentSummary[];
  /** How many agents the server returned. */
  total: number;
  /** "Producer Not Found!", a failure message, or the missing agent number message. */
  message: string | null;
  /** Returns the agent to open, or null for a row that cannot be opened. */
  choose: (agent: AgentSummary) => AgentSummary | null;
}

/**
 * The header search (W6): 400 ms wait, 3 character start, 60 character cap,
 * abort on every newer search, and a latest-answer check.
 */
export function useAgentSearch(): AgentSearch {
  const { session } = useSession();
  const { agents } = useServices();
  const [text, setTextState] = useState('');
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [results, setResults] = useState<AgentSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const agentsRef = useRef(agents);
  agentsRef.current = agents;
  const textRef = useRef('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const searchIdRef = useRef(0);
  const aliveRef = useRef(true);

  /** Cancels a waiting timer and any search in progress. */
  const cancel = useCallback(() => {
    searchIdRef.current += 1;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setResults([]);
    setTotal(0);
    setMessage(null);
  }, []);

  const send = useCallback(
    (query: string) => {
      const id = ++searchIdRef.current;
      const controller = new AbortController();
      controllerRef.current = controller;
      const origin = originOf(session);
      setStatus('loading');
      setMessage(null);
      agentsRef.current
        .searchByNameOrNumber(query, { signal: controller.signal })
        .then(result => {
          const latest =
            aliveRef.current &&
            id === searchIdRef.current &&
            !controller.signal.aborted &&
            textRef.current.trim().length >= SEARCH_MIN_CHARS &&
            isCurrent(origin, session);
          if (!latest) {
            return;
          }
          if (!result.ok) {
            setResults([]);
            setStatus('message');
            setMessage(failureMessage(result.failure));
          } else if (result.value.length === 0) {
            setResults([]);
            setStatus('message');
            setMessage(MSG_PRODUCER_NOT_FOUND);
          } else {
            setResults(result.value.slice(0, SEARCH_ROW_LIMIT));
            setTotal(result.value.length);
            setStatus('results');
          }
        });
    },
    [session],
  );

  const setText = useCallback(
    (next: string) => {
      textRef.current = next;
      setTextState(next);
      cancel();
      const query = next.trim().slice(0, SEARCH_MAX_CHARS).trim();
      if (query.length < SEARCH_MIN_CHARS) {
        reset();
        return;
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        send(query);
      }, SEARCH_WAIT_MS);
    },
    [cancel, reset, send],
  );

  const clear = useCallback(() => {
    textRef.current = '';
    setTextState('');
    cancel();
    reset();
  }, [cancel, reset]);

  const choose = useCallback(
    (agent: AgentSummary): AgentSummary | null => {
      if (agent.agentNumber.length === 0) {
        setMessage(MSG_AGENT_NUMBER_MISSING);
        return null;
      }
      cancel();
      reset();
      return agent;
    },
    [cancel, reset],
  );

  useEffect(() => {
    aliveRef.current = true;
    // A server switch cancels a search in progress and clears the results; the text stays.
    const off = session.onServerChanged(() => {
      cancel();
      reset();
    });
    return () => {
      aliveRef.current = false;
      off();
      cancel();
    };
  }, [cancel, reset, session]);

  return { text, setText, clear, status, results, total, message, choose };
}
