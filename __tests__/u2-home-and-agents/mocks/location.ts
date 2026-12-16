import { PermissionsAndroid, Platform } from 'react-native';

/** Controls for the mocked location library. All coordinates are invented. */
export const locationControl = {
  /** Result of the iOS permission request. */
  iosAuthorization: 'granted' as 'granted' | 'denied' | 'restricted',
  /** Result of the Android permission request. */
  androidPermission: 'granted' as 'granted' | 'denied' | 'never_ask_again',
  /** Whether the normal read fails. */
  failNormal: false,
  /** Whether the system location manager read fails too. */
  failFallback: false,
  /** The error code a failing read reports (1 is permission denied). */
  failCode: 2,
  /** Whether a read never answers (to test the time bound). */
  hang: false,
  latitude: 10.5,
  longitude: 20.5,
};

export const geolocationMock = {
  requestAuthorization: jest.fn(async () => locationControl.iosAuthorization),
  getCurrentPosition: jest.fn(
    (
      success: (p: {
        coords: { latitude: number; longitude: number };
        timestamp: number;
      }) => void,
      error: (e: { code: number; message: string }) => void,
      options?: { forceLocationManager?: boolean },
    ) => {
      if (locationControl.hang) {
        return;
      }
      const forced = options?.forceLocationManager === true;
      const failing = forced
        ? locationControl.failFallback
        : locationControl.failNormal;
      if (failing) {
        error({ code: locationControl.failCode, message: 'mock failure' });
        return;
      }
      success({
        coords: {
          latitude: locationControl.latitude,
          longitude: locationControl.longitude,
        },
        timestamp: Date.now(),
      });
    },
  ),
};

export const androidRequest = jest.fn(async () => {
  return locationControl.androidPermission;
});
export const androidCheck = jest.fn(
  async () => locationControl.androidPermission === 'granted',
);

export function useAndroid(): void {
  Platform.OS = 'android';
  (PermissionsAndroid as unknown as { request: unknown }).request =
    androidRequest;
  (PermissionsAndroid as unknown as { check: unknown }).check = androidCheck;
}

export function useIos(): void {
  Platform.OS = 'ios';
}

export function resetLocation(): void {
  locationControl.iosAuthorization = 'granted';
  locationControl.androidPermission = 'granted';
  locationControl.failNormal = false;
  locationControl.failFallback = false;
  locationControl.hang = false;
  locationControl.failCode = 2;
  locationControl.latitude = 10.5;
  locationControl.longitude = 20.5;
  geolocationMock.requestAuthorization.mockClear();
  geolocationMock.getCurrentPosition.mockClear();
  androidRequest.mockClear();
  androidCheck.mockClear();
}
