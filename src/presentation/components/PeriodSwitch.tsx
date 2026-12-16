import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Period } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    flexDirection: 'row' as const,
    borderRadius: 22,
    padding: 4,
    marginBottom: 8,
    backgroundColor: t.tintNeutral,
  },
  option: {
    flex: 1,
    minHeight: 44,
    borderRadius: 18,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  selected: { backgroundColor: t.brandPrimary },
  text: { fontSize: 15, fontWeight: '600' as const, color: t.textPrimary },
  textSelected: { color: t.textOnPrimary },
});

const OPTIONS: Array<{ period: Period; label: string }> = [
  { period: 'monthly', label: 'Monthly' },
  { period: 'ytd', label: 'YTD' },
  { period: 'itd', label: 'ITD' },
];

interface Props {
  selected: Period;
  onSelect: (period: Period) => void;
}

/** The Monthly, YTD and ITD switch. It only picks a period and sends no call. */
export function PeriodSwitch({ selected, onSelect }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {OPTIONS.map(option => {
        const on = option.period === selected;
        return (
          <Pressable
            key={option.period}
            testID={`period-${option.period}`}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(option.period)}
            style={[styles.option, on && styles.selected]}
          >
            <Text style={[styles.text, on && styles.textSelected]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
