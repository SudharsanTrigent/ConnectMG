import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  skeletonRow: {
    height: 16,
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: t.bgBorder,
  },
  skeleton: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: t.bgSurface,
  },
  block: {
    alignItems: 'center' as const,
    padding: 24,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 12,
  },
  emptyIcon: { backgroundColor: t.tintBlue },
  errorIcon: { backgroundColor: t.tintRed },
  iconText: { fontSize: 24, color: t.iconPrimary },
  errorIconText: { fontSize: 24, color: t.statusDanger },
  message: {
    fontSize: 16,
    textAlign: 'center' as const,
    color: t.textPrimary,
    marginBottom: 12,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
  banner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    padding: 12,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: t.tintAmber,
  },
  bannerText: { flex: 1, fontSize: 14, color: t.textWarning, marginRight: 12 },
});

export function Skeleton({ lines = 3 }: { lines?: number }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View
      testID="state-skeleton"
      accessibilityLabel="Loading"
      style={styles.skeleton}
    >
      {Array.from({ length: lines }, (_, i) => (
        <View key={i} style={styles.skeletonRow} />
      ))}
    </View>
  );
}

interface EmptyProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ message, actionLabel, onAction }: EmptyProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="state-empty" style={styles.block}>
      <View style={[styles.icon, styles.emptyIcon]}>
        <Text style={styles.iconText}>○</Text>
      </View>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          testID="state-empty-action"
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={styles.button}
        >
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ErrorProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="state-error" style={styles.block}>
      <View style={[styles.icon, styles.errorIcon]}>
        <Text style={styles.errorIconText}>!</Text>
      </View>
      <Text testID="state-error-message" style={styles.message}>
        {message}
      </Text>
      <Pressable
        testID="state-error-retry"
        accessibilityRole="button"
        accessibilityLabel="Retry"
        onPress={onRetry}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Retry</Text>
      </Pressable>
    </View>
  );
}

interface PartialProps {
  children: React.ReactNode;
  /** Names of the parts that failed to load. */
  failedParts: string[];
  /** Repeats only the failed calls. */
  onRetry: () => void;
}

/** Shows the parts that loaded and a banner for the parts that failed. */
export function PartialState({ children, failedParts, onRetry }: PartialProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="state-partial">
      {failedParts.length > 0 ? (
        <View testID="state-partial-banner" style={styles.banner}>
          <Text style={styles.bannerText}>
            {`Could not load: ${failedParts.join(', ')}`}
          </Text>
          <Pressable
            testID="state-partial-retry"
            accessibilityRole="button"
            accessibilityLabel="Retry"
            onPress={onRetry}
            style={styles.button}
          >
            <Text style={styles.buttonText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}
      {children}
    </View>
  );
}
