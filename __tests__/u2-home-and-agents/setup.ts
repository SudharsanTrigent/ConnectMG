/**
 * Jest setup for the U2 tests. Replaces the location library, so no device and
 * no position are needed. The Android permission request is replaced per test
 * by `useAndroid` in `mocks/location.ts`.
 */
import { resetLocation } from './mocks/location';

jest.mock('react-native-geolocation-service', () => ({
  __esModule: true,
  requestAuthorization: (...args: unknown[]) =>
    require('./mocks/location').geolocationMock.requestAuthorization(...args),
  getCurrentPosition: (...args: unknown[]) =>
    require('./mocks/location').geolocationMock.getCurrentPosition(...args),
}));

beforeEach(() => {
  resetLocation();
});
