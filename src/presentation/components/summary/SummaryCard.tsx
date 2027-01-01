import React from 'react';
import { Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  card: {
    margin: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  header: {
    minHeight: 44,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  title: {
    flex: 1,
    marginLeft: 12,
    fontSize: 20,
    fontWeight: '500' as const,
    color: t.textDark,
  },
  divider: { height: 1, marginVertical: 10, backgroundColor: t.bgBorder },
  body: { marginTop: 8 },
});

/** A thin line between rows of a Summary card. */
export function SummaryDivider() {
  const styles = useThemedStyles(makeStyles);
  return <View style={styles.divider} />;
}

interface Props {
  testID: string;
  title: string;
  icon: LucideIcon;
  /** Shown at the right of the title: a value or a round pencil button. */
  right?: React.ReactNode;
  /** True draws a divider under the title row (Codes, E&O/ License). */
  divided?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/**
 * The white rounded panel the Summary cards share (Figma 5. Summary): the icon
 * tile and title on the first row, the card's rows below.
 */
export function SummaryCard({
  testID,
  title,
  icon: Icon,
  right,
  divided = false,
  style,
  children,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <View testID={testID} style={[styles.card, style]}>
      <View style={styles.header}>
        <View style={styles.iconTile}>
          <Icon size={18} color={tokens.iconPrimary} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {right}
      </View>
      {divided ? <SummaryDivider /> : null}
      {children ? (
        <View style={divided ? null : styles.body}>{children}</View>
      ) : null}
    </View>
  );
}
