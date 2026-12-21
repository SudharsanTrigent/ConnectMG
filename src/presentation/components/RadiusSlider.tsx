import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { RADIUS_MAX, RADIUS_MIN } from '../../config/settings';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  wrap: { marginVertical: 8 },
  label: { fontSize: 15, fontWeight: '600' as const, color: t.textPrimary },
  row: { flexDirection: 'row' as const, alignItems: 'center' as const },
  step: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  stepText: { fontSize: 22, color: t.iconPrimary },
  track: {
    flex: 1,
    height: 44,
    marginHorizontal: 8,
    justifyContent: 'center' as const,
  },
  rail: { height: 6, borderRadius: 3, backgroundColor: t.bgBorder },
  fill: { height: 6, borderRadius: 3, backgroundColor: t.brandPrimaryHi },
  input: {
    width: 80,
    minHeight: 44,
    textAlign: 'center' as const,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
    color: t.textDark,
    backgroundColor: t.bgSurface,
  },
  error: { fontSize: 14, color: t.textDanger, marginTop: 4 },
});

interface Props {
  text: string;
  error: string | null;
  onChangeText: (text: string) => void;
}

const SPAN = RADIUS_MAX - RADIUS_MIN;

/**
 * The radius control, 10 to 1000: a bar you tap, minus and plus buttons, and a
 * number box. A value outside the range is refused with a message (AC4.3.2).
 */
export function RadiusSlider({ text, error, onChangeText }: Props) {
  const styles = useThemedStyles(makeStyles);
  const [width, setWidth] = useState(0);
  const numeric = Number(text);
  const valid = /^\d+$/.test(text.trim()) && error === null;
  const fraction = valid
    ? Math.min(Math.max((numeric - RADIUS_MIN) / SPAN, 0), 1)
    : 0;
  const change = (delta: number) => {
    const base = valid ? numeric : RADIUS_MIN;
    const next = Math.min(Math.max(base + delta, RADIUS_MIN), RADIUS_MAX);
    onChangeText(String(next));
  };
  return (
    <View testID="radius-slider" style={styles.wrap}>
      <Text style={styles.label}>Radius (miles)</Text>
      <View style={styles.row}>
        <Pressable
          testID="radius-minus"
          accessibilityRole="button"
          accessibilityLabel="Decrease the radius"
          onPress={() => change(-10)}
          style={styles.step}
        >
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <Pressable
          testID="radius-track"
          accessibilityRole="adjustable"
          accessibilityLabel="Radius"
          accessibilityValue={{
            min: RADIUS_MIN,
            max: RADIUS_MAX,
            now: valid ? numeric : undefined,
          }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={event =>
            change(event.nativeEvent.actionName === 'increment' ? 10 : -10)
          }
          onPress={event => {
            const { locationX } = event.nativeEvent;
            if (typeof locationX === 'number' && width) {
              onChangeText(
                String(Math.round(RADIUS_MIN + (locationX / width) * SPAN)),
              );
            }
          }}
          onLayout={event => setWidth(event.nativeEvent.layout.width)}
          style={styles.track}
        >
          <View style={styles.rail}>
            <View style={[styles.fill, { width: `${fraction * 100}%` }]} />
          </View>
        </Pressable>
        <Pressable
          testID="radius-plus"
          accessibilityRole="button"
          accessibilityLabel="Increase the radius"
          onPress={() => change(10)}
          style={styles.step}
        >
          <Text style={styles.stepText}>+</Text>
        </Pressable>
        <TextInput
          testID="radius-input"
          accessibilityLabel="Radius in miles"
          keyboardType="number-pad"
          value={text}
          onChangeText={onChangeText}
          style={styles.input}
        />
      </View>
      {error ? (
        <Text testID="radius-error" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
