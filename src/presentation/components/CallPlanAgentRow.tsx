import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { statusLabel } from '../../domain/agents';
import type { AgentSummary } from '../../domain/agents';
import { DAY_NAMES } from '../../domain/callPlan';
import type { Day } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 64,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  add: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 12,
    backgroundColor: t.brandPrimaryHi,
  },
  addDone: { backgroundColor: t.statusSuccess },
  addText: { fontSize: 22, color: t.textOnPrimary },
  body: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600' as const, color: t.textDark },
  detail: { fontSize: 14, color: t.textLight, marginTop: 2 },
  scheduled: { fontSize: 13, fontWeight: '700' as const, color: t.textSuccess },
  pin: { fontSize: 18, color: t.iconSecondary, marginLeft: 8 },
});

interface Props {
  agent: AgentSummary;
  /** The day the agent is on, or null. */
  scheduledDay: Day | null;
  onAdd: (agent: AgentSummary) => void;
}

/** One search result: add button (or a check when scheduled), name, number and address. */
export function CallPlanAgentRow({ agent, scheduledDay, onAdd }: Props) {
  const styles = useThemedStyles(makeStyles);
  const place = [agent.city, agent.state, agent.zip]
    .filter(part => part.length > 0)
    .join(' ');
  const hasPin = agent.latitude !== null && agent.longitude !== null;
  const scheduled = scheduledDay !== null;
  return (
    <View testID={`result-row-${agent.agentNumber}`} style={styles.row}>
      <Pressable
        testID={`add-${agent.agentNumber}`}
        accessibilityRole="button"
        accessibilityLabel={
          scheduled
            ? `${agent.name} is scheduled on ${DAY_NAMES[scheduledDay]}`
            : `Add ${agent.name} to the selected day`
        }
        onPress={() => onAdd(agent)}
        style={[styles.add, scheduled ? styles.addDone : null]}
      >
        <Text style={styles.addText}>{scheduled ? '✓' : '+'}</Text>
      </Pressable>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {agent.name}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {`${agent.agentNumber} · ${statusLabel(agent.status)} · ${
            agent.address
          }, ${place}`}
        </Text>
        {scheduled ? (
          <Text
            testID={`scheduled-${agent.agentNumber}`}
            style={styles.scheduled}
          >
            {`Scheduled · ${DAY_NAMES[scheduledDay]}`}
          </Text>
        ) : null}
      </View>
      {hasPin ? <Text style={styles.pin}>⌖</Text> : null}
    </View>
  );
}
