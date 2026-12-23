import React from 'react';
import { ImageBackground, Text, View, useWindowDimensions } from 'react-native';
import { Building2, CircleDollarSign, FileText } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { RepStats } from '../../domain/metrics';
import type { ThemeTokens } from '../../domain/theme';
import type { BlockState } from '../hooks/blockState';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';
import { ErrorState, PartialState, Skeleton } from './StateBlocks';

// The Figma hero artwork: gradient, soft circles and wave lines.
const HERO_LIGHT_PORTRAIT = require('../../../assets/images/home-hero-light-ipad-pro-11-portrait.png');
const HERO_LIGHT_LANDSCAPE = require('../../../assets/images/home-hero-light-ipad-pro-11-landscape.png');
const HERO_DARK = require('../../../assets/images/home-hero-dark-ipad-landscape.png');

const makeStyles = (t: ThemeTokens) => ({
  banner: {
    margin: 8,
    padding: 24,
    borderRadius: 20,
    overflow: 'hidden' as const,
    // Shown while the artwork loads; the artwork's own base colour.
    backgroundColor: t.brandPrimary,
  },
  art: { borderRadius: 20 },
  content: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
  },
  main: { flexGrow: 1, flexBasis: 260 },
  labelRow: { flexDirection: 'row' as const, alignItems: 'center' as const },
  labelIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.overlayWhite18,
  },
  label: { fontSize: 16, color: t.textOnPrimary },
  premium: {
    fontSize: 48,
    fontWeight: '500' as const,
    marginTop: 8,
    color: t.textOnPrimary,
  },
  tiles: { flexDirection: 'row' as const },
  tile: {
    minWidth: 130,
    marginLeft: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: t.overlayWhite18,
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    marginRight: 12,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.overlayWhite16,
  },
  tileValue: {
    fontSize: 26,
    fontWeight: '500' as const,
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
  icon: Icon,
}: {
  testID: string;
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <View
      testID={testID}
      accessibilityLabel={`${label}: ${value}`}
      style={styles.tile}
    >
      <View style={styles.tileIcon}>
        <Icon size={18} color={tokens.textOnPrimary} />
      </View>
      <View>
        <Text style={styles.tileValue}>{value}</Text>
        <Text style={styles.tileLabel}>{label}</Text>
      </View>
    </View>
  );
}

/** Premium Volume with the Agencies and Offices counts (W2 step 4). */
export function HeroBanner({ state, onRetry }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens, scheme } = useTheme();
  const { width, height } = useWindowDimensions();
  const art =
    scheme === 'dark'
      ? HERO_DARK
      : width > height
      ? HERO_LIGHT_LANDSCAPE
      : HERO_LIGHT_PORTRAIT;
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
      <View style={styles.content}>
        <View style={styles.main}>
          <View style={styles.labelRow}>
            <View style={styles.labelIcon}>
              <CircleDollarSign size={18} color={tokens.textOnPrimary} />
            </View>
            <Text style={styles.label}>Premium Volume</Text>
          </View>
          <Text testID="hero-premium" style={styles.premium}>
            {stats.premiumVolume}
          </Text>
        </View>
        <View style={styles.tiles}>
          <CountTile
            testID="hero-agencies"
            label="Agencies"
            value={stats.agencyCount}
            icon={Building2}
          />
          <CountTile
            testID="hero-offices"
            label="Offices"
            value={stats.officeCount}
            icon={FileText}
          />
        </View>
      </View>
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
    <ImageBackground
      testID="hero-banner"
      source={art}
      resizeMode="cover"
      style={styles.banner}
      imageStyle={styles.art}
    >
      {body}
    </ImageBackground>
  );
}
