import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { ChevronDown, ChevronRight, FileText } from 'lucide-react-native';
import type { ShownValue } from '../../../domain/summaryView';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { SummaryCard } from './SummaryCard';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 44,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  label: { flex: 1, fontSize: 15, color: t.textSecondary },
  value: {
    marginRight: 6,
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textDark,
  },
  red: { color: t.textDanger },
  detail: { marginTop: 4 },
  detailText: { fontSize: 15, color: t.textSecondary },
});

interface Props {
  eAndO: ShownValue;
  limitText: string;
  style?: StyleProp<ViewStyle>;
}

/** The E and O date, "Missing!" in red without one; the chevron opens the limit (S1). */
export function LicenseCard({ eAndO, limitText, style }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <SummaryCard
      testID="license-card"
      title="E&O/ License"
      icon={FileText}
      divided
      style={style}
    >
      <Pressable
        testID="license-toggle"
        accessibilityRole="button"
        accessibilityLabel={`E and O: ${eAndO.text}. Show license detail`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(held => !held)}
        style={styles.row}
      >
        <Text style={styles.label}>E&amp;O</Text>
        <Text
          testID="license-eo"
          style={[styles.value, eAndO.red ? styles.red : null]}
        >
          {eAndO.text}
        </Text>
        <Chevron size={20} color={tokens.iconSecondary} />
      </Pressable>
      {open ? (
        <View testID="license-detail" style={styles.detail}>
          <Text style={styles.detailText}>{`E&O date: ${eAndO.text}`}</Text>
          <Text testID="license-limit" style={styles.detailText}>
            {limitText}
          </Text>
        </View>
      ) : null}
    </SummaryCard>
  );
}
