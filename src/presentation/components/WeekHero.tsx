import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { WeekPlanStatus } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { weekLabel } from '../../domain/weeks';
import type { WeekActions } from '../../domain/weekActions';
import { useThemedStyles } from '../providers/useThemedStyles';
import { DayChips } from './DayChips';
import { PillButton } from './PillButton';

const makeStyles = (t: ThemeTokens) => ({
  hero: {
    margin: 8,
    padding: 16,
    borderRadius: 16,
    backgroundColor: t.bgSurface,
    borderWidth: 1,
    borderColor: t.bgBorder,
  },
  top: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  arrow: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  arrowText: { fontSize: 22, color: t.iconPrimary },
  label: { fontSize: 22, fontWeight: '700' as const, color: t.textDark },
  progress: { fontSize: 15, color: t.textLight, textAlign: 'center' as const },
  note: {
    fontSize: 15,
    color: t.textLight,
    textAlign: 'center' as const,
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    marginTop: 12,
    gap: 12,
  },
});

interface Props {
  weekStart: string;
  status: WeekPlanStatus | null;
  actions: WeekActions;
  loading: boolean;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onCreate: () => void;
  onEdit: () => void;
  onWork: () => void;
}

/** The week label with arrows, the day chips, the progress line and the actions. */
export function WeekHero({
  weekStart,
  status,
  actions,
  loading,
  onPrevWeek,
  onNextWeek,
  onCreate,
  onEdit,
  onWork,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const planned = status ? status.plannedDays : [];
  return (
    <View testID="week-hero" style={styles.hero}>
      <View style={styles.top}>
        <Pressable
          testID="week-prev"
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          onPress={onPrevWeek}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <Text testID="week-label" style={styles.label}>
          {weekLabel(weekStart)}
        </Text>
        <Pressable
          testID="week-next"
          accessibilityRole="button"
          accessibilityLabel="Next week"
          onPress={onNextWeek}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>
      <DayChips testIDPrefix="hero-day" plannedDays={planned} />
      {status ? (
        <Text testID="week-progress" style={styles.progress}>
          {`${planned.length} of 5 days planned`}
        </Text>
      ) : null}
      {actions.note ? (
        <Text testID="week-note" style={styles.note}>
          {actions.note}
        </Text>
      ) : null}
      <View style={styles.actions}>
        {actions.create ? (
          <PillButton
            testID="week-create"
            label="Create"
            onPress={onCreate}
            disabled={loading}
          />
        ) : null}
        {actions.edit ? (
          <PillButton
            testID="week-edit"
            label="Edit"
            onPress={onEdit}
            disabled={loading}
          />
        ) : null}
        {actions.work ? (
          <PillButton
            testID="week-work"
            label="Work"
            variant="secondary"
            onPress={onWork}
          />
        ) : null}
      </View>
    </View>
  );
}
