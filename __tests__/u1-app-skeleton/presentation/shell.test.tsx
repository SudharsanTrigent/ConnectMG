import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { saveUserRecord } from '../../../src/data/localStore';
import { createSession } from '../../../src/domain/session';
import { RootNavigator } from '../../../src/presentation/navigation/RootNavigator';
import { FAKE_PASSWORD, FAKE_USERNAME } from '../fixtures';
import { configMock } from '../mocks/config';
import { seedCredentials } from '../mocks/keychain';
import { find, has, press, renderWithProviders } from './helpers';

const RECORD = {
  fullName: 'Fake Rep',
  email: 'fake.rep@example.invalid',
  securityTags: {},
  currentCheckedInAgent: null,
  currentCheckedInVisitId: null,
  lastCheckedOutAgent: null,
};

async function afterSplash(): Promise<void> {
  await ReactTestRenderer.act(async () => {
    await jest.advanceTimersByTimeAsync(2000);
  });
}

describe('App shell', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the splash for at least 2 seconds, then Login when nothing is saved', async () => {
    const { renderer } = await renderWithProviders(<RootNavigator />);
    expect(has(renderer, 'splash')).toBe(true);
    await ReactTestRenderer.act(async () => {
      await jest.advanceTimersByTimeAsync(1900);
    });
    expect(has(renderer, 'splash')).toBe(true);
    await afterSplash();
    expect(has(renderer, 'splash')).toBe(false);
    expect(has(renderer, 'login-submit')).toBe(true);
  });

  it('stops on the Configuration Problem screen naming the missing setting', async () => {
    delete configMock.TX_API_SECRET;
    const { renderer } = await renderWithProviders(<RootNavigator />);
    await afterSplash();
    expect(has(renderer, 'config-problem')).toBe(true);
    expect(has(renderer, 'config-missing-TX_API_SECRET')).toBe(true);
    expect(has(renderer, 'login-submit')).toBe(false);
  });

  async function signedInShell() {
    await saveUserRecord(RECORD);
    seedCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    const rendered = await renderWithProviders(<RootNavigator />, {
      session: createSession(),
    });
    await afterSplash();
    return rendered;
  }

  it('shows four tabs and the header buttons when signed in', async () => {
    const { renderer } = await signedInShell();
    ['tab-home', 'tab-prospects', 'tab-call-plan', 'tab-summary'].forEach(id =>
      expect(has(renderer, id)).toBe(true),
    );
    // Home is the real screen since U2; the other tabs are still placeholders.
    expect(has(renderer, 'home-screen')).toBe(true);
    ['header-search', 'header-moon', 'header-server', 'header-profile'].forEach(
      id => expect(has(renderer, id)).toBe(true),
    );
    expect(find(renderer, 'header-server')?.props.accessibilityLabel).toBe(
      'Switch district, now TX',
    );
  });

  it('has the search button switched on (U2 switched it on)', async () => {
    const { renderer } = await signedInShell();
    const search = find(renderer, 'header-search');
    expect(search?.props.accessibilityLabel).toBe('Search producers');
    expect(search?.props.disabled).not.toBe(true);
  });

  it('moves between tabs', async () => {
    const { renderer } = await signedInShell();
    await press(renderer, 'tab-summary');
    // The Summary tab is the real screen since U6 (it was a placeholder).
    expect(has(renderer, 'summary-screen')).toBe(true);
  });

  it('flips the theme at once with the moon button', async () => {
    const { renderer, theme } = await signedInShell();
    expect(theme.getState().mode).toBe('system');
    await press(renderer, 'header-moon');
    expect(theme.getState().mode).toBe('dark');
    await press(renderer, 'header-moon');
    expect(theme.getState().mode).toBe('light');
  });

  it('opens Switch District from the server button and shows the user, Logout and the version in the profile menu', async () => {
    const { renderer } = await signedInShell();
    await press(renderer, 'header-server');
    expect(has(renderer, 'switch-district')).toBe(true);
    await press(renderer, 'district-close');
    expect(has(renderer, 'switch-district')).toBe(false);

    await press(renderer, 'header-profile');
    expect(has(renderer, 'profile-menu')).toBe(true);
    expect(has(renderer, 'profile-menu-user')).toBe(true);
    expect(has(renderer, 'profile-menu-theme')).toBe(false);
    expect(has(renderer, 'profile-menu-version')).toBe(true);
    await press(renderer, 'profile-menu-logout');
    expect(has(renderer, 'logout-confirm')).toBe(true);
    await press(renderer, 'logout-cancel');
    expect(has(renderer, 'logout-confirm')).toBe(false);
  });

  it('shows Retry on the placeholder tabs after a start-up check that could not finish', async () => {
    await saveUserRecord(RECORD);
    seedCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    const { createGateway } = require('../../../src/data/gateway');
    let up = false;
    const session = createSession({
      gateway: createGateway({
        buildKind: () => 'release',
        httpTransport: async () => {
          if (!up) {
            throw new Error('offline');
          }
          return {
            status: 200,
            body: { full_name: 'Fake Rep', email: 'fake.rep@example.invalid' },
          };
        },
      }),
    });
    const { renderer } = await renderWithProviders(<RootNavigator />, {
      session,
    });
    await afterSplash();
    expect(has(renderer, 'state-error')).toBe(true);
    up = true;
    await press(renderer, 'state-error-retry');
    expect(has(renderer, 'state-error')).toBe(false);
  });
});
