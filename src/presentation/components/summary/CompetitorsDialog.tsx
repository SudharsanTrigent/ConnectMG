import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { buildCompetitorsChange } from '../../../domain/agentChange';
import type { AgentRecord } from '../../../domain/agents';
import type { ThemeTokens } from '../../../domain/theme';
import type { AgentEdit } from '../../hooks/useAgentEdit';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { CheckRow } from './CheckRow';
import { DialogFrame } from './DialogFrame';

const makeStyles = (t: ThemeTokens) => ({
  divider: { height: 1, marginVertical: 6, backgroundColor: t.bgBorder },
});

interface Props {
  record: AgentRecord;
  edit: AgentEdit;
  onClose: () => void;
}

/** Select All above a divider, then one tick row per competitor (S7). */
export function CompetitorsDialog({ record, edit, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  const [ticked, setTicked] = useState<string[]>(() =>
    record.competitors.filter(c => c.assigned).map(c => c.id),
  );
  const { clearFailure } = edit;
  useEffect(() => {
    clearFailure();
  }, [clearFailure]);
  const all =
    record.competitors.length > 0 &&
    ticked.length === record.competitors.length;
  const close = () => {
    clearFailure();
    onClose();
  };
  const toggle = (id: string) =>
    setTicked(held =>
      held.includes(id) ? held.filter(item => item !== id) : [...held, id],
    );
  const update = async () => {
    const outcome = await edit.submit(buildCompetitorsChange(record, ticked));
    if (outcome === 'done' || outcome === 'refused') {
      onClose();
    }
  };
  return (
    <DialogFrame
      testID="competitors-dialog"
      title="Competitors"
      onClose={close}
      failure={edit.failure}
      busy={edit.busy}
      onUpdate={update}
    >
      <CheckRow
        testID="competitors-select-all"
        label="Select All"
        kind="box"
        checked={all}
        onPress={() => setTicked(all ? [] : record.competitors.map(c => c.id))}
      />
      <View style={styles.divider} />
      {record.competitors.map(competitor => (
        <CheckRow
          key={competitor.id}
          testID={`competitor-option-${competitor.id}`}
          label={`${competitor.company} (${competitor.state})`}
          kind="box"
          checked={ticked.includes(competitor.id)}
          onPress={() => toggle(competitor.id)}
        />
      ))}
    </DialogFrame>
  );
}
