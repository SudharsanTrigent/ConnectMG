import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { buildNoteChange } from '../../../domain/agentChange';
import { DEFAULT_NOTE_REASON } from '../../../domain/agents';
import type { InteractionId } from '../../../domain/agents';
import { isDuplicateNote, sortedNotes } from '../../../domain/summaryView';
import type { ThemeTokens } from '../../../domain/theme';
import { AppHeader } from '../../components/AppHeader';
import { BlockBody } from '../../components/BlockBody';
import {
  AddNotesForm,
  MSG_NOTE_EMPTY,
} from '../../components/summary/AddNotesForm';
import { DevBuildNotice } from '../../components/summary/DevBuildNotice';
import {
  NOTES_PAGE,
  PreviousNotesList,
} from '../../components/summary/PreviousNotesList';
import { useAgentEdit } from '../../hooks/useAgentEdit';
import { useAgentSummary } from '../../hooks/useAgentSummary';
import { useElevatedNotes } from '../../hooks/useElevatedNotes';
import { useServices } from '../../providers/ServicesProvider';
import { useSession } from '../../providers/SessionProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.bgPage },
  content: { padding: 8 },
  notice: { marginHorizontal: 8, marginTop: 8 },
});

interface Props {
  agentNumber: string;
  onBack: () => void;
  onOpenSwitchDistrict: () => void;
  onOpenLogout: () => void;
}

/**
 * The Notes screen (S5): Previous Notes newest first, 50 at a time, and the form
 * to add one. A save goes through `useAgentEdit` only, so a development or test
 * build keeps the text, shows the notice and sends nothing.
 */
export function NotesScreen({
  agentNumber,
  onBack,
  onOpenSwitchDistrict,
  onOpenLogout,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { session } = useSession();
  const { agents } = useServices();
  const summary = useAgentSummary(agentNumber);
  const edit = useAgentEdit(agentNumber, summary.reread);
  const elevated = useElevatedNotes();
  const [text, setText] = useState('');
  const [elevate, setElevate] = useState(false);
  const [reason, setReason] = useState(DEFAULT_NOTE_REASON);
  const [interaction, setInteraction] = useState<InteractionId>('phone');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [shown, setShown] = useState(NOTES_PAGE);
  // True after a save failed: the next Save first checks that the note did not arrive.
  const failedBefore = useRef(false);
  const saving = useRef(false);

  const notes = useMemo(
    () => sortedNotes(summary.record.value?.notes ?? []),
    [summary.record.value],
  );

  const finished = async () => {
    failedBefore.current = false;
    if (elevate) {
      await elevated.add(agentNumber, text);
    }
    setText('');
    setElevate(false);
    setError(null);
  };

  const save = async () => {
    if (saving.current) {
      return;
    }
    const author = session.currentUser()?.username ?? '';
    const change = buildNoteChange(author, interaction, reason, text);
    if (change === null || change.note === undefined) {
      setError(MSG_NOTE_EMPTY);
      return;
    }
    setError(null);
    saving.current = true;
    try {
      if (failedBefore.current) {
        // The first call may have reached the server before it timed out.
        setChecking(true);
        const fresh = await agents.record(agentNumber, true);
        setChecking(false);
        if (
          fresh.ok &&
          isDuplicateNote(
            fresh.value.notes,
            author,
            change.note.subject,
            change.note.lines,
          )
        ) {
          summary.reread();
          await finished();
          return;
        }
      }
      const outcome = await edit.submit(change);
      if (outcome === 'done') {
        await finished();
      } else if (outcome === 'failed') {
        failedBefore.current = true;
      }
    } finally {
      setChecking(false);
      saving.current = false;
    }
  };

  return (
    <View testID="notes-screen" style={styles.screen}>
      <AppHeader
        title="Notes"
        backLabel="Summary"
        onBack={onBack}
        onOpenSwitchDistrict={onOpenSwitchDistrict}
        onOpenLogout={onOpenLogout}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.notice}>
          <DevBuildNotice
            message={edit.notice}
            onDismiss={edit.dismissNotice}
          />
        </View>
        <BlockBody
          state={summary.record}
          emptyMessage="No agent selected"
          partName="notes"
          onRetry={summary.reload}
          render={() => (
            <PreviousNotesList
              notes={notes}
              shown={shown}
              onShowMore={() => setShown(count => count + NOTES_PAGE)}
              isElevated={noteText =>
                elevated.isElevated(agentNumber, noteText)
              }
            />
          )}
        />
        <AddNotesForm
          text={text}
          onText={value => {
            setText(value);
            setError(null);
          }}
          elevate={elevate}
          onElevate={setElevate}
          reason={reason}
          onReason={setReason}
          interaction={interaction}
          onInteraction={setInteraction}
          error={error}
          failure={edit.failure}
          busy={edit.busy || checking}
          onSave={save}
        />
      </ScrollView>
    </View>
  );
}
