import React from 'react';
import { Pressable } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  disabled: { opacity: 0.45 },
});

interface Props {
  testID: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  disabled?: boolean;
}

/** A 44 point round icon button, used for pencils, refresh and email. */
export function RoundButton({
  testID,
  label,
  icon: Icon,
  onPress,
  disabled = false,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.round, disabled ? styles.disabled : null]}
    >
      <Icon size={20} color={tokens.iconPrimary} />
    </Pressable>
  );
}
