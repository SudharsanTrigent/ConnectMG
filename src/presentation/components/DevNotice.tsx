import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  box: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    padding: 12,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: t.tintAmber,
  },
  text: { flex: 1, fontSize: 14, color: t.textWarning },
  close: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  closeText: { fontSize: 16, color: t.textWarning },
});

interface Props {
  message: string;
  onDismiss: () => void;
}

/** The notice shown in development builds when a change was not sent to the server. */
export function DevNotice({ message, onDismiss }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="dev-notice" style={styles.box}>
      <Text style={styles.text}>{message}</Text>
      <Pressable
        testID="dev-notice-close"
        accessibilityRole="button"
        accessibilityLabel="Dismiss the notice"
        onPress={onDismiss}
        style={styles.close}
      >
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
    </View>
  );
}
