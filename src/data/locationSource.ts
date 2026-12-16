import { PermissionsAndroid, Platform } from 'react-native';
import * as Geolocation from 'react-native-geolocation-service';
import { POSITION_FALLBACK_MS, POSITION_READ_MS } from '../config/settings';
import { fail, ok } from '../core/result';
import type { Result } from '../core/result';

/**
 * The only caller of the location library and the permission APIs (NFR1.3).
 * Foreground permission only. Never logs or stores a coordinate.
 */
export type PermissionState =
  | 'granted'
  | 'foregroundOnly'
  | 'denied'
  | 'unknown';

export interface RawPosition {
  latitude: number;
  longitude: number;
}

export const MSG_LOCATION_UNAVAILABLE = 'Location is unavailable.';
export const MSG_LOCATION_REFUSED = 'Location permission was refused.';
export const MSG_ANDROID_RATIONALE =
  'ConnectMG uses your location to show agents near you.';

const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const PERMISSION_DENIED_CODE = 1;

/**
 * The state without asking. iOS cannot be checked without a prompt, so it
 * always answers 'unknown' and the caller asks once (the answer comes back at
 * once when the rep has already chosen).
 */
export async function checkPermission(): Promise<PermissionState> {
  if (Platform.OS === 'android') {
    const granted = await PermissionsAndroid.check(FINE);
    return granted ? 'foregroundOnly' : 'denied';
  }
  return 'unknown';
}

/** Asks for foreground permission once. A refusal is never retried in a loop. */
export async function askPermission(): Promise<PermissionState> {
  try {
    if (Platform.OS === 'android') {
      const answer = await PermissionsAndroid.request(FINE, {
        title: 'Location',
        message: MSG_ANDROID_RATIONALE,
        buttonPositive: 'OK',
      });
      return answer === 'granted' ? 'foregroundOnly' : 'denied';
    }
    const answer = await Geolocation.requestAuthorization('whenInUse');
    return answer === 'granted' ? 'foregroundOnly' : 'denied';
  } catch {
    return 'denied';
  }
}

interface ReadFailure {
  code: number | null;
}

function readOnce(
  ms: number,
  forceLocationManager: boolean,
): Promise<RawPosition> {
  return new Promise<RawPosition>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject({ code: null } as ReadFailure);
      }
    }, ms);
    const finish = (action: () => void): void => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        action();
      }
    };
    try {
      Geolocation.getCurrentPosition(
        position =>
          finish(() =>
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            }),
          ),
        error => finish(() => reject({ code: error.code } as ReadFailure)),
        {
          enableHighAccuracy: true,
          timeout: ms,
          maximumAge: 0,
          ...(forceLocationManager ? { forceLocationManager: true } : {}),
        },
      );
    } catch {
      finish(() => reject({ code: null } as ReadFailure));
    }
  });
}

/**
 * Reads a fresh position: 3 seconds in normal mode, then on Android one more
 * read of 2 seconds with the system location manager (5 seconds in total).
 */
export async function readPosition(): Promise<Result<RawPosition>> {
  try {
    return ok(await readOnce(POSITION_READ_MS, false));
  } catch (first) {
    if ((first as ReadFailure).code === PERMISSION_DENIED_CODE) {
      return fail({ kind: 'notAllowed', reason: MSG_LOCATION_REFUSED });
    }
    if (Platform.OS !== 'android') {
      return fail({ kind: 'notAllowed', reason: MSG_LOCATION_UNAVAILABLE });
    }
  }
  try {
    return ok(await readOnce(POSITION_FALLBACK_MS, true));
  } catch {
    return fail({ kind: 'notAllowed', reason: MSG_LOCATION_UNAVAILABLE });
  }
}
