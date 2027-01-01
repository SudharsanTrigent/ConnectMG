import React from 'react';
import { Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { LocateFixed, Pencil } from 'lucide-react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { RoundButton } from './RoundButton';
import { SummaryCard, SummaryDivider } from './SummaryCard';

const makeStyles = (t: ThemeTokens) => ({
  value: { paddingVertical: 4, fontSize: 16, color: t.textPrimary },
  none: { fontSize: 16, color: t.textLight },
});

interface Props {
  competitors: string[];
  onEdit: () => void;
  style?: StyleProp<ViewStyle>;
}

/** The assigned competitors in server order, a divider between rows, with the pencil (S7). */
export function CompetitorsCard({ competitors, onEdit, style }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <SummaryCard
      testID="competitors-card"
      title="Competitors"
      icon={LocateFixed}
      style={style}
      right={
        <RoundButton
          testID="competitors-edit"
          label="Edit competitors"
          icon={Pencil}
          onPress={onEdit}
        />
      }
    >
      {competitors.length === 0 ? (
        <Text testID="competitors-none" style={styles.none}>
          None
        </Text>
      ) : (
        competitors.map((name, index) => (
          <View key={`${name}-${index}`}>
            {index > 0 ? <SummaryDivider /> : null}
            <Text testID={`competitor-${index}`} style={styles.value}>
              {name}
            </Text>
          </View>
        ))
      )}
    </SummaryCard>
  );
}
