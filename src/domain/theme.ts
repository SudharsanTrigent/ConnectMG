import { log } from '../core/logger';
import { ok } from '../core/result';
import type { Result } from '../core/result';
import type { ThemeMode } from '../core/types';
import { loadThemeMode, saveThemeMode } from '../data/localStore';

export type ColorScheme = 'light' | 'dark';

/** Color tokens (contract C3). Values follow design-system-mapping.md. */
export interface ThemeTokens {
  bgPage: string;
  bgSurface: string;
  bgBorder: string;
  bgBorderStrong: string;
  brandPrimary: string;
  brandPrimaryDeep: string;
  brandPrimaryHi: string;
  brandAccent: string;
  textDark: string;
  textPrimary: string;
  textSecondary: string;
  textLight: string;
  textLink: string;
  textOnPrimary: string;
  textSuccess: string;
  textDanger: string;
  textWarning: string;
  textOnStatus: string;
  iconPrimary: string;
  iconDark: string;
  iconSecondary: string;
  iconNeutral: string;
  tintBlue: string;
  tintBlueStrong: string;
  tintRed: string;
  tintAmber: string;
  tintGreen: string;
  tintPurple: string;
  tintTeal: string;
  tintNeutral: string;
  tintOrange: string;
  statusDanger: string;
  statusSuccess: string;
  statusWarning: string;
  overlayWhite18: string;
  overlayWhite16: string;
  overlayScrim: string;
}

export const lightTokens: ThemeTokens = {
  bgPage: '#F5F7FB',
  bgSurface: '#FFFFFF',
  bgBorder: '#E3E8F1',
  bgBorderStrong: '#C7D0E0',
  brandPrimary: '#33419E',
  brandPrimaryDeep: '#1B2559',
  brandPrimaryHi: '#3F4EB4',
  brandAccent: '#2F3D9A',
  textDark: '#0A1030',
  textPrimary: '#1D2440',
  textSecondary: '#38425F',
  textLight: '#434D6C',
  textLink: '#2F3D9A',
  textOnPrimary: '#FFFFFF',
  textSuccess: '#0A5A27',
  textDanger: '#9A0A1E',
  textWarning: '#6E4400',
  textOnStatus: '#FFFFFF',
  iconPrimary: '#3A49AE',
  iconDark: '#0F1630',
  iconSecondary: '#5B6784',
  iconNeutral: '#8A94AD',
  tintBlue: '#E6ECFC',
  tintBlueStrong: '#D5DFF9',
  tintRed: '#FDE6EA',
  tintAmber: '#FFF0D2',
  tintGreen: '#DDF5E6',
  tintPurple: '#EBE6FB',
  tintTeal: '#D9F2F4',
  tintNeutral: '#EDF0F7',
  tintOrange: '#FFE8D6',
  statusDanger: '#A5112E',
  statusSuccess: '#0B5F28',
  statusWarning: '#F5A524',
  overlayWhite18: '#FFFFFF2E',
  overlayWhite16: '#FFFFFF29',
  overlayScrim: '#00000066',
};

export const darkTokens: ThemeTokens = {
  bgPage: '#080D1C',
  bgSurface: '#111A30',
  bgBorder: '#243252',
  bgBorderStrong: '#34466B',
  brandPrimary: '#35439F',
  brandPrimaryDeep: '#232F7A',
  brandPrimaryHi: '#3F4EB4',
  brandAccent: '#B0BBFF',
  textDark: '#F5F7FF',
  textPrimary: '#E3E8F8',
  textSecondary: '#C9D2EC',
  textLight: '#AAB5D6',
  textLink: '#B5C1FF',
  textOnPrimary: '#FFFFFF',
  textSuccess: '#6EE79A',
  textDanger: '#FFA3AE',
  textWarning: '#FFD08A',
  textOnStatus: '#111111',
  iconPrimary: '#A3B0FF',
  iconDark: '#EAEFFF',
  iconSecondary: '#9DAACB',
  iconNeutral: '#8F9BBF',
  tintBlue: '#18274A',
  tintBlueStrong: '#1F3361',
  tintRed: '#3A1C2A',
  tintAmber: '#3A2D14',
  tintGreen: '#14301F',
  tintPurple: '#241F4D',
  tintTeal: '#14323A',
  tintNeutral: '#19233F',
  tintOrange: '#3A2616',
  statusDanger: '#FF7A8A',
  statusSuccess: '#4ADE80',
  statusWarning: '#FFB547',
  overlayWhite18: '#FFFFFF1F',
  overlayWhite16: '#FFFFFF29',
  overlayScrim: '#0000008C',
};

export function tokensFor(scheme: ColorScheme): ThemeTokens {
  return scheme === 'dark' ? darkTokens : lightTokens;
}

/** The scheme shown for a mode. Follow system uses the device scheme (light when unknown). */
export function resolveScheme(
  mode: ThemeMode,
  system: ColorScheme | null | undefined,
): ColorScheme {
  if (mode === 'system') {
    return system === 'dark' ? 'dark' : 'light';
  }
  return mode;
}

/** The moon button goes to the opposite of the scheme now shown, stored as Light or Dark. */
export function moonTarget(
  mode: ThemeMode,
  system: ColorScheme | null | undefined,
): 'light' | 'dark' {
  return resolveScheme(mode, system) === 'dark' ? 'light' : 'dark';
}

export interface ThemeState {
  mode: ThemeMode;
  /** True after a failed save: the choice is kept for this session. */
  saveFailed: boolean;
}

export interface ThemeStoreDeps {
  load: () => Promise<ThemeMode>;
  save: (mode: ThemeMode) => Promise<Result<void>>;
}

export interface ThemeStore {
  getState(): ThemeState;
  subscribe(listener: () => void): () => void;
  /** Reads the saved choice. An unreadable value is Follow system. */
  load(): Promise<void>;
  /** In-memory first, saved after. A failed save keeps the choice for the session. */
  setMode(mode: ThemeMode): Promise<Result<void>>;
}

export function createThemeStore(
  deps: ThemeStoreDeps = { load: loadThemeMode, save: saveThemeMode },
): ThemeStore {
  let state: ThemeState = { mode: 'system', saveFailed: false };
  const listeners = new Set<() => void>();

  const update = (next: ThemeState): void => {
    state = next;
    Array.from(listeners).forEach(listener => listener());
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async load() {
      update({ mode: await deps.load(), saveFailed: false });
    },
    async setMode(mode) {
      update({ mode, saveFailed: false });
      const saved = await deps.save(mode);
      if (!saved.ok) {
        log('warn', 'theme.saveFailed', saved.failure.kind);
        update({ mode, saveFailed: true });
        return saved;
      }
      return ok(undefined);
    },
  };
}

export const themeStore: ThemeStore = createThemeStore();
