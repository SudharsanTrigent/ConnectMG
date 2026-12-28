import React from 'react';
import type { AgentRecord } from '../../../domain/agents';
import { CompetitorsDialog } from '../../components/summary/CompetitorsDialog';
import { EditAgentDialog } from '../../components/summary/EditAgentDialog';
import { EditContactDialog } from '../../components/summary/EditContactDialog';
import { RaterDialog } from '../../components/summary/RaterDialog';
import type { AgentEdit } from '../../hooks/useAgentEdit';

/** Which dialog is open over the Summary screen. */
export type SummaryDialog =
  | { kind: 'edit' }
  | { kind: 'rater' }
  | { kind: 'competitors' }
  | { kind: 'contact'; slot: number };

interface Props {
  dialog: SummaryDialog | null;
  record: AgentRecord | null;
  edit: AgentEdit;
  onClose: () => void;
}

/** The open dialog, if any, filled from the held record. */
export function SummaryDialogs({ dialog, record, edit, onClose }: Props) {
  if (dialog === null || record === null) {
    return null;
  }
  switch (dialog.kind) {
    case 'edit':
      return <EditAgentDialog record={record} edit={edit} onClose={onClose} />;
    case 'rater':
      return <RaterDialog record={record} edit={edit} onClose={onClose} />;
    case 'competitors':
      return (
        <CompetitorsDialog record={record} edit={edit} onClose={onClose} />
      );
    case 'contact':
      return (
        <EditContactDialog
          record={record}
          slot={dialog.slot}
          edit={edit}
          onClose={onClose}
        />
      );
  }
}
