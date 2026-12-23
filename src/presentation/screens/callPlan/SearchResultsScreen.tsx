import React, { useCallback, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import type { AgentSummary } from '../../../domain/agents';
import type { SchedulerMode } from '../../../domain/scheduler';
import type { ThemeTokens } from '../../../domain/theme';
import { CallPlanAgentRow } from '../../components/CallPlanAgentRow';
import { DevNotice } from '../../components/DevNotice';
import { PillButton } from '../../components/PillButton';
import { SchedulerCard } from '../../components/SchedulerCard';
import { EmptyState, Skeleton } from '../../components/StateBlocks';
import { usePlanSend } from '../../hooks/usePlanSend';
import { useSearchResults } from '../../hooks/useSearchResults';
import { MapView } from '../../map/MapView';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.bgPage, padding: 16 },
  top: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
  },
  body: { flex: 1, flexDirection: 'row' as const },
  left: { flex: 3, marginRight: 12 },
  right: { flex: 2 },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 8,
  },
  count: { fontSize: 18, fontWeight: '700' as const, color: t.textDark },
  switch: { flexDirection: 'row' as const, gap: 8 },
  legend: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    marginBottom: 8,
    gap: 12,
  },
  legendItem: { flexDirection: 'row' as const, alignItems: 'center' as const },
  dot: { width: 12, height: 12, borderRadius: 6, marginRight: 4 },
  legendText: { fontSize: 13, color: t.textLight },
  filter: {
    minHeight: 44,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
    color: t.textDark,
    backgroundColor: t.bgSurface,
  },
  list: { flex: 1 },
  mapBox: { flex: 1 },
  hidden: { display: 'none' as const },
});

interface Props {
  weekStart: string;
  mode: SchedulerMode;
  onBack: () => void;
  /** Goes back to Set Region with the filters kept. */
  onRefine: () => void;
  /** Hands the scheduler (C8) to Optimize Routes (U5). */
  onOptimize?: () => void;
  /** Update Call Plan worked in a release build: back to Call Plan home (U5). */
  onPlanSent?: () => void;
}

function Legend() {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const items = [
    { label: 'Agent', color: tokens.brandPrimary },
    { label: 'Active', color: tokens.statusSuccess },
    { label: 'Suspended', color: tokens.statusWarning },
    { label: 'Canceled', color: tokens.statusDanger },
    { label: 'Scheduled', color: tokens.textSuccess },
  ];
  return (
    <View testID="results-legend" style={styles.legend}>
      {items.map(item => (
        <View key={item.label} style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: item.color }]} />
          <Text style={styles.legendText}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

/** Search Results: list or map of agents beside the weekday scheduler (W4 to W6). */
export function SearchResultsScreen({
  weekStart,
  mode,
  onBack,
  onRefine,
  onOptimize,
  onPlanSent,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const state = useSearchResults(weekStart, mode);
  const { sending, send: sendPlan } = usePlanSend();
  const [planMessage, setPlanMessage] = useState<string | null>(null);
  // Update Call Plan: the week goes as the rep ordered it, with no route step (W1 step 2).
  const update = useCallback(() => {
    setPlanMessage(null);
    sendPlan()
      .then(outcome => {
        if (outcome.kind === 'done') {
          onPlanSent?.();
        } else if (outcome.kind !== 'busy' && outcome.kind !== 'dropped') {
          setPlanMessage(outcome.message);
        }
      })
      .catch(() => undefined);
  }, [sendPlan, onPlanSent]);
  const renderRow = useCallback(
    ({ item }: { item: AgentSummary }) => (
      <CallPlanAgentRow
        agent={item}
        scheduledDay={state.dayOfNumber(item.agentNumber)}
        onAdd={state.add}
      />
    ),
    [state],
  );
  const noResults = state.results === null || state.results.agents.length === 0;
  const canAdd = state.weekState === 'ready';
  return (
    <View testID="search-results" style={styles.screen}>
      <View style={styles.top}>
        <PillButton
          testID="back-set-region"
          label="‹ Set Region"
          variant="secondary"
          accessibilityLabel="Back to Set Region"
          onPress={onBack}
        />
      </View>
      {state.notice ? (
        <DevNotice message={state.notice} onDismiss={state.dismissNotice} />
      ) : null}
      {planMessage ? (
        <DevNotice
          message={planMessage}
          onDismiss={() => setPlanMessage(null)}
        />
      ) : null}
      <View style={styles.body}>
        <View style={styles.left}>
          <View style={styles.header}>
            <Text testID="results-count" style={styles.count}>
              {`${state.results ? state.results.agents.length : 0} agents`}
            </Text>
            <View style={styles.switch}>
              <PillButton
                testID="view-list"
                label="List View"
                variant={state.viewMode === 'list' ? 'primary' : 'secondary'}
                onPress={() => state.setViewMode('list')}
              />
              <PillButton
                testID="view-map"
                label="Map View"
                variant={state.viewMode === 'map' ? 'primary' : 'secondary'}
                onPress={() => state.setViewMode('map')}
              />
            </View>
          </View>
          <Legend />
          <TextInput
            testID="agent-filter"
            accessibilityLabel="Search by agent name or number"
            placeholder="Search by agent name or number"
            value={state.filterText}
            onChangeText={state.setFilterText}
            autoCorrect={false}
            style={styles.filter}
          />
          <View style={state.viewMode === 'list' ? styles.list : styles.hidden}>
            {!state.resultsLoaded ? (
              <Skeleton lines={5} />
            ) : noResults ? (
              <EmptyState
                message={
                  state.results === null ? 'No search yet' : 'No agents found'
                }
                actionLabel="Refine Search"
                onAction={onRefine}
              />
            ) : (
              <FlatList
                testID="agent-list"
                data={state.listAgents}
                keyExtractor={agent => agent.agentNumber}
                renderItem={renderRow}
                extraData={state.scheduled}
                initialNumToRender={12}
                windowSize={7}
              />
            )}
          </View>
          <View
            style={state.viewMode === 'map' ? styles.mapBox : styles.hidden}
          >
            <MapView
              testID="results-map"
              centre={state.centre}
              agents={state.results ? state.results.agents : undefined}
              scheduled={state.scheduled}
              visible={state.viewMode === 'map'}
            />
          </View>
        </View>
        <View style={styles.right}>
          <SchedulerCard
            weekStart={state.weekStart}
            weekState={state.weekState}
            weekMessage={state.weekMessage}
            mode={state.mode}
            days={state.days}
            counts={state.counts}
            selectedDay={state.selectedDay}
            canGoPrevious={state.canGoPrevious}
            removing={state.removing}
            canOptimize={state.canOptimize}
            actionMessage={state.actionMessage}
            canRetryRemove={state.canRetryRemove}
            onPrevWeek={state.previousWeek}
            onNextWeek={state.nextWeek}
            onRetryWeek={state.retryWeek}
            onSelectDay={state.selectDay}
            onMoveUp={state.moveUp}
            onMoveDown={state.moveDown}
            onRemove={state.remove}
            onRetryRemove={state.retryRemove}
            onRefine={onRefine}
            onOptimize={() => onOptimize?.()}
            onUpdate={update}
            updating={sending}
          />
          {!canAdd ? (
            <Text testID="add-disabled-note" style={styles.legendText}>
              The week must be read before agents can be added.
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}
