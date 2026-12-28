import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { PencilLine } from 'lucide-react-native';
import { asOfText } from '../../../domain/dates';
import type { AgentProduction, Period } from '../../../domain/metrics';
import {
  productionPenetration,
  zeroPeriodMetrics,
} from '../../../domain/statsFormat';
import type { ThemeTokens } from '../../../domain/theme';
import type { BlockState } from '../../hooks/blockState';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { BlockBody } from '../BlockBody';
import { Card } from '../Card';
import { MetricTile } from '../MetricTile';
import { PeriodSwitch } from '../PeriodSwitch';
import { TILES } from '../PerformanceMetricsCard';

const makeStyles = (t: ThemeTokens) => ({
  card: { flexGrow: 0, flexBasis: 'auto' as const },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    marginHorizontal: -6,
  },
  info: {
    padding: 10,
    marginTop: 6,
    borderRadius: 10,
    backgroundColor: t.tintBlue,
  },
  infoText: { fontSize: 14, color: t.textPrimary },
  footer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginTop: 12,
  },
  asOfWrap: { flex: 1, alignItems: 'center' as const },
  asOf: { fontSize: 14, color: t.textLight },
  notes: {
    flex: 1,
    minHeight: 48,
    marginLeft: 12,
    borderRadius: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  notesText: {
    marginLeft: 10,
    fontSize: 17,
    fontWeight: '500' as const,
    color: t.textOnPrimary,
  },
});

/** What each figure means, written for the rep (read from the Flutter labels). */
const TILE_INFO: Record<string, string> = {
  'new-business': 'Count of new business applications written by this agent.',
  'loss-ratio': 'Incurred losses divided by earned premium for this agent.',
  'written-premium': 'Premium written by this agent in the period.',
  inforce: 'Number of policies in force for this agent.',
  requotes: 'Count of requotes by this agent in the period.',
  penetration: 'Share of the agent’s submissions that became policies.',
};

interface Props {
  state: BlockState<AgentProduction>;
  onRetry: () => void;
  onOpenNotes: () => void;
  /** The agent record's premium volume; Penetration is new business over it. */
  premiumVolume: string | null;
  style?: StyleProp<ViewStyle>;
}

/** The agent's six production tiles in two columns with the period switch, the As of footer and Notes (S3). */
export function AgentMetricsCard({
  state,
  onRetry,
  onOpenNotes,
  premiumVolume,
  style,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  // The switch is local state and sends no call (S3 step 1).
  const [period, setPeriod] = useState<Period>('monthly');
  const [infoId, setInfoId] = useState<string | null>(null);
  // An agent with no statistics still shows all six tiles, at zero.
  const shown: BlockState<AgentProduction> =
    state.status === 'empty'
      ? {
          status: 'loaded',
          message: null,
          value: {
            reportMonth: state.value?.reportMonth ?? '',
            newBusinessMonthlyRaw: 0,
            monthly: zeroPeriodMetrics(),
            ytd: zeroPeriodMetrics(),
            itd: zeroPeriodMetrics(),
          },
        }
      : state;
  return (
    <Card
      testID="agent-metrics-card"
      title="Performance Metrics"
      style={[styles.card, style]}
      action={<PeriodSwitch selected={period} onSelect={setPeriod} />}
    >
      <BlockBody
        state={shown}
        emptyMessage="No statistics for last month"
        partName="statistics"
        onRetry={onRetry}
        render={production => (
          <View style={styles.grid}>
            {TILES.map(({ id, label, key, palette, icon }) => {
              const tile =
                key === 'penetration'
                  ? productionPenetration(
                      production.newBusinessMonthlyRaw,
                      premiumVolume,
                    )
                  : production[period][key];
              return (
                <MetricTile
                  key={id}
                  testID={`agent-metric-${id}`}
                  label={label}
                  display={tile.display}
                  tone={tile.tone}
                  palette={palette}
                  icon={icon}
                  layout="summary"
                  onInfo={() => setInfoId(open => (open === id ? null : id))}
                />
              );
            })}
          </View>
        )}
      />
      {infoId ? (
        <View testID="metric-info" style={styles.info}>
          <Text style={styles.infoText}>{TILE_INFO[infoId]}</Text>
        </View>
      ) : null}
      <View style={styles.footer}>
        <View style={styles.asOfWrap}>
          {state.value && state.status !== 'empty' ? (
            <Text testID="agent-metrics-as-of" style={styles.asOf}>
              {asOfText(state.value.reportMonth)}
            </Text>
          ) : null}
        </View>
        <Pressable
          testID="notes-button"
          accessibilityRole="button"
          accessibilityLabel="Open Notes"
          onPress={onOpenNotes}
          style={styles.notes}
        >
          <PencilLine size={20} color={tokens.textOnPrimary} />
          <Text style={styles.notesText}>Notes</Text>
        </Pressable>
      </View>
    </Card>
  );
}
