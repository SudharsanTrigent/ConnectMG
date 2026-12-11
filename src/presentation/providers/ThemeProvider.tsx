import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { useColorScheme } from 'react-native';
import type { Result } from '../../core/result';
import type { ThemeMode } from '../../core/types';
import {
  moonTarget,
  resolveScheme,
  themeStore,
  tokensFor,
} from '../../domain/theme';
import type { ColorScheme, ThemeStore, ThemeTokens } from '../../domain/theme';

export interface ThemeContextValue {
  mode: ThemeMode;
  scheme: ColorScheme;
  tokens: ThemeTokens;
  /** True after a failed save: the choice stays for this session. */
  saveFailed: boolean;
  setMode: (mode: ThemeMode) => Promise<Result<void>>;
  /** The moon button: goes at once to the opposite of the scheme now shown. */
  toggleMoon: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface Props {
  children: React.ReactNode;
  store?: ThemeStore;
}

export function ThemeProvider({ children, store = themeStore }: Props) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const system = useColorScheme();

  useEffect(() => {
    store.load();
  }, [store]);

  const scheme = resolveScheme(state.mode, system);
  const toggleMoon = useCallback(() => {
    store.setMode(moonTarget(state.mode, system));
  }, [store, state.mode, system]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode: state.mode,
      scheme,
      tokens: tokensFor(scheme),
      saveFailed: state.saveFailed,
      setMode: store.setMode,
      toggleMoon,
    }),
    [state.mode, state.saveFailed, scheme, store.setMode, toggleMoon],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return value;
}
