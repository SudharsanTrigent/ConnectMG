import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  label: { fontSize: 14, color: t.textLight, marginTop: 12, marginBottom: 4 },
  field: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: t.bgSurface,
  },
  value: { flex: 1, fontSize: 16, color: t.textDark },
  list: {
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
  optionText: { fontSize: 16, color: t.textPrimary },
  selected: { backgroundColor: t.tintBlue },
});

export interface Choice {
  id: string;
  label: string;
}

interface Props {
  testID: string;
  title: string;
  choices: readonly Choice[];
  value: string;
  onChange: (id: string) => void;
}

/** A labelled picker: the chosen value, and the list opens in place on a tap. */
export function ChoiceField({
  testID,
  title,
  choices,
  value,
  onChange,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const [open, setOpen] = useState(false);
  const chosen = choices.find(choice => choice.id === value);
  return (
    <View>
      <Text style={styles.label}>{title}</Text>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${chosen?.label ?? ''}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(held => !held)}
        style={styles.field}
      >
        <Text style={styles.value}>{chosen?.label ?? ''}</Text>
        <ChevronDown size={18} color={tokens.iconSecondary} />
      </Pressable>
      {open ? (
        <View testID={`${testID}-list`} style={styles.list}>
          {choices.map(choice => (
            <Pressable
              key={choice.id}
              testID={`${testID}-${choice.id}`}
              accessibilityRole="button"
              accessibilityLabel={choice.label}
              onPress={() => {
                onChange(choice.id);
                setOpen(false);
              }}
              style={[
                styles.option,
                choice.id === value ? styles.selected : null,
              ]}
            >
              <Text style={styles.optionText}>{choice.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
