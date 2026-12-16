import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { statusLabel } from '../../domain/agents';
import type { AgentStatus } from '../../domain/agents';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  body: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600' as const, color: t.textDark },
  detail: { fontSize: 14, color: t.textLight, marginTop: 2 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginHorizontal: 8,
  },
  chipActive: { backgroundColor: t.tintGreen },
  chipSuspended: { backgroundColor: t.tintAmber },
  chipCancelled: { backgroundColor: t.tintRed },
  chipText: { fontSize: 13, fontWeight: '600' as const, color: t.textPrimary },
  arrow: { fontSize: 20, color: t.iconSecondary },
});

interface Props {
  testID: string;
  agentNumber: string;
  name: string;
  city: string;
  state: string;
  status: AgentStatus;
  onPress: () => void;
}

/** One agent: name, number, city and state, a status chip and an arrow. At least 44 points high. */
export function AgentRow({
  testID,
  agentNumber,
  name,
  city,
  state,
  status,
  onPress,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const chip =
    status === 'A'
      ? styles.chipActive
      : status === 'S'
      ? styles.chipSuspended
      : styles.chipCancelled;
  const place = [city, state].filter(part => part.length > 0).join(', ');
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${name}, number ${agentNumber}, ${place}, ${statusLabel(
        status,
      )}`}
      onPress={onPress}
      style={styles.row}
    >
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {`${agentNumber} · ${place}`}
        </Text>
      </View>
      <View style={[styles.chip, chip]}>
        <Text style={styles.chipText}>{statusLabel(status)}</Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}
