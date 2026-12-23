import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { isValidPosition } from '../../core/geo';
import type { ScheduledAgent } from '../../domain/callPlan';
import type { RouteDayState } from '../../domain/routeQueue';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  panel: { flex: 1 },
  summary: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: t.textPrimary,
    marginBottom: 8,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  rowSelected: { backgroundColor: t.tintBlueStrong },
  number: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  numberText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: t.iconPrimary,
  },
  body: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600' as const, color: t.textDark },
  detail: { fontSize: 13, color: t.textLight },
  note: { fontSize: 12, color: t.textWarning },
  message: { fontSize: 15, color: t.textPrimary, paddingVertical: 8 },
  error: { fontSize: 15, color: t.textDanger, paddingVertical: 8 },
  retry: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
    alignSelf: 'flex-start' as const,
    marginBottom: 8,
  },
  retryText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
});

export const MSG_NO_AGENTS_DAY = 'No agents on this day';
export const LABEL_NO_POSITION = 'No position, not routed';

interface Props {
  /** The stops in the order shown: the route order for an optimized day. */
  stops: ScheduledAgent[];
  state: RouteDayState;
  selectedStop: string | null;
  onSelectStop: (agentNumber: string) => void;
  onRetry: () => void;
}

/** "42.3 km · 1h 12m" when Google returned totals. */
export function RouteSummaryLine({ state }: { state: RouteDayState }) {
  const styles = useThemedStyles(makeStyles);
  const route = state.route;
  if (!route || (route.distanceText === null && route.durationText === null)) {
    return null;
  }
  const parts = [route.distanceText, route.durationText].filter(
    (part): part is string => part !== null,
  );
  return (
    <Text testID="route-summary" style={styles.summary}>
      {parts.join(' · ')}
    </Text>
  );
}

/** The day's stops with their numbers, and the day's message with Retry when it failed. */
export function RouteDayPanel({
  stops,
  state,
  selectedStop,
  onSelectStop,
  onRetry,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  if (stops.length === 0) {
    return (
      <Text testID="day-empty" style={styles.message}>
        {MSG_NO_AGENTS_DAY}
      </Text>
    );
  }
  const asking = state.status === 'asking';
  return (
    <View testID="route-day-panel" style={styles.panel}>
      {state.status === 'failed' ? (
        <View testID="day-failed">
          <Text testID="day-message" style={styles.error}>
            {state.message}
          </Text>
          <Pressable
            testID="day-retry"
            accessibilityRole="button"
            accessibilityLabel="Retry"
            onPress={onRetry}
            style={styles.retry}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}
      {state.status === 'noRoute' ? (
        <Text testID="day-message" style={styles.message}>
          {state.message}
        </Text>
      ) : null}
      <RouteSummaryLine state={state} />
      <ScrollView>
        {stops.map((agent, index) => {
          const positioned = isValidPosition(agent.latitude, agent.longitude);
          const selected = selectedStop === agent.agentNumber;
          return (
            <Pressable
              key={agent.agentNumber}
              testID={`stop-row-${agent.agentNumber}`}
              accessibilityRole="button"
              accessibilityLabel={`Stop ${index + 1}, ${agent.name}`}
              accessibilityState={{ selected }}
              onPress={() => onSelectStop(agent.agentNumber)}
              style={[styles.row, selected ? styles.rowSelected : null]}
            >
              <View style={styles.number}>
                {asking ? (
                  <ActivityIndicator
                    testID={`stop-loading-${agent.agentNumber}`}
                    size="small"
                  />
                ) : (
                  <Text
                    testID={`stop-number-${agent.agentNumber}`}
                    style={styles.numberText}
                  >
                    {positioned ? String(index + 1) : '–'}
                  </Text>
                )}
              </View>
              <View style={styles.body}>
                <Text style={styles.name} numberOfLines={1}>
                  {agent.name}
                </Text>
                <Text style={styles.detail} numberOfLines={1}>
                  {`${agent.agentNumber} · ${agent.city}`}
                </Text>
                {positioned ? null : (
                  <Text
                    testID={`stop-noposition-${agent.agentNumber}`}
                    style={styles.note}
                  >
                    {LABEL_NO_POSITION}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
