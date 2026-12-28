import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { INTERACTION_TYPES, NOTE_REASONS } from '../../../domain/agents';
import type { InteractionId } from '../../../domain/agents';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { Card } from '../Card';
import { PillButton } from '../PillButton';
import { CheckRow } from './CheckRow';
import { ChoiceField } from './ChoiceField';

export const MSG_NOTE_EMPTY = 'Please enter a note';

const makeStyles = (t: ThemeTokens) => ({
  input: {
    minHeight: 120,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.bgBorderStrong,
    fontSize: 16,
    color: t.textDark,
    textAlignVertical: 'top' as const,
    backgroundColor: t.bgSurface,
  },
  error: { marginTop: 6, fontSize: 14, color: t.textDanger },
  failure: { marginTop: 8, fontSize: 14, color: t.textDanger },
  elevate: { marginTop: 8 },
  save: { marginTop: 16, alignSelf: 'flex-end' as const },
});

const REASON_CHOICES = NOTE_REASONS.map(reason => ({
  id: reason.code,
  label: reason.text,
}));
const INTERACTION_CHOICES = INTERACTION_TYPES.map(type => ({
  id: type.id,
  label: type.label,
}));

interface Props {
  text: string;
  onText: (text: string) => void;
  elevate: boolean;
  onElevate: (on: boolean) => void;
  reason: string;
  onReason: (code: string) => void;
  interaction: InteractionId;
  onInteraction: (id: InteractionId) => void;
  /** "Please enter a note" after a Save with empty text. */
  error: string | null;
  /** The failure of the last call, with Save then acting as Retry. */
  failure: string | null;
  busy: boolean;
  onSave: () => void;
}

/** The note text, Elevate, Reason, Interaction Type and Save (S5). */
export function AddNotesForm({
  text,
  onText,
  elevate,
  onElevate,
  reason,
  onReason,
  interaction,
  onInteraction,
  error,
  failure,
  busy,
  onSave,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card testID="add-notes" title="Add Notes">
      <TextInput
        testID="note-text"
        accessibilityLabel="Note"
        placeholder="Enter your notes here..."
        multiline
        value={text}
        onChangeText={onText}
        style={styles.input}
      />
      {error ? (
        <Text testID="note-error" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <View style={styles.elevate}>
        <CheckRow
          testID="note-elevate"
          label="Elevate"
          kind="box"
          checked={elevate}
          onPress={() => onElevate(!elevate)}
        />
      </View>
      <ChoiceField
        testID="note-reason"
        title="Reason"
        choices={REASON_CHOICES}
        value={reason}
        onChange={onReason}
      />
      <ChoiceField
        testID="note-interaction"
        title="Interaction Type"
        choices={INTERACTION_CHOICES}
        value={interaction}
        onChange={id => onInteraction(id as InteractionId)}
      />
      {failure ? (
        <Text testID="note-failure" style={styles.failure}>
          {failure}
        </Text>
      ) : null}
      <View style={styles.save}>
        <PillButton
          testID="note-save"
          label={failure ? 'Retry' : 'Save'}
          accessibilityLabel={failure ? 'Retry saving the note' : 'Save note'}
          busy={busy}
          onPress={onSave}
        />
      </View>
    </Card>
  );
}
