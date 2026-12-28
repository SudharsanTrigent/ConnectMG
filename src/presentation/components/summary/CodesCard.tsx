import React from 'react';
import { Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Lock } from 'lucide-react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { SummaryCard } from './SummaryCard';

const makeStyles = (t: ThemeTokens) => ({
  value: { fontSize: 20, fontWeight: '500' as const, color: t.textDark },
  row: {
    minHeight: 32,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  groupLabel: { fontSize: 15, color: t.textSecondary },
  group: { fontSize: 16, fontWeight: '600' as const, color: t.textDark },
});

interface Props {
  agentNumber: string;
  group: string;
  style?: StyleProp<ViewStyle>;
}

/** The agent number and the agency Group code. */
export function CodesCard({ agentNumber, group, style }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <SummaryCard
      testID="codes-card"
      title="Codes"
      icon={Lock}
      divided
      style={style}
      right={
        <Text testID="codes-agent-number" style={styles.value}>
          {agentNumber}
        </Text>
      }
    >
      <View style={styles.row}>
        <Text style={styles.groupLabel}>Group</Text>
        <Text testID="codes-group" style={styles.group}>
          {group || 'N/A'}
        </Text>
      </View>
    </SummaryCard>
  );
}
