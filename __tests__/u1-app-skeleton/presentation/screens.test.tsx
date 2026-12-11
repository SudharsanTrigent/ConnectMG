import React from 'react';
import { createGateway } from '../../../src/data/gateway';
import { saveUserRecord } from '../../../src/data/localStore';
import type { Transport } from '../../../src/data/transport';
import { createSession } from '../../../src/domain/session';
import { LogoutConfirm } from '../../../src/presentation/screens/LogoutConfirm';
import { SwitchDistrictScreen } from '../../../src/presentation/screens/SwitchDistrictScreen';
import { ThemeChangeScreen } from '../../../src/presentation/screens/ThemeChangeScreen';
import { FAKE_LOGIN_BODY, FAKE_PASSWORD, FAKE_USERNAME } from '../fixtures';
import { asyncStorageControl, storedKeys } from '../mocks/asyncStorage';
import { keychainHolds, seedCredentials } from '../mocks/keychain';
import { find, has, press, renderWithProviders, screenText } from './helpers';

const RECORD = {
  fullName: 'Fake Rep',
  email: 'fake.rep@example.invalid',
  securityTags: {},
  currentCheckedInAgent: null,
  currentCheckedInVisitId: null,
  lastCheckedOutAgent: null,
};

async function signedInSession(http?: Transport) {
  await saveUserRecord(RECORD);
  seedCredentials(FAKE_USERNAME, FAKE_PASSWORD);
  const session = http
    ? createSession({
        gateway: createGateway({
          buildKind: () => 'release',
          httpTransport: http,
        }),
      })
    : createSession();
  await session.restore();
  return session;
}

describe('SwitchDistrictScreen', () => {
  it('lists TX and FL with the current one marked', async () => {
    const session = await signedInSession();
    const { renderer } = await renderWithProviders(
      <SwitchDistrictScreen onClose={jest.fn()} />,
      { session },
    );
    expect(
      find(renderer, 'district-TX')?.props.accessibilityState,
    ).toMatchObject({
      selected: true,
    });
    expect(
      find(renderer, 'district-FL')?.props.accessibilityState,
    ).toMatchObject({
      selected: false,
    });
  });

  it('switches at once and closes', async () => {
    const session = await signedInSession();
    const onClose = jest.fn();
    const { renderer } = await renderWithProviders(
      <SwitchDistrictScreen onClose={onClose} />,
      { session },
    );
    await press(renderer, 'district-FL');
    expect(session.serverCode()).toBe('FL');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the staying-on message when the sign-in is not valid on the other server', async () => {
    const http: Transport = async request =>
      request.url.includes('fl.example.invalid')
        ? { status: 400, body: { message: 'INVALID - Unknown user' } }
        : { status: 200, body: FAKE_LOGIN_BODY };
    const session = await signedInSession(http);
    const onClose = jest.fn();
    const { renderer } = await renderWithProviders(
      <SwitchDistrictScreen onClose={onClose} />,
      { session },
    );
    await press(renderer, 'district-FL');
    expect(screenText(renderer)).toContain(
      'Your sign-in is not valid on FL. Staying on TX.',
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(has(renderer, 'district-retry')).toBe(false);
  });

  it('keeps the switch and offers Retry on a network failure', async () => {
    let calls = 0;
    const http: Transport = async () => {
      calls += 1;
      if (calls === 1) {
        return { status: 200, body: FAKE_LOGIN_BODY };
      }
      if (calls === 2) {
        throw new Error('offline');
      }
      return { status: 200, body: FAKE_LOGIN_BODY };
    };
    const session = await signedInSession(http);
    const onClose = jest.fn();
    const { renderer } = await renderWithProviders(
      <SwitchDistrictScreen onClose={onClose} />,
      { session },
    );
    await press(renderer, 'district-FL');
    expect(session.serverCode()).toBe('FL');
    expect(has(renderer, 'district-retry')).toBe(true);
    await press(renderer, 'district-retry');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('ThemeChangeScreen', () => {
  it('offers Light, Dark and Follow system with the current one marked', async () => {
    const { renderer } = await renderWithProviders(
      <ThemeChangeScreen onClose={jest.fn()} />,
    );
    expect(
      find(renderer, 'theme-system')?.props.accessibilityState,
    ).toMatchObject({
      selected: true,
    });
    await press(renderer, 'theme-dark');
    expect(
      find(renderer, 'theme-dark')?.props.accessibilityState,
    ).toMatchObject({
      selected: true,
    });
    expect(has(renderer, 'theme-light')).toBe(true);
  });

  it('keeps the choice and says so when the save fails', async () => {
    asyncStorageControl.failSet = true;
    const { renderer, theme } = await renderWithProviders(
      <ThemeChangeScreen onClose={jest.fn()} />,
    );
    await press(renderer, 'theme-light');
    expect(theme.getState().mode).toBe('light');
    expect(screenText(renderer)).toContain('Could not save your choice');
  });
});

describe('LogoutConfirm', () => {
  it('says what stays on the tablet and signs out on confirm', async () => {
    const session = await signedInSession();
    const { renderer } = await renderWithProviders(
      <LogoutConfirm onClose={jest.fn()} />,
      { session },
    );
    expect(screenText(renderer)).toContain('prospect files');
    await press(renderer, 'logout-confirm-button');
    expect(session.getState().phase).toBe('signedOut');
    expect(keychainHolds()).toBeNull();
    expect(storedKeys()).not.toContain('user_record');
  });

  it('stays signed in and offers Retry when the clear fails', async () => {
    const session = await signedInSession();
    const { renderer } = await renderWithProviders(
      <LogoutConfirm onClose={jest.fn()} />,
      { session },
    );
    asyncStorageControl.failRemove = true;
    await press(renderer, 'logout-confirm-button');
    expect(screenText(renderer)).toContain('Could not sign out. Try again.');
    expect(session.getState().phase).toBe('signedIn');
    asyncStorageControl.failRemove = false;
    await press(renderer, 'logout-retry');
    expect(session.getState().phase).toBe('signedOut');
  });

  it('closes on Cancel without signing out', async () => {
    const session = await signedInSession();
    const onClose = jest.fn();
    const { renderer } = await renderWithProviders(
      <LogoutConfirm onClose={onClose} />,
      { session },
    );
    await press(renderer, 'logout-cancel');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(session.getState().phase).toBe('signedIn');
  });
});
