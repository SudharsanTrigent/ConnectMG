import React from 'react';
import { Pressable, Text } from 'react-native';
import { Circle, CircleDot, Square, SquareCheck } from 'lucide-react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 10,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  on: { backgroundColor: t.tintBlue },
  label: { flex: 1, marginLeft: 10, fontSize: 16, color: t.textPrimary },
});

interface Props {
  testID: string;
  label: string;
  checked: boolean;
  /** `radio` draws a round choice, `box` a tick box. */
  kind: 'radio' | 'box';
  onPress: () => void;
}

/** One tick box or radio row, highlighted when chosen. */
export function CheckRow({ testID, label, checked, kind, onPress }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  let Icon = kind === 'radio' ? Circle : Square;
  if (checked) {
    Icon = kind === 'radio' ? CircleDot : SquareCheck;
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole={kind === 'radio' ? 'radio' : 'checkbox'}
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={[styles.row, checked ? styles.on : null]}
    >
      <Icon
        size={20}
        color={checked ? tokens.brandPrimary : tokens.iconSecondary}
      />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}
