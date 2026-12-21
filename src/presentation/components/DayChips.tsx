import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { DAYS, DAY_NAMES } from '../../domain/callPlan';
import type { Day } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: { flexDirection: 'row' as const, marginVertical: 8 },
  chip: {
    flex: 1,
    minHeight: 44,
    marginHorizontal: 4,
    borderRadius: 12,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintNeutral,
  },
  planned: { backgroundColor: t.tintGreen },
  selected: { backgroundColor: t.brandPrimaryHi },
  day: { fontSize: 14, fontWeight: '700' as const, color: t.textPrimary },
  count: { fontSize: 13, color: t.textLight },
  selectedText: { color: t.textOnPrimary },
});

interface Props {
  testIDPrefix: string;
  /** Days that have something planned (Call Plan home). */
  plannedDays?: Day[];
  /** Number of agents on each day (the scheduler card). */
  counts?: Record<Day, number>;
  selectedDay?: Day;
  onSelectDay?: (day: Day) => void;
}

/** The five weekday chips Monday to Friday. */
export function DayChips({
  testIDPrefix,
  plannedDays = [],
  counts,
  selectedDay,
  onSelectDay,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      {DAYS.map(day => {
        const isSelected = selectedDay === day;
        const count = counts ? counts[day] : undefined;
        const planned = plannedDays.includes(day);
        const label =
          count === undefined
            ? `${DAY_NAMES[day]}${planned ? ', planned' : ''}`
            : `${DAY_NAMES[day]}, ${count} agent${count === 1 ? '' : 's'}`;
        return (
          <Pressable
            key={day}
            testID={`${testIDPrefix}-${day}`}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: isSelected }}
            disabled={!onSelectDay}
            onPress={() => onSelectDay?.(day)}
            style={[
              styles.chip,
              planned ? styles.planned : null,
              isSelected ? styles.selected : null,
            ]}
          >
            <Text style={[styles.day, isSelected ? styles.selectedText : null]}>
              {day}
            </Text>
            {count !== undefined ? (
              <Text
                testID={`${testIDPrefix}-${day}-count`}
                style={[styles.count, isSelected ? styles.selectedText : null]}
              >
                {String(count)}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
