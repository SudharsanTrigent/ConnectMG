/**
 * Shared Jest setup for the U1 tests. Mocks the native modules (async storage,
 * keychain, build settings, gesture handler) and closes the network, so tests
 * run with no device and no server.
 */
import { resetAsyncStorage } from './mocks/asyncStorage';
import { resetConfig } from './mocks/config';
import { resetKeychain } from './mocks/keychain';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: require('./mocks/asyncStorage').asyncStorageMock,
}));

jest.mock('react-native-keychain', () => ({
  __esModule: true,
  ...require('./mocks/keychain').keychainMock,
  ACCESSIBLE: require('./mocks/keychain').ACCESSIBLE,
}));

jest.mock('react-native-config', () => ({
  __esModule: true,
  default: require('./mocks/config').configMock,
}));

jest.mock('react-native-gesture-handler', () => ({}));

const blocked = (): never => {
  throw new Error('The network is disabled in tests');
};

Object.assign(globalThis, {
  XMLHttpRequest: function BlockedXhr() {
    return blocked();
  },
  fetch: () => Promise.reject(new Error('The network is disabled in tests')),
});

beforeEach(() => {
  // Logger output is checked by the tests that care; keep the rest quiet.
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
  (console.warn as jest.Mock).mockClear();
  (console.error as jest.Mock).mockClear();
  (console.log as jest.Mock).mockClear();
  resetAsyncStorage();
  resetKeychain();
  resetConfig();
});
