import { useEffect, useRef, useState } from 'react';
import { DEFAULT_SUMMARY_AGENT } from '../../config/settings';
import type { AgentRecord } from '../../domain/agents';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';
import type { BlockState } from './blockState';
import { useKeyedBlock } from './useKeyedBlock';

export interface AgentSummaryBlock {
  /** The agent on screen, or null until the last viewed agent is read. */
  agentNumber: string | null;
  /** False until the last viewed agent has been read. */
  resolved: boolean;
  record: BlockState<AgentRecord>;
  /** The refresh button and Retry: a forced read, old values stay meanwhile. */
  reload: () => void;
  /** After an edit: takes the fresh record `update` already read. */
  reread: () => void;
}

/**
 * The record block of the Summary screen (S1, S2). Reads the last viewed agent;
 * with none (or an unreadable one) the default agent is used and saved as the
 * last viewed, as the Flutter app does (S1 step 2, changed in Step 16). An
 * agent number passed in (the tab's route) wins over the stored one. The agent
 * is added to the recently viewed list when its record first loads. A server
 * switch falls back to the default agent on the new server.
 */
export function useAgentSummary(hint?: string): AgentSummaryBlock {
  const { session } = useSession();
  const { agents } = useServices();
  const agentsRef = useRef(agents);
  agentsRef.current = agents;
  const [agentNumber, setAgentNumber] = useState<string | null>(hint ?? null);
  const [resolved, setResolved] = useState(hint !== undefined);
  const agentRef = useRef(agentNumber);
  agentRef.current = agentNumber;
  const reloadRef = useRef(() => undefined as void);
  const added = useRef(new Set<string>());

  useEffect(() => {
    let live = true;
    const applyDefault = () => {
      setAgentNumber(DEFAULT_SUMMARY_AGENT);
      agentsRef.current
        .setLastViewed(DEFAULT_SUMMARY_AGENT)
        .catch(() => undefined);
    };
    if (hint !== undefined) {
      setAgentNumber(hint);
      setResolved(true);
      return undefined;
    }
    agentsRef.current
      .lastViewed()
      .then(stored => {
        if (!live) {
          return;
        }
        if (stored === null) {
          applyDefault();
        } else {
          setAgentNumber(stored);
        }
        setResolved(true);
      })
      .catch(() => {
        if (live) {
          applyDefault();
          setResolved(true);
        }
      });
    return () => {
      live = false;
    };
  }, [hint]);

  useEffect(
    () =>
      session.onServerChanged(() => {
        added.current.clear();
        if (agentRef.current === DEFAULT_SUMMARY_AGENT) {
          reloadRef.current();
        } else {
          setAgentNumber(DEFAULT_SUMMARY_AGENT);
        }
        agentsRef.current
          .setLastViewed(DEFAULT_SUMMARY_AGENT)
          .catch(() => undefined);
      }),
    [session],
  );

  const block = useKeyedBlock<AgentRecord>(
    session,
    agentNumber,
    async (key, force) => agentsRef.current.record(key, force),
    {
      onLoaded: (key, record) => {
        if (added.current.has(key)) {
          return;
        }
        added.current.add(key);
        agentsRef.current
          .addRecentlyViewed({
            agentNumber: record.agentNumber,
            name: record.name,
            address: record.address1,
            city: record.city,
            state: record.state,
            zip: record.zip,
            status: record.status,
            latitude: record.latitude,
            longitude: record.longitude,
          })
          .catch(() => undefined);
      },
    },
  );

  reloadRef.current = block.reload;
  return {
    agentNumber,
    resolved,
    record: block.state,
    reload: block.reload,
    reread: block.reread,
  };
}
