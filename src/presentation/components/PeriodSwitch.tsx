import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Period } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    flexDirection: 'row' as const,
    borderRadius: 10,
    padding: 3,
    backgroundColor: t.tintNeutral,
  },
  option: {
    minHeight: 38,
    minWidth: 56,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  selected: {
    backgroundColor: t.bgSurface,
    borderWidth: 1,
    borderColor: t.bgBorder,
  },
  text: { fontSize: 14, fontWeight: '500' as const, color: t.textSecondary },
  textSelected: { color: t.textDark },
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
