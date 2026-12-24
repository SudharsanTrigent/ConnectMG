/**
 * Reads and writes the Prospects keys through U1's local store (logical-components,
 * ProspectStore). Every `prospectData_` key survives sign-out under U1's rule.
 *
 *   prospectData_files     JSON list of file names, in import order
 *   prospectData_selected  the name of the file being viewed
 *   prospectData_<name>    the file's rows, one array of 12 texts per prospect
 *   prospectData_columns   JSON list of the shown columns
 */
import { fail, ok } from '../../core/result';
import type { Result } from '../../core/result';
import { FIELDS, isField } from '../../domain/prospects/types';
import type { Field, Prospect } from '../../domain/prospects/types';
import { readText, removeTexts, writeText } from '../localStore';

export const KEY_FILES = 'prospectData_files';
export const KEY_SELECTED = 'prospectData_selected';
export const KEY_COLUMNS = 'prospectData_columns';
export const rowsKey = (name: string): string => `prospectData_${name}`;

export const UNREADABLE_ROWS_MESSAGE =
  "This file's saved data could not be read. Import it again.";

function parseList(text: string | null): string[] | null {
  if (text === null) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) && value.every(v => typeof v === 'string')
      ? (value as string[])
      : null;
  } catch {
    return null;
  }
}

/** The stored file names; a missing or unreadable list is empty. */
export async function loadFileList(): Promise<string[]> {
  return parseList(await readText(KEY_FILES)) ?? [];
}

export async function loadSelected(): Promise<string | null> {
  const text = await readText(KEY_SELECTED);
  return text === null || text === '' ? null : text;
}

/** The saved Columns choice, or null when none is saved or it cannot be read. */
export async function loadColumns(): Promise<Field[] | null> {
  const list = parseList(await readText(KEY_COLUMNS));
  if (list === null || !list.every(isField)) {
    return null;
  }
  return FIELDS.filter(field => list.includes(field));
}

export function saveColumns(columns: Field[]): Promise<Result<void>> {
  return writeText(KEY_COLUMNS, JSON.stringify(columns));
}

export function saveSelected(name: string): Promise<Result<void>> {
  return writeText(KEY_SELECTED, name);
}

export async function clearSelected(): Promise<void> {
  await removeTexts([KEY_SELECTED]);
}

function encodeRows(prospects: Prospect[]): string {
  return JSON.stringify(
    prospects.map(prospect => FIELDS.map(field => prospect[field])),
  );
}

function decodeRows(text: string | null): Prospect[] | null {
  if (text === null) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) {
      return null;
    }
    const prospects: Prospect[] = [];
    for (const row of value) {
      if (
        !Array.isArray(row) ||
        row.length !== FIELDS.length ||
        !row.every(cell => typeof cell === 'string')
      ) {
        return null;
      }
      const prospect = {} as Prospect;
      FIELDS.forEach((field, index) => {
        prospect[field] = row[index];
      });
      prospects.push(prospect);
    }
    return prospects;
  } catch {
    return null;
  }
}

/** The rows of one stored file; rows that cannot be read are a failure, not an empty file. */
export async function loadRows(name: string): Promise<Result<Prospect[]>> {
  const rows = decodeRows(await readText(rowsKey(name)));
  return rows === null
    ? fail({ kind: 'invalid', message: UNREADABLE_ROWS_MESSAGE })
    : ok(rows);
}

/**
 * Stores an imported file: its rows, then the selection, then the file list. A
 * failed write leaves the list as it was; a replaced file gets its old rows back.
 * Resolves to the new file list.
 */
export async function saveImportedFile(
  name: string,
  prospects: Prospect[],
  files: string[],
): Promise<Result<string[]>> {
  const key = rowsKey(name);
  const isNew = !files.includes(name);
  const previous = isNew ? null : await readText(key);

  const undo = async (): Promise<void> => {
    if (isNew) {
      await removeTexts([key]);
    } else if (previous !== null) {
      await writeText(key, previous);
    }
  };

  const rows = await writeText(key, encodeRows(prospects));
  if (!rows.ok) {
    return rows;
  }
  const nextFiles = isNew ? [...files, name] : files;
  if (isNew) {
    const list = await writeText(KEY_FILES, JSON.stringify(nextFiles));
    if (!list.ok) {
      await undo();
      return list;
    }
  }
  const selected = await saveSelected(name);
  if (!selected.ok) {
    if (isNew) {
      await writeText(KEY_FILES, JSON.stringify(files));
    }
    await undo();
    return selected;
  }
  return ok(nextFiles);
}

/** Removes a file: the list first, so it never names a file with no rows, then the rows. */
export async function deleteStoredFile(
  name: string,
  files: string[],
): Promise<Result<string[]>> {
  const remaining = files.filter(file => file !== name);
  const list = await writeText(KEY_FILES, JSON.stringify(remaining));
  if (!list.ok) {
    return list;
  }
  await removeTexts([rowsKey(name)]);
  return ok(remaining);
}
