import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DAYS, DAY_NAMES } from '../../domain/callPlan';
import type { Day, ScheduledAgent, SchedulerDays } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { weekLabel } from '../../domain/weeks';
import type { WeekState } from '../hooks/useSearchResults';
import { useThemedStyles } from '../providers/useThemedStyles';
import { DayChips } from './DayChips';
import { PillButton } from './PillButton';
import { ErrorState, Skeleton } from './StateBlocks';

const makeStyles = (t: ThemeTokens) => ({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  title: { fontSize: 18, fontWeight: '700' as const, color: t.textDark },
  weekRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginVertical: 8,
  },
  arrow: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  arrowOff: { opacity: 0.4 },
  arrowText: { fontSize: 22, color: t.iconPrimary },
  week: { fontSize: 16, fontWeight: '600' as const, color: t.textPrimary },
  empty: { fontSize: 14, color: t.textLight, paddingVertical: 12 },
  row: {
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  rowBody: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600' as const, color: t.textDark },
  detail: { fontSize: 13, color: t.textLight },
  small: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  smallOff: { opacity: 0.35 },
  smallText: { fontSize: 18, color: t.iconPrimary },
  minus: { fontSize: 22, color: t.statusDanger },
  message: { fontSize: 14, color: t.textDanger, marginTop: 8 },
  buttons: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
    marginTop: 12,
    gap: 12,
  },
});

interface Props {
  weekStart: string;
  weekState: WeekState;
  weekMessage: string | null;
  mode: 'create' | 'edit';
  days: SchedulerDays;
  counts: Record<Day, number>;
  selectedDay: Day;
  canGoPrevious: boolean;
  removing: boolean;
  canOptimize: boolean;
  actionMessage: string | null;
  canRetryRemove: boolean;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onRetryWeek: () => void;
  onSelectDay: (day: Day) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onRemove: (agent: ScheduledAgent) => void;
  onRetryRemove: () => void;
  onRefine: () => void;
  onOptimize: () => void;
  /** Update Call Plan in Edit mode: sends the week in the rep's own order (U5). */
  onUpdate?: () => void;
  /** True while a create or update call runs: both plan buttons are disabled. */
  updating?: boolean;
}

export const MSG_ADD_SOME_AGENTS = 'Please add some agents';

/** The week's scheduler: week switcher, day chips with counts, the day's agents (W5). */
export function SchedulerCard(props: Props) {
  const styles = useThemedStyles(makeStyles);
  const {
    weekStart,
    weekState,
    weekMessage,
    mode,
    days,
    counts,
    selectedDay,
    canGoPrevious,
    removing,
    canOptimize,
    actionMessage,
    canRetryRemove,
  } = props;
  const list = days[selectedDay];
  const ready = weekState === 'ready';
  const updating = props.updating === true;
  const [hint, setHint] = useState(false);
  const isEmpty = ready && DAYS.every(day => counts[day] === 0);
  // A tap on a disabled plan button explains why in one line (W1 step 3).
  const explain = () => {
    if (isEmpty) {
      setHint(true);
    }
  };
  return (
    <View testID="scheduler-card" style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        Call Plan
      </Text>
      <View style={styles.weekRow}>
        <Pressable
          testID="scheduler-prev"
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          accessibilityState={{ disabled: !canGoPrevious }}
          disabled={!canGoPrevious}
          onPress={props.onPrevWeek}
          style={[styles.arrow, canGoPrevious ? null : styles.arrowOff]}
        >
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <Text testID="scheduler-week" style={styles.week}>
          {`${weekLabel(weekStart)} · ${mode === 'edit' ? 'Edit' : 'Create'}`}
        </Text>
        <Pressable
          testID="scheduler-next"
          accessibilityRole="button"
          accessibilityLabel="Next week"
          onPress={props.onNextWeek}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>
      {weekState === 'loading' ? <Skeleton lines={3} /> : null}
      {weekState === 'error' ? (
        <ErrorState message={weekMessage ?? ''} onRetry={props.onRetryWeek} />
      ) : null}
      {ready ? (
        <>
          <DayChips
            testIDPrefix="sched-day"
            counts={counts}
            selectedDay={selectedDay}
            onSelectDay={props.onSelectDay}
          />
          {list.length === 0 ? (
            <Text testID="scheduled-empty" style={styles.empty}>
              {`No agents on ${DAY_NAMES[selectedDay]}`}
            </Text>
          ) : (
            list.map((agent, index) => (
              <View
                key={agent.agentNumber}
                testID={`scheduled-row-${agent.agentNumber}`}
                style={styles.row}
              >
                <View style={styles.rowBody}>
                  <Text style={styles.name} numberOfLines={1}>
                    {agent.name}
                  </Text>
                  <Text style={styles.detail} numberOfLines={1}>
                    {`${agent.agentNumber} · ${agent.city}`}
                  </Text>
                </View>
                <Pressable
                  testID={`move-up-${agent.agentNumber}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${agent.name} up`}
                  disabled={index === 0}
                  onPress={() => props.onMoveUp(index)}
                  style={[styles.small, index === 0 ? styles.smallOff : null]}
                >
                  <Text style={styles.smallText}>↑</Text>
                </Pressable>
                <Pressable
                  testID={`move-down-${agent.agentNumber}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${agent.name} down`}
                  disabled={index === list.length - 1}
                  onPress={() => props.onMoveDown(index)}
                  style={[
                    styles.small,
                    index === list.length - 1 ? styles.smallOff : null,
                  ]}
                >
                  <Text style={styles.smallText}>↓</Text>
                </Pressable>
                <Pressable
                  testID={`remove-${agent.agentNumber}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${agent.name}`}
                  accessibilityState={{ disabled: removing }}
                  disabled={removing}
                  onPress={() => props.onRemove(agent)}
                  style={[styles.small, removing ? styles.smallOff : null]}
                >
                  <Text style={styles.minus}>−</Text>
                </Pressable>
              </View>
            ))
          )}
        </>
      ) : null}
      {actionMessage ? (
        <>
          <Text testID="scheduler-message" style={styles.message}>
            {actionMessage}
          </Text>
          {canRetryRemove ? (
            <PillButton
              testID="remove-retry"
              label="Retry"
              variant="secondary"
              onPress={props.onRetryRemove}
            />
          ) : null}
        </>
      ) : null}
      {hint && isEmpty ? (
        <Text testID="scheduler-hint" style={styles.message}>
          {MSG_ADD_SOME_AGENTS}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <PillButton
          testID="refine-search"
          label="Refine Search"
          variant="secondary"
          disabled={updating}
          onPress={props.onRefine}
        />
        <Pressable
          testID="optimize-routes-tap"
          accessible={false}
          onPress={explain}
        >
          <PillButton
            testID="optimize-routes"
            label="Optimize Routes"
            variant={mode === 'edit' ? 'secondary' : 'primary'}
            disabled={!canOptimize || updating}
            onPress={props.onOptimize}
          />
        </Pressable>
        {mode === 'edit' ? (
          <Pressable
            testID="update-plan-tap"
            accessible={false}
            onPress={explain}
          >
            <PillButton
              testID="update-plan"
              label="Update Call Plan"
              busy={updating}
              disabled={!canOptimize || updating}
              onPress={props.onUpdate}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
