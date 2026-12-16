import React from 'react';
import { Text } from 'react-native';
import type { RecentAgent } from '../../domain/agents';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';
import { AgentRow } from './AgentRow';
import { Card } from './Card';

const makeStyles = (t: ThemeTokens) => ({
  empty: { fontSize: 16, color: t.textLight, paddingVertical: 12 },
});

interface Props {
  agents: RecentAgent[];
  onOpenAgent: (agent: RecentAgent) => void;
}

/** The selected server's recently viewed agents, newest first. Reads storage, so no loading or error. */
export function RecentlyViewedCard({ agents, onOpenAgent }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card testID="recent-card" title="Recently Viewed">
      {agents.length === 0 ? (
        <Text testID="recent-empty" style={styles.empty}>
          No agents viewed yet.
        </Text>
      ) : (
        agents.map(agent => (
          <AgentRow
            key={agent.agentNumber}
            testID={`recent-agent-${agent.agentNumber}`}
            agentNumber={agent.agentNumber}
            name={agent.name}
            city={agent.city}
            state={agent.state}
            status={agent.status}
            onPress={() => onOpenAgent(agent)}
          />
        ))
      )}
    </Card>
  );
}
