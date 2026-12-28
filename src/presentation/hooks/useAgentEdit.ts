import { useCallback, useEffect, useRef, useState } from 'react';
import { buildKind } from '../../config/config';
import { failureMessage } from '../../core/result';
import type { AgentChange } from '../../domain/agents';
import { MSG_DEV_BUILD } from '../../domain/editGuard';
import { useServices } from '../providers/ServicesProvider';

/** What one tap on Update, Delete or Save came to. */
export type EditOutcome =
  /** Nothing to send, or the edit was sent and the record is fresh. */
  | 'done'
  /** Refused by the guard: nothing was sent, the notice shows. */
  | 'refused'
  /** The call failed: the message and Retry show, typed values are kept. */
  | 'failed'
  /** A call is already in flight. */
  | 'busy';

export interface AgentEdit {
  busy: boolean;
  /** The refusal notice (development build or editing not set up), or null. */
  notice: string | null;
  /** The failure message of the last call, or null. */
  failure: string | null;
  /** Sends one change; null means nothing changed and no call is made. */
  submit: (change: AgentChange | null) => Promise<EditOutcome>;
  dismissNotice: () => void;
  clearFailure: () => void;
}

/**
 * The Edit Safety Rule at the screen (S4 to S8, NFR1.1): the build kind is
 * checked first, so a development or test build calls nothing; the refusal
 * notice replaces any answer. A release build calls C5 `update`, which runs the
 * test account check again and then reads the record afresh. One tap sends one
 * call. The hook holds no edit value, so on-screen values change only through a
 * fresh record read (`onDone`).
 */
export function useAgentEdit(
  agentNumber: string | null,
  onDone?: () => void,
): AgentEdit {
  const { agents } = useServices();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const busyRef = useRef(false);
  const aliveRef = useRef(true);
  const agentsRef = useRef(agents);
  agentsRef.current = agents;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const submit = useCallback(
    async (change: AgentChange | null): Promise<EditOutcome> => {
      if (busyRef.current) {
        return 'busy';
      }
      if (change === null || agentNumber === null) {
        return 'done';
      }
      setFailure(null);
      if (buildKind() !== 'release') {
        setNotice(MSG_DEV_BUILD);
        return 'refused';
      }
      busyRef.current = true;
      setBusy(true);
      let outcome: EditOutcome = 'done';
      try {
        const sent = await agentsRef.current.update(agentNumber, change);
        if (!sent.ok) {
          if (sent.failure.kind === 'notAllowed') {
            outcome = 'refused';
            if (aliveRef.current) {
              setNotice(sent.failure.reason);
            }
          } else {
            outcome = 'failed';
            if (aliveRef.current) {
              setFailure(failureMessage(sent.failure));
            }
          }
        }
      } catch {
        outcome = 'failed';
        if (aliveRef.current) {
          setFailure(failureMessage({ kind: 'network' }));
        }
      } finally {
        busyRef.current = false;
        if (aliveRef.current) {
          setBusy(false);
        }
      }
      if (outcome === 'done') {
        doneRef.current?.();
      }
      return outcome;
    },
    [agentNumber],
  );

  const dismissNotice = useCallback(() => setNotice(null), []);
  const clearFailure = useCallback(() => setFailure(null), []);
  return { busy, notice, failure, submit, dismissNotice, clearFailure };
}
