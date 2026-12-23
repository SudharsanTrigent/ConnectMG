import React, { useEffect, useRef } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';
import type { SchedulerMode } from '../../../domain/scheduler';
import type { ThemeTokens } from '../../../domain/theme';
import { DevNotice } from '../../components/DevNotice';
import { PillButton } from '../../components/PillButton';
import { PlanActionBar } from '../../components/PlanActionBar';
import { RouteDayChips } from '../../components/RouteDayChips';
import { RouteDayPanel } from '../../components/RouteDayPanel';
import { WeekHeader } from '../../components/WeekHeader';
import { useOptimizeRoutes } from '../../hooks/useOptimizeRoutes';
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
  banner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    padding: 12,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: t.tintRed,
  },
  info: { backgroundColor: t.tintAmber },
  bannerText: { flex: 1, fontSize: 14, color: t.textDanger },
  infoText: { color: t.textWarning },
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
  mode: SchedulerMode;
  /** Back to Search Results with the scheduler unchanged. */
  onBack: () => void;
  /** A plan was sent in a release build: back to Call Plan home. */
  onDone: () => void;
  /** Tells the navigator to block the back gesture while a send runs. */
  onSendingChange?: (sending: boolean) => void;
}

/** Optimize Routes (W2 to W4, W7): one route per day, numbered stops, Create or Update. */
export function OptimizeRoutesScreen({
  weekStart,
  mode,
  onBack,
  onDone,
  onSendingChange,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const state = useOptimizeRoutes(weekStart, mode, onDone);
  const { sending } = state;

  // While a send runs, the Android back button does nothing (performance-design).
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => sending,
    );
    return () => subscription.remove();
  }, [sending]);
  // The navigator passes a new callback on every render, and calling it sets
  // screen options, which renders again. Keep the latest callback in a ref and
  // report only when `sending` really changes, so opening the screen cannot loop.
  const sendingChangeRef = useRef(onSendingChange);
  sendingChangeRef.current = onSendingChange;
  const reportedSending = useRef<boolean | null>(null);
  useEffect(() => {
    if (reportedSending.current === sending) {
      return;
    }
    reportedSending.current = sending;
    sendingChangeRef.current?.(sending);
  }, [sending]);

  const { banner } = state;
  return (
    <View testID="optimize-routes-screen" style={styles.screen}>
      <View style={styles.top}>
        <PillButton
          testID="optimize-back"
          label="‹ Search Results"
          variant="secondary"
          accessibilityLabel="Back to Search Results"
          disabled={sending}
          onPress={onBack}
        />
        <WeekHeader
          testIDPrefix="optimize"
          weekStart={weekStart}
          suffix={state.mode === 'edit' ? 'Edit' : 'Create'}
        />
      </View>
      <RouteDayChips
        testIDPrefix="route-day"
        counts={state.counts}
        marks={state.marks}
        selectedDay={state.selectedDay}
        onSelectDay={state.selectDay}
      />
      <View style={styles.body}>
        <View style={styles.left}>
          <RouteDayPanel
            stops={state.stops}
            state={state.dayState}
            selectedStop={state.selectedStop}
            onSelectStop={state.selectStop}
            onRetry={state.retryDay}
          />
        </View>
        <View style={styles.right}>
          <MapView
            testID="route-map"
            mode="route"
            routeLine={state.line}
            numberedPins={state.pins}
            selectedAgent={state.selectedStop}
            onPinTapped={state.selectStop}
          />
        </View>
      </View>
      {banner && banner.kind === 'dev' ? (
        <DevNotice message={banner.message} onDismiss={state.dismissBanner} />
      ) : null}
      {banner && banner.kind !== 'dev' ? (
        <View
          testID="plan-banner"
          style={[styles.banner, banner.kind === 'info' ? styles.info : null]}
        >
          <Text
            testID="plan-banner-message"
            style={[
              styles.bannerText,
              banner.kind === 'info' ? styles.infoText : null,
            ]}
          >
            {banner.message}
          </Text>
          {banner.canRetry ? (
            <Pressable
              testID="plan-retry"
              accessibilityRole="button"
              accessibilityLabel="Retry"
              disabled={sending}
              onPress={state.send}
              style={styles.retry}
            >
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <PlanActionBar
        mode={state.mode}
        sending={sending}
        canSend={state.canSend}
        onBack={onBack}
        onSend={state.send}
      />
    </View>
  );
}
