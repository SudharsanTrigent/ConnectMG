import {
  ACCESSIBLE,
  getGenericPassword,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';
import { log } from '../core/logger';
import { fail, ok } from '../core/result';
import type { Result } from '../core/result';

export interface Credentials {
  username: string;
  password: string;
}

const SERVICE = 'connectmg.credentials';

// Readable only while the device is unlocked, and never moves to another device (NFR1.1).
const OPTIONS = {
  service: SERVICE,
  accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

function keychainFailure<T>(): Result<T> {
  log('warn', 'store.failure');
  return fail({
    kind: 'notAllowed',
    reason: 'Could not save your sign-in on this tablet',
  });
}

export async function saveCredentials(
  username: string,
  password: string,
): Promise<Result<void>> {
  try {
    const saved = await setGenericPassword(username, password, OPTIONS);
    return saved === false ? keychainFailure() : ok(undefined);
  } catch {
    return keychainFailure();
  }
}

/** Returns null when nothing is saved or the item cannot be read. */
export async function readCredentials(): Promise<Credentials | null> {
  try {
    const found = await getGenericPassword({ service: SERVICE });
    if (found === false) {
      return null;
    }
    return { username: found.username, password: found.password };
  } catch {
    log('warn', 'store.failure');
    return null;
  }
}

export async function removeCredentials(): Promise<Result<void>> {
  try {
    await resetGenericPassword({ service: SERVICE });
    return ok(undefined);
  } catch {
    log('warn', 'store.failure');
    return fail({
      kind: 'notAllowed',
      reason: 'Could not remove your sign-in from this tablet',
    });
  }
}
