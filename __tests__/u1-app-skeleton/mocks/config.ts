import { FAKE_SETTINGS } from '../fixtures';

/** Stand-in for the react-native-config settings object. Tests may delete or change entries. */
export const configMock: Record<string, string | undefined> = {};

export function resetConfig(): void {
  Object.keys(configMock).forEach(key => delete configMock[key]);
  Object.assign(configMock, FAKE_SETTINGS);
}
