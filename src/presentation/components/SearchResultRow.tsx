import React from 'react';
import type { AgentSummary } from '../../domain/agents';
import { AgentRow } from './AgentRow';

interface Props {
  agent: AgentSummary;
  onPress: () => void;
}

/** One search result: the name, number, city and state, and a status chip. */
export function SearchResultRow({ agent, onPress }: Props) {
  return (
    <AgentRow
      testID={`search-result-${agent.agentNumber || 'missing'}`}
      agentNumber={agent.agentNumber}
      name={agent.name}
      city={agent.city}
      state={agent.state}
      status={agent.status}
      onPress={onPress}
    />
  );
}
