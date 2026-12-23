import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { PlannedVisit } from '../../domain/callPlan';
import { statusOfText } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  row: {
    minHeight: 64,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
    backgroundColor: t.bgSurface,
  },
  rowSelected: { backgroundColor: t.tintBlueStrong },
  number: {
    minWidth: 32,
    fontSize: 15,
    fontWeight: '700' as const,
    color: t.iconPrimary,
  },
  body: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600' as const, color: t.textDark },
  detail: { fontSize: 13, color: t.textLight },
  status: { fontSize: 12, color: t.textSecondary },
  box: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: t.bgBorderStrong,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  boxOn: { backgroundColor: t.statusSuccess, borderColor: t.statusSuccess },
  tick: { fontSize: 20, color: t.textOnStatus },
});

const STATUS_WORDS = { A: 'Active', S: 'Suspended', C: 'Cancelled' } as const;

interface Props {
  visit: PlannedVisit;
  /** The position in the list, from 1. */
  number: number;
  selected: boolean;
  ticked: boolean;
  /** False in a past week: no tick box is drawn. */
  canTick: boolean;
  onSelect: () => void;
  onToggleTick: () => void;
}

/** One visit of the Work list; the state is in the label as well as the colour. */
export function VisitRow({
  visit,
  number,
  selected,
  ticked,
  canTick,
  onSelect,
  onToggleTick,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const stateWord = ticked ? 'visited' : 'not visited';
  return (
    <Pressable
      testID={`visit-row-${visit.visitId}`}
      accessibilityRole="button"
      accessibilityLabel={`${visit.agentName}, ${stateWord}`}
      accessibilityState={{ selected }}
      onPress={onSelect}
      style={[styles.row, selected ? styles.rowSelected : null]}
    >
      <Text style={styles.number}>{String(number)}</Text>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {visit.agentName}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {`${visit.agentNumber} · ${visit.address}, ${visit.city}`}
        </Text>
        <Text style={styles.status}>
          {STATUS_WORDS[statusOfText(visit.status)]}
        </Text>
      </View>
      {canTick ? (
        <Pressable
          testID={`tick-${visit.visitId}`}
          accessibilityRole="checkbox"
          accessibilityLabel={stateWord}
          accessibilityState={{ checked: ticked }}
          onPress={onToggleTick}
          style={[styles.box, ticked ? styles.boxOn : null]}
        >
          <Text style={styles.tick}>{ticked ? '✓' : ''}</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}
