/**
 * Reads the picked file's cache copy with react-native-blob-util and deletes the
 * copy afterwards, on success and on failure (security-design, Keeping Data on
 * the Tablet). Only the file-system read of blob-util is used.
 */
import ReactNativeBlobUtil from 'react-native-blob-util';
import { fromBase64 } from '../../core/base64';
import { fail, ok } from '../../core/result';
import type { Result } from '../../core/result';
import { READ_FAILED_MESSAGE } from './filePickerPort';
import type { FileKind } from './filePickerPort';

export type FileContent =
  | { kind: 'xlsx'; bytes: Uint8Array }
  | { kind: 'csv'; text: string };

async function removeCopy(path: string): Promise<void> {
  try {
    await ReactNativeBlobUtil.fs.unlink(path);
  } catch {
    // A copy left behind is cleared by the system's cache clean-up.
  }
}

export async function readCopy(
  path: string,
  kind: FileKind,
): Promise<Result<FileContent>> {
  try {
    if (kind === 'xlsx') {
      const base64 = await ReactNativeBlobUtil.fs.readFile(path, 'base64');
      const bytes = fromBase64(base64);
      if (bytes === null) {
        return fail({ kind: 'invalid', message: READ_FAILED_MESSAGE });
      }
      return ok({ kind: 'xlsx', bytes });
    }
    const text = await ReactNativeBlobUtil.fs.readFile(path, 'utf8');
    return ok({ kind: 'csv', text });
  } catch {
    return fail({ kind: 'invalid', message: READ_FAILED_MESSAGE });
  } finally {
    await removeCopy(path);
  }
}
