import React from 'react';
import { Text } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { ChartNoAxesColumn, Pencil } from 'lucide-react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { RoundButton } from './RoundButton';
import { SummaryCard } from './SummaryCard';

const makeStyles = (t: ThemeTokens) => ({
  value: { fontSize: 16, color: t.textPrimary },
});

interface Props {
  rater: string;
  onEdit: () => void;
  style?: StyleProp<ViewStyle>;
}

/** The comparative rater, or "None", with its pencil (S6). */
export function RaterCard({ rater, onEdit, style }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <SummaryCard
      testID="rater-card"
      title="Rater"
      icon={ChartNoAxesColumn}
      style={style}
      right={
        <RoundButton
          testID="rater-edit"
          label="Edit rater"
          icon={Pencil}
          onPress={onEdit}
        />
      }
    >
      <Text testID="rater-value" style={styles.value}>
        {rater}
      </Text>
    </SummaryCard>
  );
}
