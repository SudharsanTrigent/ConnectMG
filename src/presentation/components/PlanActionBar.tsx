import React from 'react';
import { View } from 'react-native';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';
import { PillButton } from './PillButton';

const makeStyles = (_t: ThemeTokens) => ({
  bar: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    marginTop: 12,
  },
});

interface Props {
  mode: 'create' | 'edit';
  /** True while a create or update call runs: every button is disabled. */
  sending: boolean;
  /** False when no day has an agent. */
  canSend: boolean;
  onBack: () => void;
  onSend: () => void;
}

/** Back to List and Create Call Plan (Create mode) or Update Call Plan (Edit mode). */
export function PlanActionBar({
  mode,
  sending,
  canSend,
  onBack,
  onSend,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View testID="plan-action-bar" style={styles.bar}>
      <PillButton
        testID="back-to-list"
        label="Back to List"
        variant="secondary"
        disabled={sending}
        onPress={onBack}
      />
      <PillButton
        testID="send-plan"
        label={mode === 'edit' ? 'Update Call Plan' : 'Create Call Plan'}
        busy={sending}
        disabled={!canSend || sending}
        onPress={onSend}
      />
    </View>
  );
}
