/** In-memory stand-in for react-native-keychain. Tests can make any call fail. */
export const ACCESSIBLE = {
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly',
};

let item: { username: string; password: string } | null = null;

export const keychainControl = {
  failSet: false,
  setReturnsFalse: false,
  failGet: false,
  failReset: false,
};

export const keychainMock = {
  setGenericPassword: jest.fn(
    async (
      username: string,
      password: string,
      _options?: { service?: string; accessible?: string },
    ) => {
      if (keychainControl.failSet) {
        throw new Error('mock keychain failure');
      }
      if (keychainControl.setReturnsFalse) {
        return false;
      }
      item = { username, password };
      return { service: 'mock', storage: 'mock' };
    },
  ),
  getGenericPassword: jest.fn(async (_options?: { service?: string }) => {
    if (keychainControl.failGet) {
      throw new Error('mock keychain failure');
    }
    return item
      ? { ...item, service: 'mock', storage: 'mock' }
      : (false as const);
  }),
  resetGenericPassword: jest.fn(async (_options?: { service?: string }) => {
    if (keychainControl.failReset) {
      throw new Error('mock keychain failure');
    }
    item = null;
    return true;
  }),
};

export function resetKeychain(): void {
  item = null;
  keychainControl.failSet = false;
  keychainControl.setReturnsFalse = false;
  keychainControl.failGet = false;
  keychainControl.failReset = false;
  Object.values(keychainMock).forEach(fn => fn.mockClear());
}

export function seedCredentials(username: string, password: string): void {
  item = { username, password };
}

export function keychainHolds(): { username: string; password: string } | null {
  return item;
}
