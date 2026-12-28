import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import {
  buildContactChange,
  buildContactDelete,
} from '../../../domain/agentChange';
import type { AgentRecord } from '../../../domain/agents';
import { isFreeContact } from '../../../domain/summaryView';
import type { ThemeTokens } from '../../../domain/theme';
import type { AgentEdit } from '../../hooks/useAgentEdit';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { DialogFrame } from './DialogFrame';
import { PillButton } from '../PillButton';

export const MSG_DELETE_CONTACT = 'Delete this contact?';

const makeStyles = (t: ThemeTokens) => ({
  label: { fontSize: 14, color: t.textLight, marginTop: 10, marginBottom: 4 },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
    fontSize: 16,
    color: t.textDark,
    backgroundColor: t.bgSurface,
  },
  confirm: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: t.tintRed,
  },
  confirmText: { fontSize: 16, color: t.textDanger, marginBottom: 10 },
  confirmRow: { flexDirection: 'row' as const },
  gap: { width: 10 },
});

interface Props {
  record: AgentRecord;
  /** The server slot, 1 to 5. Edit and delete use it, never the row's place. */
  slot: number;
  edit: AgentEdit;
  onClose: () => void;
}

/** Name, Title and Email of one contact slot, with Delete and Update (S8). */
export function EditContactDialog({ record, slot, edit, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  const held = record.contacts.find(contact => contact.slot === slot);
  const [name, setName] = useState(held?.name ?? '');
  const [title, setTitle] = useState(held?.title ?? '');
  const [email, setEmail] = useState(held?.email ?? '');
  const [confirming, setConfirming] = useState(false);
  const { clearFailure } = edit;
  useEffect(() => {
    clearFailure();
  }, [clearFailure]);
  const canDelete = held !== undefined && !isFreeContact(held);

  const close = () => {
    clearFailure();
    onClose();
  };
  const finish = (outcome: string) => {
    if (outcome === 'done' || outcome === 'refused') {
      onClose();
    }
  };
  const update = async () =>
    finish(
      await edit.submit(
        buildContactChange(record, slot, { name, title, email }),
      ),
    );
  const remove = async () => {
    setConfirming(false);
    finish(await edit.submit(buildContactDelete(slot)));
  };

  return (
    <DialogFrame
      testID="contact-dialog"
      title={canDelete ? 'Edit contact' : 'Add contact'}
      onClose={close}
      failure={edit.failure}
      busy={edit.busy}
      onUpdate={update}
      extra={
        canDelete ? (
          <PillButton
            testID="contact-delete"
            label="Delete"
            variant="secondary"
            disabled={edit.busy}
            onPress={() => setConfirming(true)}
          />
        ) : null
      }
    >
      <Text style={styles.label}>Name</Text>
      <TextInput
        testID="contact-name"
        accessibilityLabel="Name"
        value={name}
        onChangeText={setName}
        style={styles.input}
      />
      <Text style={styles.label}>Title</Text>
      <TextInput
        testID="contact-title"
        accessibilityLabel="Title"
        value={title}
        onChangeText={setTitle}
        style={styles.input}
      />
      <Text style={styles.label}>Email</Text>
      <TextInput
        testID="contact-email"
        accessibilityLabel="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />
      {confirming ? (
        <View testID="contact-delete-confirm" style={styles.confirm}>
          <Text style={styles.confirmText}>{MSG_DELETE_CONTACT}</Text>
          <View style={styles.confirmRow}>
            <PillButton
              testID="contact-delete-no"
              label="Keep"
              variant="secondary"
              onPress={() => setConfirming(false)}
            />
            <View style={styles.gap} />
            <PillButton
              testID="contact-delete-yes"
              label="Delete"
              busy={edit.busy}
              onPress={remove}
            />
          </View>
        </View>
      ) : null}
    </DialogFrame>
  );
}
