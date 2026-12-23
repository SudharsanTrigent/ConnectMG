import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { FIELDS, FIELD_LABELS } from '../../../domain/prospects/types';
import type { Field } from '../../../domain/prospects/types';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  scrim: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 24,
    backgroundColor: t.overlayScrim,
  },
  sheet: {
    width: '100%' as const,
    maxWidth: 480,
    maxHeight: '85%' as const,
    padding: 24,
    borderRadius: 20,
    backgroundColor: t.bgSurface,
  },
  title: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: t.textDark,
    marginBottom: 12,
  },
  option: {
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: t.bgBorderStrong,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 12,
  },
  boxOn: { backgroundColor: t.brandPrimaryHi, borderColor: t.brandPrimaryHi },
  tick: { fontSize: 14, color: t.textOnPrimary, fontWeight: '700' as const },
  label: { fontSize: 16, color: t.textPrimary },
  locked: { fontSize: 13, color: t.textLight, marginLeft: 8 },
  done: {
    minHeight: 48,
    marginTop: 16,
    borderRadius: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  doneText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
});

/** One check box per field; Agency is on and cannot be cleared (W6). */
export function ColumnsSheet({
  shown,
  onChange,
  onClose,
}: {
  shown: Field[];
  onChange: (shown: Field[]) => void;
  onClose: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const toggle = (field: Field) => {
    if (field === 'agency') {
      return;
    }
    onChange(
      FIELDS.filter(f =>
        f === field ? !shown.includes(f) : shown.includes(f),
      ),
    );
  };
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View testID="columns-sheet" style={styles.scrim}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.title}>
            Columns
          </Text>
          <ScrollView>
            {FIELDS.map(field => {
              const on = shown.includes(field);
              const locked = field === 'agency';
              return (
                <Pressable
                  key={field}
                  testID={`column-${field}`}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${FIELD_LABELS[field]}${
                    locked ? ', always shown' : ''
                  }`}
                  accessibilityState={{ checked: on, disabled: locked }}
                  disabled={locked}
                  onPress={() => toggle(field)}
                  style={styles.option}
                >
                  <View style={[styles.box, on && styles.boxOn]}>
                    {on ? <Text style={styles.tick}>✓</Text> : null}
                  </View>
                  <Text style={styles.label}>{FIELD_LABELS[field]}</Text>
                  {locked ? (
                    <Text style={styles.locked}>Always shown</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable
            testID="columns-close"
            accessibilityRole="button"
            accessibilityLabel="Done"
            onPress={onClose}
            style={styles.done}
          >
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
