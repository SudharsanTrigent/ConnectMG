/**
 * Opens the system picker for .xlsx and .csv files and keeps a local copy in the
 * app's cache folder (logical-components, FilePickerPort). The only code that
 * calls the picker; tests replace it with a fake.
 */
import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
  pick,
  types,
} from '@react-native-documents/picker';
import { fail, ok } from '../../core/result';
import type { Result } from '../../core/result';

export const READ_FAILED_MESSAGE = 'This file could not be read';
export const WRONG_TYPE_MESSAGE = 'Only .xlsx and .csv files can be imported';

export type PickedFile = {
  /** Path of the cache copy, without the file:// prefix. */
  path: string;
  /** The file name as the picker gives it, extension included. */
  name: string;
};

export type FileKind = 'xlsx' | 'csv';

export function fileKindOf(name: string): FileKind | null {
  const lower = name.trim().toLowerCase();
  if (lower.endsWith('.xlsx')) {
    return 'xlsx';
  }
  if (lower.endsWith('.csv')) {
    return 'csv';
  }
  return null;
}

function toPath(uri: string): string {
  const path = uri.replace(/^file:\/\//, '');
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

/**
 * Resolves to the picked file's cache copy, to `null` when the person closes the
 * picker without choosing, or to a failure with a plain message.
 */
export async function pickSpreadsheet(): Promise<Result<PickedFile | null>> {
  let picked;
  try {
    [picked] = await pick({
      type: ([types.xlsx] as string[]).concat(types.csv as string | string[]),
      allowMultiSelection: false,
    });
  } catch (error) {
    if (
      isErrorWithCode(error) &&
      error.code === errorCodes.OPERATION_CANCELED
    ) {
      return ok(null);
    }
    return fail({ kind: 'invalid', message: READ_FAILED_MESSAGE });
  }

  const name = picked.name;
  if (!name) {
    return fail({ kind: 'invalid', message: READ_FAILED_MESSAGE });
  }
  if (fileKindOf(name) === null) {
    return fail({ kind: 'notAllowed', reason: WRONG_TYPE_MESSAGE });
  }

  try {
    const [copy] = await keepLocalCopy({
      files: [{ uri: picked.uri, fileName: name }],
      destination: 'cachesDirectory',
    });
    if (copy.status !== 'success') {
      return fail({ kind: 'invalid', message: READ_FAILED_MESSAGE });
    }
    return ok({ path: toPath(copy.localUri), name });
  } catch {
    return fail({ kind: 'invalid', message: READ_FAILED_MESSAGE });
  }
}
