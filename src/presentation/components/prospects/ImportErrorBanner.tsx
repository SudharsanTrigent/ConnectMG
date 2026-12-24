import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  banner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    margin: 16,
    marginBottom: 0,
    padding: 12,
    borderRadius: 12,
    backgroundColor: t.tintRed,
  },
  text: { flex: 1, fontSize: 15, color: t.textDanger, marginRight: 12 },
  dismiss: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  dismissText: { fontSize: 18, color: t.textDanger },
});

/** The import failure, or the unreadable stored file message, above the table. */
export function ImportErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View
      testID="import-error-banner"
      accessibilityRole="alert"
      style={styles.banner}
    >
      <Text testID="import-error-message" style={styles.text}>
        {message}
      </Text>
      <Pressable
        testID="import-error-dismiss"
        accessibilityRole="button"
        accessibilityLabel="Dismiss message"
        onPress={onDismiss}
        style={styles.dismiss}
      >
        <Text style={styles.dismissText}>✕</Text>
      </Pressable>
    </View>
  );
}
