import React, { useEffect, useState } from 'react';
import { buildRaterChange } from '../../../domain/agentChange';
import { RATER_OPTIONS } from '../../../domain/agents';
import type { AgentRecord } from '../../../domain/agents';
import type { AgentEdit } from '../../hooks/useAgentEdit';
import { CheckRow } from './CheckRow';
import { DialogFrame } from './DialogFrame';

interface Props {
  record: AgentRecord;
  edit: AgentEdit;
  onClose: () => void;
}

/** One rater from the list, the current one selected (S6). */
export function RaterDialog({ record, edit, onClose }: Props) {
  const [choice, setChoice] = useState(
    () => record.comparativeRater.trim() || 'None',
  );
  const { clearFailure } = edit;
  useEffect(() => {
    clearFailure();
  }, [clearFailure]);
  const close = () => {
    clearFailure();
    onClose();
  };
  const update = async () => {
    const outcome = await edit.submit(buildRaterChange(record, choice));
    if (outcome === 'done' || outcome === 'refused') {
      onClose();
    }
  };
  return (
    <DialogFrame
      testID="rater-dialog"
      title="Rater"
      onClose={close}
      failure={edit.failure}
      busy={edit.busy}
      onUpdate={update}
    >
      {RATER_OPTIONS.map(option => (
        <CheckRow
          key={option}
          testID={`rater-option-${option}`}
          label={option}
          kind="radio"
          checked={option === choice}
          onPress={() => setChoice(option)}
        />
      ))}
    </DialogFrame>
  );
}
