import React from 'react';
import { Linking, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Mail, Pencil } from 'lucide-react-native';
import type { ShownContact } from '../../../domain/summaryView';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { PillButton } from '../PillButton';
import { RoundButton } from './RoundButton';
import { SummaryCard, SummaryDivider } from './SummaryCard';

export const MSG_CONTACT_LIMIT = 'The limit of 5 contacts is reached.';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  text: { flex: 1, marginRight: 8 },
  label: { fontSize: 15, fontWeight: '500' as const, color: t.textDark },
  email: { marginTop: 2, fontSize: 15, color: t.textSecondary },
  gap: { width: 8 },
  none: { fontSize: 16, color: t.textLight },
  add: { marginTop: 12, alignSelf: 'flex-start' as const },
  limit: { marginTop: 12, fontSize: 14, color: t.textWarning },
});

interface Props {
  contacts: ShownContact[];
  /** The slot an add opens, or null when all 5 are used. */
  addSlot: number | null;
  onEdit: (slot: number) => void;
  onAdd: (slot: number) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * The contact rows, each edited by its server slot (S8): "NAME, TITLE" over the
 * email, the round email and pencil buttons on the right, a divider between
 * rows. The add control sits at the end of the list while a slot is free; at 5
 * slots the limit message takes its place.
 */
export function ContactsCard({
  contacts,
  addSlot,
  onEdit,
  onAdd,
  style,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const mail = (email: string) => {
    Linking.openURL(`mailto:${email}`).catch(() => undefined);
  };
  return (
    <SummaryCard
      testID="contacts-card"
      title="Contacts"
      icon={Mail}
      style={style}
    >
      {contacts.length === 0 ? (
        <Text testID="contacts-none" style={styles.none}>
          No contacts
        </Text>
      ) : null}
      {contacts.map((contact, index) => (
        <View key={contact.slot}>
          {index > 0 ? <SummaryDivider /> : null}
          <View testID={`contact-row-${contact.slot}`} style={styles.row}>
            <View style={styles.text}>
              <Text style={styles.label}>{contact.label.toUpperCase()}</Text>
              <Text style={styles.email}>{contact.email}</Text>
            </View>
            {contact.email ? (
              <>
                <RoundButton
                  testID={`contact-email-${contact.slot}`}
                  label={`Email ${contact.label}`}
                  icon={Mail}
                  onPress={() => mail(contact.email)}
                />
                <View style={styles.gap} />
              </>
            ) : null}
            <RoundButton
              testID={`contact-edit-${contact.slot}`}
              label={`Edit ${contact.label}`}
              icon={Pencil}
              onPress={() => onEdit(contact.slot)}
            />
          </View>
        </View>
      ))}
      {addSlot !== null ? (
        <View style={styles.add}>
          <PillButton
            testID="contact-add"
            label="Add contact"
            variant="secondary"
            onPress={() => onAdd(addSlot)}
          />
        </View>
      ) : (
        <Text testID="contact-limit" style={styles.limit}>
          {MSG_CONTACT_LIMIT}
        </Text>
      )}
    </SummaryCard>
  );
}
