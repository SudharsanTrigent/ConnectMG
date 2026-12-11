import { KEY_THEME_MODE } from '../../../src/data/localStore';
import {
  createThemeStore,
  darkTokens,
  lightTokens,
  moonTarget,
  resolveScheme,
  tokensFor,
} from '../../../src/domain/theme';
import {
  asyncStorageControl,
  seedStorage,
  storedValue,
} from '../mocks/asyncStorage';

describe('theme modes', () => {
  it('defaults to Follow system', () => {
    expect(createThemeStore().getState()).toEqual({
      mode: 'system',
      saveFailed: false,
    });
  });

  it('loads the saved choice and falls back to Follow system when it is unreadable', async () => {
    seedStorage({ [KEY_THEME_MODE]: 'dark' });
    const store = createThemeStore();
    await store.load();
    expect(store.getState().mode).toBe('dark');
    seedStorage({ [KEY_THEME_MODE]: '???' });
    await store.load();
    expect(store.getState().mode).toBe('system');
  });

  it('resolves the shown scheme, with Follow system using the device scheme', () => {
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', null)).toBe('light');
  });

  it('flips the moon button to the opposite of the scheme shown, from each mode', () => {
    expect(moonTarget('light', 'dark')).toBe('dark');
    expect(moonTarget('dark', 'light')).toBe('light');
    expect(moonTarget('system', 'dark')).toBe('light');
    expect(moonTarget('system', 'light')).toBe('dark');
    expect(moonTarget('system', undefined)).toBe('dark');
  });
});

describe('theme store', () => {
  it('changes in memory first and saves after', async () => {
    const store = createThemeStore();
    const heard = jest.fn();
    store.subscribe(heard);
    const pending = store.setMode('dark');
    expect(store.getState().mode).toBe('dark');
    expect(heard).toHaveBeenCalledTimes(1);
    await pending;
    expect(storedValue(KEY_THEME_MODE)).toBe('dark');
    expect(store.getState().saveFailed).toBe(false);
  });

  it('keeps the choice for the session when the save fails', async () => {
    asyncStorageControl.failSet = true;
    const store = createThemeStore();
    const result = await store.setMode('light');
    expect(result.ok).toBe(false);
    expect(store.getState()).toEqual({ mode: 'light', saveFailed: true });
    asyncStorageControl.failSet = false;
    await store.setMode('dark');
    expect(store.getState().saveFailed).toBe(false);
  });

  it('stops notifying after unsubscribe', async () => {
    const store = createThemeStore();
    const heard = jest.fn();
    store.subscribe(heard)();
    await store.setMode('dark');
    expect(heard).not.toHaveBeenCalled();
  });
});

describe('theme tokens', () => {
  it('has the same 37 tokens for light and dark and picks by scheme', () => {
    expect(Object.keys(lightTokens)).toHaveLength(37);
    expect(Object.keys(darkTokens).sort()).toEqual(
      Object.keys(lightTokens).sort(),
    );
    expect(tokensFor('light')).toBe(lightTokens);
    expect(tokensFor('dark')).toBe(darkTokens);
    expect(lightTokens.bgPage).toBe('#F5F7FB');
    expect(darkTokens.bgPage).toBe('#080D1C');
  });
});
