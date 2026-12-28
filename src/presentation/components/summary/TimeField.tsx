import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  wrap: { flex: 1 },
  field: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: t.bgSurface,
  },
  off: { opacity: 0.45 },
  text: { marginLeft: 8, fontSize: 15, color: t.textPrimary },
  list: {
    maxHeight: 180,
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: 'center' as const,
  },
  optionText: { fontSize: 15, color: t.textPrimary },
  selected: { backgroundColor: t.tintBlue },
});

/** Every half hour of the day as "h:mm AM", the choices of a time field. */
export const TIME_CHOICES: string[] = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2);
  const minute = index % 2 === 0 ? '00' : '30';
  const shown = hour % 12 === 0 ? 12 : hour % 12;
  return `${shown}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
});

interface Props {
  testID: string;
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

/** A time picked from a short list, with no extra library. */
export function TimeField({ testID, label, value, disabled, onChange }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const [open, setOpen] = useState(false);
  // A time that is not on the half hour grid is still offered, so it is not lost.
  const choices =
    value && !TIME_CHOICES.includes(value)
      ? [value, ...TIME_CHOICES]
      : TIME_CHOICES;
  return (
    <View style={styles.wrap}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'not set'}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setOpen(held => !held)}
        style={[styles.field, disabled ? styles.off : null]}
      >
        <Clock size={16} color={tokens.iconSecondary} />
        <Text style={styles.text}>{value || label}</Text>
      </Pressable>
      {open && !disabled ? (
        <ScrollView
          testID={`${testID}-list`}
          style={styles.list}
          nestedScrollEnabled
        >
          {choices.map(choice => (
            <Pressable
              key={choice}
              testID={`${testID}-${choice}`}
              accessibilityRole="button"
              accessibilityLabel={choice}
              onPress={() => {
                onChange(choice);
                setOpen(false);
              }}
              style={[styles.option, choice === value ? styles.selected : null]}
            >
              <Text style={styles.optionText}>{choice}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}
