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
  mapsKey: string;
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
  const names = Object.values(SETTING_NAMES);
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
    mapsKey: value(SETTING_NAMES.GOOGLE_MAPS_KEY),
  });
}

/** Test run, development build or release build. */
export function buildKind(): BuildKind {
  if (process.env.NODE_ENV === 'test') {
    return 'test';
  }
  return __DEV__ ? 'development' : 'release';
}
