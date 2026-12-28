import React from 'react';
import { DevNotice } from '../DevNotice';

interface Props {
  /** The refusal text from the edit guard; the notice is not drawn without it. */
  message: string | null;
  onDismiss: () => void;
}

/**
 * Shown when an edit was not sent: "Development build: changes are not sent to
 * the server." (Edit Safety Rule), or "Editing is not set up in this build."
 */
export function DevBuildNotice({ message, onDismiss }: Props) {
  if (message === null) {
    return null;
  }
  return <DevNotice message={message} onDismiss={onDismiss} />;
}
