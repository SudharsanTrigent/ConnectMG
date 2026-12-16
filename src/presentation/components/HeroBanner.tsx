import React from 'react';
import { Text, View } from 'react-native';
import type { RepStats } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import type { BlockState } from '../hooks/blockState';
import { useThemedStyles } from '../providers/useThemedStyles';
import { ErrorState, PartialState, Skeleton } from './StateBlocks';

const makeStyles = (t: ThemeTokens) => ({
  banner: {
    margin: 8,
    padding: 20,
    borderRadius: 20,
    backgroundColor: t.brandPrimaryDeep,
  },
  label: { fontSize: 14, color: t.textOnPrimary },
  premium: { fontSize: 44, fontWeight: '800' as const, color: t.textOnPrimary },
  tiles: { flexDirection: 'row' as const, marginTop: 12 },
  tile: {
    flex: 1,
    marginRight: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: t.overlayWhite18,
  },
  tileValue: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: t.textOnPrimary,
  },
  tileLabel: { fontSize: 14, color: t.textOnPrimary },
  empty: { fontSize: 16, color: t.textOnPrimary },
  surface: { borderRadius: 12, backgroundColor: t.bgSurface },
});

interface Props {
  state: BlockState<RepStats>;
  onRetry: () => void;
}

function CountTile({
  testID,
  label,
  value,
}: {
  testID: string;
  label: string;
  value: string;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View
      testID={testID}
      accessibilityLabel={`${label}: ${value}`}
      style={styles.tile}
    >
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

/** Premium Volume with the Agencies and Offices counts (W2 step 4). */
export function HeroBanner({ state, onRetry }: Props) {
  const styles = useThemedStyles(makeStyles);
  let body: React.ReactNode;
  const stats = state.value;
  if (state.status === 'error' && stats === null) {
    body = (
      <View style={styles.surface}>
        <ErrorState message={state.message ?? ''} onRetry={onRetry} />
      </View>
    );
  } else if (state.status === 'empty') {
    body = <Text style={styles.empty}>No statistics for last month</Text>;
  } else if (stats === null) {
    body = <Skeleton lines={2} />;
  } else {
    const content = (
      <>
        <Text style={styles.label}>Premium Volume</Text>
        <Text testID="hero-premium" style={styles.premium}>
          {stats.premiumVolume}
        </Text>
        <View style={styles.tiles}>
          <CountTile
            testID="hero-agencies"
            label="Agencies"
            value={stats.agencyCount}
          />
          <CountTile
            testID="hero-offices"
            label="Offices"
            value={stats.officeCount}
          />
        </View>
      </>
    );
    body = state.message ? (
      <PartialState failedParts={['statistics']} onRetry={onRetry}>
        {content}
      </PartialState>
    ) : (
      content
    );
  }
  return (
    <View testID="hero-banner" style={styles.banner}>
      {body}
    </View>
  );
}
