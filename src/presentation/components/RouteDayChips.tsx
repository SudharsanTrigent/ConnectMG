import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { DAYS, DAY_NAMES } from '../../domain/callPlan';
import type { Day } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: { flexDirection: 'row' as const, marginVertical: 8 },
  chip: {
    flex: 1,
    minHeight: 64,
    minWidth: 44,
    marginHorizontal: 4,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintNeutral,
  },
  selected: { backgroundColor: t.brandPrimaryHi },
  off: { opacity: 0.5 },
  day: { fontSize: 14, fontWeight: '700' as const, color: t.textPrimary },
  badge: { fontSize: 13, color: t.textLight },
  mark: { fontSize: 11, color: t.textWarning },
  selectedText: { color: t.textOnPrimary },
  loading: { flexDirection: 'row' as const, alignItems: 'center' as const },
});

export type DayMark = 'loading' | 'notOptimized';

interface Props {
  testIDPrefix: string;
  /** The stop or visit count shown in the badge. */
  counts: Record<Day, number>;
  /** A small label under the badge: a loading mark or "Not optimized". */
  marks?: Partial<Record<Day, DayMark>>;
  selectedDay: Day;
  onSelectDay: (day: Day) => void;
}

/** Monday to Friday chips with a count badge and a text mark (never colour alone). */
export function RouteDayChips({
  testIDPrefix,
  counts,
  marks = {},
  selectedDay,
  onSelectDay,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <View style={styles.row}>
      {DAYS.map(day => {
        const isSelected = selectedDay === day;
        const mark = marks[day];
        const count = counts[day];
        const textStyle = isSelected ? styles.selectedText : null;
        const label = `${DAY_NAMES[day]}, ${count} stop${
          count === 1 ? '' : 's'
        }${
          mark === 'loading'
            ? ', loading'
            : mark === 'notOptimized'
            ? ', not optimized'
            : ''
        }`;
        return (
          <Pressable
            key={day}
            testID={`${testIDPrefix}-${day}`}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelectDay(day)}
            style={[styles.chip, isSelected ? styles.selected : null]}
          >
            <Text style={[styles.day, textStyle]}>{day}</Text>
            <Text
              testID={`${testIDPrefix}-${day}-count`}
              style={[styles.badge, textStyle]}
            >
              {String(count)}
            </Text>
            {mark === 'loading' ? (
              <View style={styles.loading}>
                <ActivityIndicator
                  size="small"
                  color={isSelected ? tokens.textOnPrimary : tokens.iconPrimary}
                />
                <Text
                  testID={`${testIDPrefix}-${day}-mark`}
                  style={[styles.mark, textStyle]}
                >
                  Loading
                </Text>
              </View>
            ) : null}
            {mark === 'notOptimized' ? (
              <Text
                testID={`${testIDPrefix}-${day}-mark`}
                style={[styles.mark, textStyle]}
              >
                Not optimized
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
