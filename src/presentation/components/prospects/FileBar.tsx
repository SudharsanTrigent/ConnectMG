import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import type { ThemeTokens } from '../../../domain/theme';
import { useThemedStyles } from '../../providers/useThemedStyles';

const makeStyles = (t: ThemeTokens) => ({
  bar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    padding: 16,
    backgroundColor: t.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: t.bgBorder,
  },
  selectorWrap: { flex: 1, marginRight: 12 },
  selector: {
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: t.tintNeutral,
  },
  selectorText: { flex: 1, fontSize: 16, color: t.textPrimary },
  selectorGlyph: { fontSize: 14, color: t.iconSecondary, marginLeft: 8 },
  list: {
    marginTop: 4,
    borderRadius: 12,
    backgroundColor: t.bgSurface,
    borderWidth: 1,
    borderColor: t.bgBorder,
  },
  option: {
    minHeight: 48,
    justifyContent: 'center' as const,
    paddingHorizontal: 14,
  },
  optionText: { fontSize: 16, color: t.textPrimary },
  optionSelected: { backgroundColor: t.tintBlue },
  button: {
    minHeight: 48,
    minWidth: 112,
    paddingHorizontal: 18,
    borderRadius: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
    marginLeft: 8,
  },
  buttonOff: { opacity: 0.5 },
  buttonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: t.textOnPrimary,
  },
  deleteButton: { backgroundColor: t.tintRed },
  deleteText: { color: t.textDanger },
  scrim: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 24,
    backgroundColor: t.overlayScrim,
  },
  dialog: {
    width: '100%' as const,
    maxWidth: 480,
    padding: 24,
    borderRadius: 20,
    backgroundColor: t.bgSurface,
  },
  dialogTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: t.textDark,
    marginBottom: 8,
  },
  dialogText: { fontSize: 16, color: t.textPrimary, marginBottom: 16 },
  dialogButtons: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
  },
  cancel: { backgroundColor: t.tintBlue },
  cancelText: { color: t.textLink },
});

export function FileSelector({
  files,
  selected,
  onSelect,
}: {
  files: string[];
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  if (files.length === 0) {
    return null;
  }
  return (
    <View style={styles.selectorWrap}>
      <Pressable
        testID="file-selector"
        accessibilityRole="button"
        accessibilityLabel={`File: ${selected ?? 'none chosen'}. Choose a file`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(value => !value)}
        style={styles.selector}
      >
        <Text numberOfLines={1} style={styles.selectorText}>
          {selected ?? 'Choose a file'}
        </Text>
        <Text style={styles.selectorGlyph}>{open ? '▲' : '▼'}</Text>
      </Pressable>
      {open ? (
        <View testID="file-options" style={styles.list}>
          {files.map(name => (
            <Pressable
              key={name}
              testID={`file-option-${name}`}
              accessibilityRole="button"
              accessibilityLabel={`Show ${name}`}
              accessibilityState={{ selected: name === selected }}
              onPress={() => {
                setOpen(false);
                onSelect(name);
              }}
              style={[
                styles.option,
                name === selected && styles.optionSelected,
              ]}
            >
              <Text numberOfLines={1} style={styles.optionText}>
                {name}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function BrowseFilesButton({
  onPress,
  busy,
}: {
  onPress: () => void;
  busy: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      testID="browse-files"
      accessibilityRole="button"
      accessibilityLabel="Browse Files"
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={[styles.button, busy && styles.buttonOff]}
    >
      <Text style={styles.buttonText}>Browse Files</Text>
    </Pressable>
  );
}

export function DeleteFileConfirm({
  name,
  onConfirm,
  onCancel,
}: {
  name: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel}>
      <View testID="delete-confirm" style={styles.scrim}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.dialogTitle}>
            Delete file
          </Text>
          <Text testID="delete-confirm-text" style={styles.dialogText}>
            {`Delete ${name} from this tablet? Its prospects are removed.`}
          </Text>
          <View style={styles.dialogButtons}>
            <Pressable
              testID="delete-cancel"
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              onPress={onCancel}
              style={[styles.button, styles.cancel]}
            >
              <Text style={[styles.buttonText, styles.cancelText]}>Cancel</Text>
            </Pressable>
            <Pressable
              testID="delete-confirm-button"
              accessibilityRole="button"
              accessibilityLabel="Delete"
              onPress={onConfirm}
              style={styles.button}
            >
              <Text style={styles.buttonText}>Delete</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function DeleteFileButton({
  onPress,
  disabled,
}: {
  onPress: () => void;
  disabled: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      testID="delete-file"
      accessibilityRole="button"
      accessibilityLabel="Delete file"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, styles.deleteButton, disabled && styles.buttonOff]}
    >
      <Text style={[styles.buttonText, styles.deleteText]}>Delete</Text>
    </Pressable>
  );
}

/** The file selector with Browse Files and Delete, and the delete confirmation. */
export function FileBar({
  files,
  selected,
  busy,
  onSelect,
  onBrowse,
  onDelete,
}: {
  files: string[];
  selected: string | null;
  busy: boolean;
  onSelect: (name: string) => void;
  onBrowse: () => void;
  onDelete: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [confirming, setConfirming] = useState(false);
  return (
    <View testID="file-bar" style={styles.bar}>
      <FileSelector files={files} selected={selected} onSelect={onSelect} />
      {files.length > 0 ? (
        <BrowseFilesButton onPress={onBrowse} busy={busy} />
      ) : null}
      {selected !== null ? (
        <DeleteFileButton onPress={() => setConfirming(true)} disabled={busy} />
      ) : null}
      {confirming && selected !== null ? (
        <DeleteFileConfirm
          name={selected}
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            onDelete();
          }}
        />
      ) : null}
    </View>
  );
}
