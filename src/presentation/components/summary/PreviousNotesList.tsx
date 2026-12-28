import React from 'react';
import { Text, View } from 'react-native';
import {
  Flag,
  Mail,
  Phone,
  StickyNote,
  User,
  Users,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { NoteIcon, ShownNote } from '../../../domain/summaryView';
import type { ThemeTokens } from '../../../domain/theme';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../providers/useThemedStyles';
import { Card } from '../Card';
import { PillButton } from '../PillButton';

/** Notes are drawn this many at a time (performance-design). */
export const NOTES_PAGE = 50;

const makeStyles = (t: ThemeTokens) => ({
  row: {
    flexDirection: 'row' as const,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  body: { flex: 1, marginLeft: 12 },
  head: { flexDirection: 'row' as const, flexWrap: 'wrap' as const },
  author: { fontSize: 14, fontWeight: '600' as const, color: t.textDark },
  reason: { marginLeft: 8, fontSize: 14, color: t.textLink },
  text: { marginTop: 4, fontSize: 15, color: t.textPrimary },
  date: { marginTop: 4, fontSize: 13, color: t.textLight },
  flag: { flexDirection: 'row' as const, alignItems: 'center' as const },
  flagText: { marginLeft: 4, fontSize: 13, color: t.textWarning },
  empty: { fontSize: 16, color: t.textLight },
  more: { marginTop: 12, alignSelf: 'center' as const },
});

const ICONS: Record<NoteIcon, LucideIcon> = {
  phone: Phone,
  email: Mail,
  csr: Users,
  owner: User,
  general: StickyNote,
};

interface Props {
  /** Every note, newest first. */
  notes: ShownNote[];
  /** How many of them are drawn. */
  shown: number;
  onShowMore: () => void;
  isElevated: (text: string) => boolean;
}

/** The previous notes, newest first, with the count in the title (S5). */
export function PreviousNotesList({
  notes,
  shown,
  onShowMore,
  isElevated,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  return (
    <Card testID="previous-notes" title={`Previous Notes (${notes.length})`}>
      {notes.length === 0 ? (
        <Text testID="notes-none" style={styles.empty}>
          No notes yet
        </Text>
      ) : null}
      {notes.slice(0, shown).map((note, index) => {
        const Icon = ICONS[note.icon];
        const elevated = isElevated(note.text);
        return (
          <View key={index} testID={`note-row-${index}`} style={styles.row}>
            <View style={styles.iconWrap}>
              <Icon size={18} color={tokens.iconPrimary} />
            </View>
            <View style={styles.body}>
              <View style={styles.head}>
                <Text style={styles.author}>{note.author}</Text>
                <Text style={styles.reason}>{note.reason}</Text>
              </View>
              <Text style={styles.text}>{note.text}</Text>
              <Text style={styles.date}>{note.dateText}</Text>
              {elevated ? (
                <View
                  testID={`note-elevated-${index}`}
                  accessibilityLabel="Elevated note"
                  style={styles.flag}
                >
                  <Flag size={14} color={tokens.textWarning} />
                  <Text style={styles.flagText}>Elevated</Text>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
      {notes.length > shown ? (
        <View style={styles.more}>
          <PillButton
            testID="notes-show-more"
            label="Show more"
            variant="secondary"
            onPress={onShowMore}
          />
        </View>
      ) : null}
    </Card>
  );
}
