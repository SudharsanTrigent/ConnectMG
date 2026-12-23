import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import {
  emailLink,
  mapsLink,
  phoneLink,
} from '../../../domain/prospects/linkBuilder';
import { FIELDS, FIELD_LABELS } from '../../../domain/prospects/types';
import type { Prospect } from '../../../domain/prospects/types';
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
    maxWidth: 560,
    maxHeight: '90%' as const,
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
  field: { marginBottom: 10 },
  fieldLabel: { fontSize: 13, color: t.textLight },
  fieldValue: { fontSize: 16, color: t.textPrimary },
  message: { fontSize: 15, color: t.textDanger, marginTop: 8 },
  actions: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    marginTop: 16,
  },
  action: {
    minHeight: 48,
    paddingHorizontal: 18,
    marginRight: 8,
    marginBottom: 8,
    borderRadius: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  actionOff: { opacity: 0.4 },
  actionText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
  close: { backgroundColor: t.tintBlue },
  closeText: { color: t.textLink },
});

const MAPS_FAILED = "Couldn't open maps on this tablet.";
const PHONE_FAILED = "Couldn't open the phone app on this tablet.";
const EMAIL_FAILED = "Couldn't open the email app on this tablet.";

/** All 12 fields of one prospect, with maps, phone and email buttons (W7). */
export function ProspectDetailSheet({
  prospect,
  onClose,
}: {
  prospect: Prospect;
  onClose: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [message, setMessage] = useState<string | null>(null);
  const maps = mapsLink(prospect);
  const phone = phoneLink(prospect);
  const email = emailLink(prospect);

  const open = async (link: string | null, failure: string) => {
    if (link === null) {
      return;
    }
    setMessage(null);
    try {
      await Linking.openURL(link);
    } catch {
      setMessage(failure);
    }
  };

  const button = (
    id: string,
    label: string,
    link: string | null,
    failure: string,
  ) => (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: link === null }}
      disabled={link === null}
      onPress={() => open(link, failure)}
      style={[styles.action, link === null && styles.actionOff]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View testID="detail-sheet" style={styles.scrim}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.title}>
            Prospect details
          </Text>
          <ScrollView>
            {FIELDS.map(field => (
              <View key={field} style={styles.field}>
                <Text style={styles.fieldLabel}>{FIELD_LABELS[field]}</Text>
                <Text
                  testID={`detail-field-${field}`}
                  style={styles.fieldValue}
                >
                  {prospect[field].trim() === '' ? '—' : prospect[field]}
                </Text>
              </View>
            ))}
          </ScrollView>
          {message ? (
            <Text testID="detail-message" style={styles.message}>
              {message}
            </Text>
          ) : null}
          <View style={styles.actions}>
            {button('detail-maps', 'Open in Google Maps', maps, MAPS_FAILED)}
            {button('detail-phone', 'Call', phone, PHONE_FAILED)}
            {button('detail-email', 'Email', email, EMAIL_FAILED)}
            <Pressable
              testID="detail-close"
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={[styles.action, styles.close]}
            >
              <Text style={[styles.actionText, styles.closeText]}>Close</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
