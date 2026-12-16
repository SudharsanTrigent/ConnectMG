/** In-memory stand-in for AsyncStorage. Tests can make any call fail. */
const store = new Map<string, string>();

export const asyncStorageControl = {
  failGet: false,
  failSet: false,
  failRemove: false,
  failGetAllKeys: false,
};

function boom(): never {
  throw new Error('mock storage failure');
}

export const asyncStorageMock = {
  getItem: jest.fn(async (key: string): Promise<string | null> => {
    if (asyncStorageControl.failGet) {
      boom();
    }
    return store.has(key) ? (store.get(key) as string) : null;
  }),
  setItem: jest.fn(async (key: string, value: string): Promise<void> => {
    if (asyncStorageControl.failSet) {
      boom();
    }
    store.set(key, value);
  }),
  removeItem: jest.fn(async (key: string): Promise<void> => {
    if (asyncStorageControl.failRemove) {
      boom();
    }
    store.delete(key);
  }),
  removeMany: jest.fn(async (keys: string[]): Promise<void> => {
    if (asyncStorageControl.failRemove) {
      boom();
    }
    keys.forEach(key => store.delete(key));
  }),
  getAllKeys: jest.fn(async (): Promise<string[]> => {
    if (asyncStorageControl.failGetAllKeys) {
      boom();
    }
    return Array.from(store.keys());
  }),
};

export function resetAsyncStorage(): void {
  store.clear();
  asyncStorageControl.failGet = false;
  asyncStorageControl.failSet = false;
  asyncStorageControl.failRemove = false;
  asyncStorageControl.failGetAllKeys = false;
  Object.values(asyncStorageMock).forEach(fn => fn.mockClear());
}

export function seedStorage(entries: Record<string, string>): void {
  Object.keys(entries).forEach(key => store.set(key, entries[key]));
}

export function storedKeys(): string[] {
  return Array.from(store.keys()).sort();
}

export function storedValue(key: string): string | undefined {
  return store.get(key);
}
