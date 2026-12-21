import React from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  button: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primary: { backgroundColor: t.brandPrimaryHi },
  secondary: {
    backgroundColor: t.bgSurface,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
  },
  disabled: { opacity: 0.45 },
  label: { fontSize: 16, fontWeight: '600' as const },
  labelPrimary: { color: t.textOnPrimary },
  labelSecondary: { color: t.textLink },
});

interface Props {
  testID: string;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  busy?: boolean;
  variant?: 'primary' | 'secondary';
  accessibilityLabel?: string;
}

/** A rounded text button at least 44 points high. */
export function PillButton({
  testID,
  label,
  onPress,
  disabled = false,
  busy = false,
  variant = 'primary',
  accessibilityLabel,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const off = disabled || busy;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'primary' ? styles.primary : styles.secondary,
        off ? styles.disabled : null,
      ]}
    >
      {busy ? (
        <ActivityIndicator
          color={
            variant === 'primary' ? tokens.textOnPrimary : tokens.iconPrimary
          }
        />
      ) : (
        <Text
          style={[
            styles.label,
            variant === 'primary' ? styles.labelPrimary : styles.labelSecondary,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
