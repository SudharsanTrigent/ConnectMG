import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { THEME_MODES } from '../../core/types';
import type { ThemeMode } from '../../core/types';
import type { ThemeTokens } from '../../domain/theme';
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

const LABELS: Record<ThemeMode, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'Follow system',
};

export function ThemeChangeScreen({ onClose }: { onClose: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { mode, saveFailed, setMode } = useTheme();
  return (
    <View testID="theme-change" style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        Theme Change
      </Text>
      {THEME_MODES.map(choice => {
        const current = choice === mode;
        return (
          <Pressable
            key={choice}
            testID={`theme-${choice}`}
            accessibilityRole="button"
            accessibilityLabel={`${LABELS[choice]}${
              current ? ', current' : ''
            }`}
            accessibilityState={{ selected: current }}
            onPress={() => {
              setMode(choice);
            }}
            style={[styles.row, current && styles.rowCurrent]}
          >
            <Text style={styles.rowName}>{LABELS[choice]}</Text>
            <Text style={styles.rowMark}>{current ? 'Current' : ''}</Text>
          </Pressable>
        );
      })}
      {saveFailed ? (
        <Text testID="theme-save-failed" style={styles.message}>
          Could not save your choice
        </Text>
      ) : null}
      <Pressable
        testID="theme-close"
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
