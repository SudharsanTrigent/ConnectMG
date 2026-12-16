import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { failureMessage } from '../../core/result';
import type { ThemeTokens } from '../../domain/theme';
import { useSession } from '../providers/SessionProvider';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  scrim: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 24,
    backgroundColor: t.overlayScrim,
  },
  dialog: {
    width: '100%' as const,
    maxWidth: 480,
    padding: 24,
    borderRadius: 20,
    backgroundColor: t.bgSurface,
  },
  title: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: t.textDark,
    marginBottom: 8,
  },
  text: { fontSize: 16, color: t.textPrimary, marginBottom: 16 },
  message: { fontSize: 15, color: t.textDanger, marginBottom: 12 },
  buttons: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
  },
  button: {
    minHeight: 48,
    minWidth: 112,
    marginLeft: 12,
    borderRadius: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  cancel: { backgroundColor: t.tintBlue },
  buttonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
  cancelText: { color: t.textLink },
});

export function LogoutConfirm({ onClose }: { onClose: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const { session } = useSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const confirm = async () => {
    setMessage(null);
    setBusy(true);
    const result = await session.signOut();
    setBusy(false);
    if (!result.ok) {
      setMessage(failureMessage(result.failure));
    }
  };

  return (
    <View testID="logout-confirm" style={styles.scrim}>
      <View style={styles.dialog} accessibilityViewIsModal>
        <Text accessibilityRole="header" style={styles.title}>
          Logout
        </Text>
        <Text style={styles.text}>
          You will be signed out of this tablet. Your prospect files, the theme
          and the server choice stay on the tablet.
        </Text>
        {message ? (
          <Text testID="logout-message" style={styles.message}>
            {message}
          </Text>
        ) : null}
        <View style={styles.buttons}>
          {message ? (
            <Pressable
              testID="logout-retry"
              accessibilityRole="button"
              accessibilityLabel="Retry"
              disabled={busy}
              onPress={confirm}
              style={styles.button}
            >
              <Text style={styles.buttonText}>Retry</Text>
            </Pressable>
          ) : null}
          <Pressable
            testID="logout-cancel"
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            disabled={busy}
            onPress={onClose}
            style={[styles.button, styles.cancel]}
          >
            <Text style={[styles.buttonText, styles.cancelText]}>Cancel</Text>
          </Pressable>
          <Pressable
            testID="logout-confirm-button"
            accessibilityRole="button"
            accessibilityLabel="Logout"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={confirm}
            style={styles.button}
          >
            {busy ? (
              <ActivityIndicator
                testID="logout-spinner"
                color={tokens.textOnPrimary}
              />
            ) : (
              <Text style={styles.buttonText}>Logout</Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}
