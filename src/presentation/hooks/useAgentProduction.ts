import type { AgentProduction } from '../../domain/metrics';
import { useServices } from '../providers/ServicesProvider';
import { useSession } from '../providers/SessionProvider';
import type { BlockState } from './blockState';
import { useKeyedBlock } from './useKeyedBlock';

export interface AgentProductionBlock {
  state: BlockState<AgentProduction>;
  /** Refresh and Retry: read again, old values stay meanwhile. */
  reload: () => void;
}

/**
 * The production block of the Summary screen (S3). It starts in the same tick
 * as the record read and is held per agent, so coming back to an agent makes no
 * second call. Refresh passes through. The Monthly, YTD and ITD switch is the
 * card's own state and sends nothing.
 */
export function useAgentProduction(
  agentNumber: string | null,
): AgentProductionBlock {
  const { session } = useSession();
  const { metrics } = useServices();
  const block = useKeyedBlock<AgentProduction>(
    session,
    agentNumber,
    key => metrics.agentProduction(key),
    { hold: true },
  );
  return { state: block.state, reload: block.reload };
}
