import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  ChartNoAxesColumn,
  Clock,
  FileText,
  History,
  Info,
  Mail,
  PersonStanding,
  Phone,
  RefreshCw,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { AgentStatus } from '../../../domain/agents';
import type { ShownValue, SummaryView } from '../../../domain/summaryView';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { PillButton } from '../PillButton';
import { CheckInPlaceholder } from './CheckInPlaceholder';
import { RoundButton } from './RoundButton';
import { SummaryDivider } from './SummaryCard';

const makeStyles = (t: ThemeTokens) => ({
  card: {
    margin: 8,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  top: { flexDirection: 'row' as const, alignItems: 'center' as const },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimary,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '500' as const,
    color: t.textOnPrimary,
  },
  who: { flex: 1, marginLeft: 16 },
  nameRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    alignItems: 'center' as const,
  },
  name: {
    flexShrink: 1,
    fontSize: 24,
    fontWeight: '500' as const,
    color: t.textDark,
  },
  chip: {
    marginLeft: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 4,
  },
  chipText: { fontSize: 14, fontWeight: '500' as const },
  contactRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    alignItems: 'center' as const,
    marginTop: 8,
  },
  contactItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginRight: 32,
  },
  contactText: { marginLeft: 10, fontSize: 15, color: t.textPrimary },
  checkInRow: {
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  checkIn: { flex: 1 },
  actions: { flexDirection: 'row' as const, alignItems: 'center' as const },
  actionGap: { width: 12 },
  factLine: { flexDirection: 'row' as const, marginTop: 4 },
  fact: { flex: 1, minHeight: 56, marginBottom: 8, paddingRight: 8 },
  factTop: {
    minHeight: 24,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  factLabel: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '500' as const,
    color: t.textDark,
  },
  factValue: { marginTop: 4, fontSize: 15, color: t.textSecondary },
  red: { color: t.textDanger },
  hoursInfo: { marginLeft: 6 },
  hoursList: { marginBottom: 4 },
  hoursLine: { fontSize: 14, color: t.textSecondary },
});

/** Cancelled and active chips are solid; the suspended chip keeps its tint for contrast. */
function statusColors(
  t: ThemeTokens,
  status: AgentStatus,
): { bg: string; fg: string } {
  if (status === 'C') {
    return { bg: t.statusDanger, fg: t.textOnStatus };
  }
  return status === 'S'
    ? { bg: t.tintAmber, fg: t.textWarning }
    : { bg: t.statusSuccess, fg: t.textOnStatus };
}

interface FactProps {
  testID: string;
  label: string;
  icon: LucideIcon;
  value: ShownValue;
  extra?: React.ReactNode;
  /** Long values (Hours) are cut to one line with "...". */
  oneLine?: boolean;
}

/** One fact: icon and label over the value, no tinted box (Figma 5. Summary). */
function Fact({
  testID,
  label,
  icon: Icon,
  value,
  extra,
  oneLine = false,
}: FactProps) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <View
      testID={testID}
      // A fact holding a button stays open to the screen reader so the button can be reached.
      accessible={!extra}
      accessibilityLabel={`${label}: ${value.text}${
        value.red ? ', needs attention' : ''
      }`}
      style={styles.fact}
    >
      <View style={styles.factTop}>
        <Icon size={16} color={tokens.iconSecondary} />
        <Text style={styles.factLabel}>{label}</Text>
        {extra}
      </View>
      <Text
        testID={`${testID}-value`}
        numberOfLines={oneLine ? 1 : undefined}
        ellipsizeMode="tail"
        style={[styles.factValue, value.red ? styles.red : null]}
      >
        {value.text}
      </Text>
    </View>
  );
}

/** The plain info icon after the Hours label; a 44 point target through hitSlop. */
function HoursInfo({ onPress }: { onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <Pressable
      testID="hours-info"
      accessibilityRole="button"
      accessibilityLabel="All hours"
      hitSlop={14}
      onPress={onPress}
      style={styles.hoursInfo}
    >
      <Info size={16} color={tokens.iconSecondary} />
    </Pressable>
  );
}

interface Props {
  view: SummaryView;
  status: AgentStatus;
  refreshing: boolean;
  onRefresh: () => void;
  onEdit: () => void;
  /** U7's Check In label and switch; until U7, a disabled placeholder is shown. */
  checkIn?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * The agent card (S1): identity, status and contact; the Check In row with
 * Refresh and Edit on its right; the facts on two lines.
 */
export function AgentCard({
  view,
  status,
  refreshing,
  onRefresh,
  onEdit,
  checkIn,
  style,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const [hoursOpen, setHoursOpen] = useState(false);
  const chip = statusColors(tokens, status);
  return (
    <View testID="agent-card" style={[styles.card, style]}>
      <View style={styles.top}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{view.initial}</Text>
        </View>
        <View style={styles.who}>
          <View style={styles.nameRow}>
            <Text
              testID="agent-name"
              accessibilityRole="header"
              style={styles.name}
            >
              {view.name.toUpperCase()}
            </Text>
            <View
              testID="agent-status"
              accessibilityLabel={`Status: ${view.statusLabel}`}
              style={[styles.chip, { backgroundColor: chip.bg }]}
            >
              <Text style={[styles.chipText, { color: chip.fg }]}>
                {view.statusLabel}
              </Text>
            </View>
          </View>
          <View style={styles.contactRow}>
            <View style={styles.contactItem}>
              <Mail size={18} color={tokens.iconSecondary} />
              <Text testID="agent-email" style={styles.contactText}>
                {view.email}
              </Text>
            </View>
            <View style={styles.contactItem}>
              <Phone size={18} color={tokens.iconSecondary} />
              <Text testID="agent-phone" style={styles.contactText}>
                {view.phone}
              </Text>
            </View>
          </View>
        </View>
      </View>
      <SummaryDivider />
      <View style={styles.checkInRow}>
        <View testID="check-in-slot" style={styles.checkIn}>
          {checkIn ?? <CheckInPlaceholder />}
        </View>
        <View style={styles.actions}>
          <RoundButton
            testID="agent-refresh"
            label="Refresh"
            icon={RefreshCw}
            disabled={refreshing}
            onPress={onRefresh}
          />
          <View style={styles.actionGap} />
          <PillButton
            testID="agent-edit"
            label="Edit"
            accessibilityLabel="Edit agent information"
            onPress={onEdit}
          />
        </View>
      </View>
      <SummaryDivider />
      <View style={styles.factLine}>
        <Fact
          testID="fact-rep"
          label="Marketing Rep"
          icon={PersonStanding}
          value={{ text: view.marketingRep || 'N/A', red: false }}
        />
        <Fact
          testID="fact-hours"
          label="Hours"
          icon={Clock}
          value={{ text: view.hoursText, red: false }}
          oneLine
          extra={<HoursInfo onPress={() => setHoursOpen(open => !open)} />}
        />
        <Fact
          testID="fact-last-visit"
          label="Last Visit"
          icon={History}
          value={view.lastVisit}
        />
      </View>
      <View style={styles.factLine}>
        <Fact
          testID="fact-avg-nb"
          label="Avg.NB/MO"
          icon={ChartNoAxesColumn}
          value={view.avgNb}
        />
        <Fact
          testID="fact-contract"
          label="Contract"
          icon={FileText}
          value={view.contract}
        />
        <View style={styles.fact} />
      </View>
      {hoursOpen ? (
        <View testID="hours-list" style={styles.hoursList}>
          {view.hoursList.length === 0 ? (
            <Text style={styles.hoursLine}>No hours on file</Text>
          ) : (
            view.hoursList.map(line => (
              <Text key={line} style={styles.hoursLine}>
                {line}
              </Text>
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}
