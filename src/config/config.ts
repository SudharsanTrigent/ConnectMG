import Config from 'react-native-config';
import { log } from '../core/logger';
import { fail, ok } from '../core/result';
import type { Result, ServerCode } from '../core/result';

/**
 * Build-time settings (NFR1.5, NFR1.6). This is the only code that reads them.
 * The values come from the .env file of the build kind and are never written
 * into code, logs or documents. No https check is made (security-design, Q1 B).
 */
export interface ServerSettings {
  baseUrl: string;
  login: string;
  secret: string;
}

export interface AppConfig {
  servers: Record<ServerCode, ServerSettings>;
  /** Null when the setting is empty: the maps then show a message (U4). */
  mapsKey: string | null;
  /**
   * The username whose edits are never sent (U6, NFR1.2). Null when the setting
   * is empty: the edit guard then refuses every edit. Never logged.
   */
  testAccountUsername: string | null;
}

export type BuildKind = 'development' | 'release' | 'test';

export const SETTING_NAMES = {
  TX_BASE_URL: 'TX_BASE_URL',
  TX_API_LOGIN: 'TX_API_LOGIN',
  TX_API_SECRET: 'TX_API_SECRET',
  FL_BASE_URL: 'FL_BASE_URL',
  FL_API_LOGIN: 'FL_API_LOGIN',
  FL_API_SECRET: 'FL_API_SECRET',
  GOOGLE_MAPS_KEY: 'GOOGLE_MAPS_KEY',
  TEST_ACCOUNT_USERNAME: 'TEST_ACCOUNT_USERNAME',
} as const;

// Metro replaces process.env.NODE_ENV when it bundles; Jest sets it to 'test'.
declare const process: { env: { NODE_ENV?: string } };

type Source = Record<string, string | undefined>;

function present(source: Source, name: string): string | null {
  const value = source[name];
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : null;
}

/** Returns the settings, or a config failure naming each missing setting (never its value). */
export function readConfig(source: Source = Config): Result<AppConfig> {
  // The map key is optional: a build without it runs and the maps say so (U4).
  // The test account name is optional too: without it the edit guard refuses (U6).
  const optional: string[] = [
    SETTING_NAMES.GOOGLE_MAPS_KEY,
    SETTING_NAMES.TEST_ACCOUNT_USERNAME,
  ];
  const names = Object.values(SETTING_NAMES).filter(
    name => !optional.includes(name),
  );
  const missing = names.filter(name => present(source, name) === null);
  if (missing.length > 0) {
    log('error', 'config.missing', 'config');
    return fail({ kind: 'config', missing });
  }
  const value = (name: string): string => present(source, name) as string;
  const server = (prefix: 'TX' | 'FL'): ServerSettings => ({
    baseUrl: value(`${prefix}_BASE_URL`).replace(/\/+$/, ''),
    login: value(`${prefix}_API_LOGIN`),
    secret: value(`${prefix}_API_SECRET`),
  });
  return ok({
    servers: { TX: server('TX'), FL: server('FL') },
    mapsKey: present(source, SETTING_NAMES.GOOGLE_MAPS_KEY),
    testAccountUsername: present(source, SETTING_NAMES.TEST_ACCOUNT_USERNAME),
  });
}

/** Test run, development build or release build. */
export function buildKind(): BuildKind {
  if (process.env.NODE_ENV === 'test') {
    return 'test';
  }
  return __DEV__ ? 'development' : 'release';
}
