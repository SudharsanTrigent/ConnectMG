import React from 'react';
import { Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';
import { Card } from './Card';

const makeStyles = (t: ThemeTokens) => ({
  step: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    minHeight: 40,
  },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: 'center' as const,
    textAlignVertical: 'center' as const,
    overflow: 'hidden' as const,
    marginRight: 12,
    fontSize: 14,
    fontWeight: '700' as const,
    color: t.textOnPrimary,
    backgroundColor: t.brandPrimaryHi,
  },
  text: { fontSize: 16, color: t.textPrimary },
});

const STEPS = [
  'Set Region',
  'Search Results',
  'Optimize Routes',
  'Create Call Plan',
];

/** The four steps of making a call plan. */
export function StepsCard() {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card testID="steps-card" title="Steps">
      {STEPS.map((step, index) => (
        <View key={step} style={styles.step}>
          <Text style={styles.number}>{String(index + 1)}</Text>
          <Text style={styles.text}>{step}</Text>
        </View>
      ))}
    </Card>
  );
}
