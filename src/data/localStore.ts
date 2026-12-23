import AsyncStorage from '@react-native-async-storage/async-storage';
import { log } from '../core/logger';
import { fail, isServerCode, ok } from '../core/result';
import type { Result, ServerCode } from '../core/result';
import { isThemeMode } from '../core/types';
import type { ThemeMode } from '../core/types';
import { readSavedUserRecord } from './userRecord';
import type { UserRecord } from './userRecord';

export const KEY_USER_RECORD = 'user_record';
export const KEY_THEME_MODE = 'theme_mode';
export const KEY_SERVER_CODE = 'server_code';

export const DEFAULT_SERVER: ServerCode = 'TX';
export const DEFAULT_THEME: ThemeMode = 'system';

/** Keys that survive sign-out (functional-spec W3.2). */
const KEPT_KEYS = new Set<string>([
  'elevatedNotes',
  'callPlanWorkCheckListDate',
  'callPlanWorkCheckListVisitedArray',
  'app_version',
  KEY_THEME_MODE,
  KEY_SERVER_CODE,
]);
// `callPlanTicks:` keeps the Work view ticks (U5, NFR1.13): the decided exception to AC2.5.1.
const KEPT_PREFIXES = [
  'prospectData_',
  'call_plan_work_checked_agents_',
  'callPlanTicks:',
];

export function survivesSignOut(key: string): boolean {
  return KEPT_KEYS.has(key) || KEPT_PREFIXES.some(p => key.startsWith(p));
}

function storageFailure<T>(): Result<T> {
  log('warn', 'store.failure');
  return fail({
    kind: 'notAllowed',
    reason: 'Could not save to this tablet.',
  });
}

async function readItem(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    log('warn', 'store.failure');
    return null;
  }
}

async function writeItem(key: string, value: string): Promise<Result<void>> {
  try {
    await AsyncStorage.setItem(key, value);
    return ok(undefined);
  } catch {
    return storageFailure();
  }
}

/** Reads one saved text; a missing or unreadable value is null (used by the U2 recent store). */
export function readText(key: string): Promise<string | null> {
  return readItem(key);
}

/** Saves one text (used by the U2 recent store). */
export function writeText(key: string, value: string): Promise<Result<void>> {
  return writeItem(key, value);
}

/** Removes saved texts; a failure is logged and ignored (used by the U2 recent store). */
export async function removeTexts(keys: string[]): Promise<void> {
  try {
    await AsyncStorage.removeMany(keys);
  } catch {
    log('warn', 'store.failure');
  }
}

/** Lists every saved key; a failure is logged and gives an empty list (used by the U5 tick cleanup). */
export async function listKeys(): Promise<string[]> {
  try {
    return [...(await AsyncStorage.getAllKeys())];
  } catch {
    log('warn', 'store.failure');
    return [];
  }
}

export async function loadUserRecord(): Promise<UserRecord | null> {
  const text = await readItem(KEY_USER_RECORD);
  return text === null ? null : readSavedUserRecord(text);
}

export function saveUserRecord(record: UserRecord): Promise<Result<void>> {
  return writeItem(KEY_USER_RECORD, JSON.stringify(record));
}

export async function removeUserRecord(): Promise<Result<void>> {
  try {
    await AsyncStorage.removeItem(KEY_USER_RECORD);
    return ok(undefined);
  } catch {
    return storageFailure();
  }
}

/** An unreadable or missing theme value falls back to Follow system. */
export async function loadThemeMode(): Promise<ThemeMode> {
  const text = await readItem(KEY_THEME_MODE);
  return isThemeMode(text) ? text : DEFAULT_THEME;
}

export function saveThemeMode(mode: ThemeMode): Promise<Result<void>> {
  return writeItem(KEY_THEME_MODE, mode);
}

/** A missing or unknown server value is TX, the first-use default. */
export async function loadServerCode(): Promise<ServerCode> {
  const text = await readItem(KEY_SERVER_CODE);
  return isServerCode(text) ? text : DEFAULT_SERVER;
}

export function saveServerCode(code: ServerCode): Promise<Result<void>> {
  return writeItem(KEY_SERVER_CODE, code);
}

/**
 * The sign-out clear. Removes every key except those that survive, and removes
 * the user record last, so a failed clear leaves a usable sign-in.
 */
export async function clearForSignOut(): Promise<Result<void>> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const doomed = keys.filter(
      key => key !== KEY_USER_RECORD && !survivesSignOut(key),
    );
    if (doomed.length > 0) {
      await AsyncStorage.removeMany(doomed);
    }
    await AsyncStorage.removeItem(KEY_USER_RECORD);
    return ok(undefined);
  } catch {
    return storageFailure();
  }
}
