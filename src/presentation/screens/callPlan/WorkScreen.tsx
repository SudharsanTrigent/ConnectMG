import React, { useEffect, useRef } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import type { PlannedVisit } from '../../../domain/callPlan';
import { tickKeyOf } from '../../../domain/ticks';
import type { ThemeTokens } from '../../../domain/theme';
import { PillButton } from '../../components/PillButton';
import { RouteDayChips } from '../../components/RouteDayChips';
import { ErrorState, EmptyState, Skeleton } from '../../components/StateBlocks';
import { VisitRow } from '../../components/VisitRow';
import { WeekHeader } from '../../components/WeekHeader';
import { useCallPlanWork } from '../../hooks/useCallPlanWork';
import { MapView } from '../../map/MapView';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.bgPage, padding: 16 },
  top: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 8,
  },
  body: { flex: 1, flexDirection: 'row' as const },
  left: { flex: 2, marginRight: 12 },
  right: { flex: 3 },
  visited: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: t.textPrimary,
    marginBottom: 8,
  },
  message: { fontSize: 14, color: t.textDanger, marginBottom: 8 },
  lineError: {
    position: 'absolute' as const,
    left: 8,
    right: 8,
    top: 8,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    padding: 8,
    borderRadius: 12,
    backgroundColor: t.tintRed,
  },
  lineErrorText: { flex: 1, fontSize: 13, color: t.textDanger },
  retry: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  retryText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
});

interface Props {
  weekStart: string;
  onBack: () => void;
  /** Tells the navigator which week is shown. */
  onWeekChange?: (weekStart: string) => void;
}

/** The Work view (W5 to W7): the week's visits with ticks on the tablet, the map and the route line. */
export function WorkScreen({ weekStart, onBack, onWeekChange }: Props) {
  const styles = useThemedStyles(makeStyles);
  const state = useCallPlanWork(weekStart, onWeekChange, onBack);
  const listRef = useRef<FlatList<PlannedVisit>>(null);
  const canTick = !state.isPast && state.status === 'ready';

  // A tapped pin selects its row and the list scrolls to it (W7 step 2).
  const index = state.visits.findIndex(
    visit => visit.visitId === state.selectedVisit,
  );
  useEffect(() => {
    if (index >= 0) {
      try {
        listRef.current?.scrollToIndex({ index, animated: true });
      } catch {
        // The row is not drawn yet; it is highlighted all the same.
      }
    }
  }, [index]);

  return (
    <View testID="work-screen" style={styles.screen}>
      <View style={styles.top}>
        <PillButton
          testID="work-back"
          label="‹ Call Plan"
          variant="secondary"
          accessibilityLabel="Back to Call Plan"
          onPress={onBack}
        />
        <WeekHeader
          testIDPrefix="work"
          weekStart={state.weekStart}
          onPrev={state.previousWeek}
          onNext={state.nextWeek}
        />
      </View>
      <RouteDayChips
        testIDPrefix="work-day"
        counts={state.counts}
        marks={NO_MARKS}
        selectedDay={state.selectedDay}
        onSelectDay={state.selectDay}
      />
      {state.status === 'ready' ? (
        <Text testID="visited-count" style={styles.visited}>
          {state.visitedText}
        </Text>
      ) : null}
      {state.tickMessage ? (
        <Text testID="tick-message" style={styles.message}>
          {state.tickMessage}
        </Text>
      ) : null}
      <View style={styles.body}>
        <View style={styles.left}>
          {state.status === 'loading' ? <Skeleton lines={5} /> : null}
          {state.status === 'error' ? (
            <ErrorState
              message={state.error ?? 'The week could not be read.'}
              onRetry={state.retryWeek}
            />
          ) : null}
          {state.status === 'empty' ? (
            <EmptyState message="No call plan for this week" />
          ) : null}
          {state.status === 'ready' ? (
            state.visits.length === 0 ? (
              <Text testID="work-day-empty" style={styles.visited}>
                No visits on this day
              </Text>
            ) : (
              <FlatList
                ref={listRef}
                testID="visit-list"
                data={state.visits}
                keyExtractor={visit => visit.visitId}
                extraData={[state.ticks, state.selectedVisit, canTick]}
                onScrollToIndexFailed={() => undefined}
                renderItem={({ item, index: position }) => (
                  <VisitRow
                    visit={item}
                    number={position + 1}
                    selected={state.selectedVisit === item.visitId}
                    ticked={state.ticks.has(tickKeyOf(item))}
                    canTick={canTick}
                    onSelect={() => state.selectVisit(item.visitId)}
                    onToggleTick={() => state.toggleTick(item)}
                  />
                )}
              />
            )
          ) : null}
        </View>
        <View style={styles.right}>
          <MapView
            testID="work-map"
            mode="route"
            routeLine={state.line}
            numberedPins={state.pins}
            ticked={state.tickedAgents}
            selectedAgent={state.selectedAgent}
            onPinTapped={state.selectAgent}
          />
          {state.lineError ? (
            <View testID="line-error" style={styles.lineError}>
              <Text testID="line-error-message" style={styles.lineErrorText}>
                {state.lineError}
              </Text>
              <Pressable
                testID="line-retry"
                accessibilityRole="button"
                accessibilityLabel="Retry"
                onPress={state.retryLine}
                style={styles.retry}
              >
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const NO_MARKS = {};
