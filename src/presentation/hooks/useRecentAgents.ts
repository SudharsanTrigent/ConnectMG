import { useCallback, useEffect, useRef, useState } from 'react';
import type { RecentAgent } from '../../domain/agents';
import { isCurrent, originOf } from '../../domain/serverGuard';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';

export interface RecentBlock {
  agents: RecentAgent[];
  reload: () => void;
}

/**
 * The recently viewed list for the selected server (W5). It reads storage, so
 * it never shows a loading state or an error.
 */
export function useRecentAgents(): RecentBlock {
  const { session } = useSession();
  const { agents } = useServices();
  const [list, setList] = useState<RecentAgent[]>([]);
  const agentsRef = useRef(agents);
  agentsRef.current = agents;
  const aliveRef = useRef(true);

  const reload = useCallback(() => {
    const origin = originOf(session);
    agentsRef.current.loadRecent().then(loaded => {
      if (aliveRef.current && isCurrent(origin, session)) {
        setList(loaded);
      }
    });
  }, [session]);

  useEffect(() => {
    aliveRef.current = true;
    reload();
    const off = session.onServerChanged(() => {
      setList([]);
      reload();
    });
    return () => {
      aliveRef.current = false;
      off();
    };
  }, [reload, session]);

  return { agents: list, reload };
}
