import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SERVER_CODES, failureMessage } from '../../core/result';
import type { Failure, ServerCode } from '../../core/result';
import type { ThemeTokens } from '../../domain/theme';
import { useSession } from '../providers/SessionProvider';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, padding: 24, backgroundColor: t.bgPage },
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: t.textDark,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    minHeight: 64,
    paddingHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  rowCurrent: { borderColor: t.brandPrimary, backgroundColor: t.tintBlue },
  rowName: { fontSize: 18, fontWeight: '600' as const, color: t.textPrimary },
  rowMark: { fontSize: 14, color: t.textLink },
  message: { fontSize: 15, color: t.textDanger, marginTop: 8 },
  button: {
    minHeight: 48,
    marginTop: 12,
    borderRadius: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
});

const LABELS: Record<ServerCode, string> = {
  TX: 'Texas (TX)',
  FL: 'Florida (FL)',
};

export function SwitchDistrictScreen({ onClose }: { onClose: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const { state, session } = useSession();
  const [busy, setBusy] = useState<ServerCode | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);

  const choose = async (code: ServerCode) => {
    if (busy) {
      return;
    }
    if (code === state.serverCode) {
      onClose();
      return;
    }
    setFailure(null);
    setBusy(code);
    const result = await session.switchServer(code);
    setBusy(null);
    if (result.ok) {
      onClose();
    } else {
      setFailure(result.failure);
    }
  };

  const retry = async () => {
    setFailure(null);
    setBusy(state.serverCode);
    await session.restore();
    setBusy(null);
    const after = session.getState();
    if (after.retryMessage) {
      setFailure({ kind: 'server', status: 0, message: after.retryMessage });
    } else {
      onClose();
    }
  };

  const canRetry =
    failure !== null &&
    (failure.kind === 'network' || failure.kind === 'server');

  return (
    <View testID="switch-district" style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        Switch District
      </Text>
      {SERVER_CODES.map(code => {
        const current = code === state.serverCode;
        return (
          <Pressable
            key={code}
            testID={`district-${code}`}
            accessibilityRole="button"
            accessibilityLabel={`${LABELS[code]}${current ? ', current' : ''}`}
            accessibilityState={{ selected: current, busy: busy === code }}
            onPress={() => choose(code)}
            style={[styles.row, current && styles.rowCurrent]}
          >
            <Text style={styles.rowName}>{LABELS[code]}</Text>
            {busy === code ? (
              <ActivityIndicator
                testID={`district-spinner-${code}`}
                color={tokens.brandPrimary}
              />
            ) : (
              <Text style={styles.rowMark}>{current ? 'Current' : ''}</Text>
            )}
          </Pressable>
        );
      })}
      {failure ? (
        <Text testID="district-message" style={styles.message}>
          {failureMessage(failure)}
        </Text>
      ) : null}
      {canRetry ? (
        <Pressable
          testID="district-retry"
          accessibilityRole="button"
          accessibilityLabel="Retry"
          onPress={retry}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Retry</Text>
        </Pressable>
      ) : null}
      <Pressable
        testID="district-close"
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Close</Text>
      </Pressable>
    </View>
  );
}
