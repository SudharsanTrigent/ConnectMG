import React from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import type { AgentSummary } from '../../domain/agents';
import type { ThemeTokens } from '../../domain/theme';
import type { NearbyBlock } from '../hooks/useNearbyAgents';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';
import { AgentRow } from './AgentRow';
import { BlockBody } from './BlockBody';
import { Card } from './Card';
import { LocationOffNotice } from './LocationOffNotice';

const makeStyles = (t: ThemeTokens) => ({
  refresh: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  refreshText: { fontSize: 20, color: t.iconPrimary },
  finding: { fontSize: 14, color: t.textLight, marginBottom: 8 },
});

interface Props {
  nearby: NearbyBlock;
  onOpenAgent: (agent: AgentSummary) => void;
}

/** Up to 8 agents within about 250 m, with refresh and the Location off notice (W4). */
export function NearbyAgentsCard({ nearby, onOpenAgent }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const { state } = nearby;
  const busy = state.status === 'loading';
  const refresh = (
    <Pressable
      testID="nearby-refresh"
      accessibilityRole="button"
      accessibilityLabel="Refresh nearby agents"
      onPress={nearby.refresh}
      style={styles.refresh}
    >
      {busy ? (
        <ActivityIndicator color={tokens.iconPrimary} />
      ) : (
        <Text style={styles.refreshText}>↻</Text>
      )}
    </Pressable>
  );
  return (
    <Card testID="nearby-card" title="Nearby Agents" action={refresh}>
      {nearby.finding ? (
        <Text testID="nearby-finding" style={styles.finding}>
          Finding your position
        </Text>
      ) : null}
      {state.status === 'locationOff' ? (
        <LocationOffNotice onOpenSettings={nearby.openSettings} />
      ) : (
        <>
          <BlockBody
            state={state}
            emptyMessage="No agents within 250 m."
            partName="nearby agents"
            onRetry={nearby.retry}
            render={agents => (
              <>
                {agents.map(agent => (
                  <AgentRow
                    key={agent.agentNumber}
                    testID={`nearby-agent-${agent.agentNumber}`}
                    agentNumber={agent.agentNumber}
                    name={agent.name}
                    city={agent.city}
                    state={agent.state}
                    status={agent.status}
                    onPress={() => onOpenAgent(agent)}
                  />
                ))}
              </>
            )}
          />
        </>
      )}
    </Card>
  );
}
