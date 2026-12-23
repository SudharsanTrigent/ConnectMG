/**
 * Test doubles for the two native modules U3 adds: the document picker and
 * react-native-blob-util. A test registers a fixture file with `givePickerFile`;
 * the picker hands out its copy path, the reader returns its content, and the
 * double records every read and every delete of the copy.
 */
export type FakeFile = { base64?: string; text?: string };

type PickPlan =
  | { kind: 'file'; name: string; localUri: string }
  | { kind: 'cancel' }
  | { kind: 'error' }
  | { kind: 'copyError'; name: string };

export const documentsControl = {
  plan: { kind: 'cancel' } as PickPlan,
  files: new Map<string, FakeFile>(),
  pickCalls: 0,
  readCalls: [] as Array<{ path: string; encoding: string }>,
  unlinked: [] as string[],
  readFails: false,
  unlinkFails: false,
  blobFetchCalls: 0,
};

let counter = 0;

/** Registers a fixture and makes the next pick return it. */
export function givePickerFile(name: string, content: FakeFile): string {
  counter += 1;
  const localUri = `file:///cache/${counter}-${name}`;
  documentsControl.files.set(localUri.replace('file://', ''), content);
  documentsControl.plan = { kind: 'file', name, localUri };
  return localUri.replace('file://', '');
}

export function pickerCancels(): void {
  documentsControl.plan = { kind: 'cancel' };
}

export function pickerFails(): void {
  documentsControl.plan = { kind: 'error' };
}

export function pickerCopyFails(name: string): void {
  documentsControl.plan = { kind: 'copyError', name };
}

export const pickerModule = {
  __esModule: true,
  types: {
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    csv: 'text/csv',
  },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: (error: unknown) =>
    typeof error === 'object' && error !== null && 'code' in error,
  pick: jest.fn(async (_options?: unknown) => {
    documentsControl.pickCalls += 1;
    const plan = documentsControl.plan;
    if (plan.kind === 'cancel') {
      throw Object.assign(new Error('cancelled'), {
        code: 'OPERATION_CANCELED',
      });
    }
    if (plan.kind === 'error') {
      throw new Error('picker failed');
    }
    const name = plan.kind === 'file' ? plan.name : plan.name;
    return [{ uri: `content://source/${name}`, name }];
  }),
  keepLocalCopy: jest.fn(async (_options?: unknown) => {
    const plan = documentsControl.plan;
    if (plan.kind === 'file') {
      return [
        {
          status: 'success',
          sourceUri: `content://source/${plan.name}`,
          localUri: plan.localUri,
        },
      ];
    }
    return [
      {
        status: 'error',
        sourceUri: 'content://source/x',
        copyError: 'copy failed',
      },
    ];
  }),
};

export const blobUtilModule = {
  __esModule: true,
  default: {
    fs: {
      readFile: jest.fn(async (path: string, encoding: string) => {
        documentsControl.readCalls.push({ path, encoding });
        const file = documentsControl.files.get(path);
        if (documentsControl.readFails || !file) {
          throw new Error('read failed');
        }
        const value = encoding === 'base64' ? file.base64 : file.text;
        if (value === undefined) {
          throw new Error('wrong encoding for fixture');
        }
        return value;
      }),
      unlink: jest.fn(async (path: string) => {
        documentsControl.unlinked.push(path);
        if (documentsControl.unlinkFails) {
          throw new Error('unlink failed');
        }
        documentsControl.files.delete(path);
      }),
    },
    fetch: jest.fn(() => {
      documentsControl.blobFetchCalls += 1;
      throw new Error('blob-util fetch must not be called by Prospects');
    }),
    config: jest.fn(() => {
      documentsControl.blobFetchCalls += 1;
      throw new Error('blob-util config must not be called by Prospects');
    }),
  },
};

export function resetDocuments(): void {
  documentsControl.plan = { kind: 'cancel' };
  documentsControl.files.clear();
  documentsControl.pickCalls = 0;
  documentsControl.readCalls = [];
  documentsControl.unlinked = [];
  documentsControl.readFails = false;
  documentsControl.unlinkFails = false;
  documentsControl.blobFetchCalls = 0;
  pickerModule.pick.mockClear();
  pickerModule.keepLocalCopy.mockClear();
  blobUtilModule.default.fs.readFile.mockClear();
  blobUtilModule.default.fs.unlink.mockClear();
}
