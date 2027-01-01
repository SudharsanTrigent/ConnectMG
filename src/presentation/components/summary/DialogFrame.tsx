import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { PillButton } from '../PillButton';

const makeStyles = (t: ThemeTokens) => ({
  backdrop: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 24,
    backgroundColor: t.overlayScrim,
  },
  panel: {
    width: '100%' as const,
    maxWidth: 520,
    maxHeight: '90%' as const,
    padding: 20,
    borderRadius: 16,
    backgroundColor: t.bgSurface,
  },
  title: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: t.textDark,
    marginBottom: 12,
  },
  failure: { fontSize: 14, color: t.textDanger, marginTop: 8 },
  footer: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
    alignItems: 'center' as const,
    marginTop: 16,
  },
  gap: { width: 10 },
  spacer: { flex: 1 },
});

interface Props {
  /** The prefix of the dialog's test IDs, for example `edit-dialog`. */
  testID: string;
  title: string;
  onClose: () => void;
  /** The failure of the last call; the Update button then reads Retry. */
  failure: string | null;
  busy: boolean;
  onUpdate: () => void;
  updateLabel?: string;
  /** An extra button at the left of the footer, for example Delete. */
  extra?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * A centred dialog over a dimmed Summary. A tap outside, the Cancel button or
 * the system back key closes it and drops every change (Q7). Update shows a
 * spinner while its call is in flight and ignores taps.
 */
export function DialogFrame({
  testID,
  title,
  onClose,
  failure,
  busy,
  onUpdate,
  updateLabel = 'Update',
  extra,
  children,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Modal
      transparent
      animationType="fade"
      visible
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <Pressable
        testID={`${testID}-backdrop`}
        accessibilityLabel="Close the dialog"
        onPress={onClose}
        style={styles.backdrop}
      >
        {/* A press inside the panel must not reach the backdrop. */}
        <Pressable
          testID={testID}
          accessibilityViewIsModal
          onPress={() => undefined}
          style={styles.panel}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {failure ? (
            <Text testID={`${testID}-failure`} style={styles.failure}>
              {failure}
            </Text>
          ) : null}
          <View style={styles.footer}>
            {extra}
            <View style={styles.spacer} />
            <PillButton
              testID={`${testID}-cancel`}
              label="Cancel"
              variant="secondary"
              onPress={onClose}
            />
            <View style={styles.gap} />
            <PillButton
              testID={`${testID}-update`}
              label={failure ? 'Retry' : updateLabel}
              accessibilityLabel={failure ? 'Retry' : updateLabel}
              busy={busy}
              onPress={onUpdate}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
