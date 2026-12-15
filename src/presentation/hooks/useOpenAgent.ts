import { useCallback, useContext } from 'react';
import { NavigationContext } from '@react-navigation/native';
import { useServices } from '../providers/ServicesProvider';

export interface OpenableAgent {
  agentNumber: string;
  name: string;
}

/**
 * Opens an agent from the nearby card, the recently viewed card or a search
 * result: sets the last viewed agent, then opens the Summary tab (W5 step 4).
 */
export function useOpenAgent(): (agent: OpenableAgent) => void {
  const navigation = useContext(NavigationContext);
  const { agents } = useServices();
  return useCallback(
    (agent: OpenableAgent) => {
      agents.setLastViewed(agent.agentNumber).catch(() => undefined);
      navigation?.navigate('Summary', {
        agentNumber: agent.agentNumber,
        name: agent.name,
      });
    },
    [agents, navigation],
  );
}
