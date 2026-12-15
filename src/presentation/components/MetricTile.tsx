import React from 'react';
import { Text, View } from 'react-native';
import type { Tone } from '../../domain/metrics';
import { toneWord } from '../../domain/statsFormat';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';
import { toneColor } from './tone';

const makeStyles = (t: ThemeTokens) => ({
  tile: {
    flexGrow: 1,
    flexBasis: 140,
    margin: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: t.tintNeutral,
  },
  label: { fontSize: 14, color: t.textLight },
  value: { fontSize: 28, fontWeight: '700' as const, color: t.textDark },
  toneRow: { flexDirection: 'row' as const, alignItems: 'center' as const },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  word: { fontSize: 13, color: t.textSecondary },
});

interface Props {
  testID: string;
  label: string;
  display: string;
  tone: Tone;
}

/** One metric: the label, the number and a tone dot with its word (colour is never the only cue). */
export function MetricTile({ testID, label, display, tone }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const word = toneWord(tone);
  return (
    <View
      testID={testID}
      accessibilityLabel={`${label}: ${display}${word ? `, ${word}` : ''}`}
      style={styles.tile}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{display}</Text>
      <View style={styles.toneRow}>
        <View
          testID={`${testID}-tone`}
          style={[styles.dot, { backgroundColor: toneColor(tokens, tone) }]}
        />
        <Text style={styles.word}>{word}</Text>
      </View>
    </View>
  );
}
