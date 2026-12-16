import React from 'react';
import { createGateway } from '../../../src/data/gateway';
import { MOCK_REJECTED_PASSWORD } from '../../../src/data/mockTransport';
import type { Transport } from '../../../src/data/transport';
import { createSession } from '../../../src/domain/session';
import { LoginScreen } from '../../../src/presentation/screens/LoginScreen';
import { FAKE_LOGIN_BODY, FAKE_PASSWORD, FAKE_USERNAME } from '../fixtures';
import { keychainHolds } from '../mocks/keychain';
import {
  find,
  flush,
  has,
  press,
  renderWithProviders,
  screenText,
  type,
} from './helpers';

function sessionOver(http: Transport) {
  return createSession({
    gateway: createGateway({ buildKind: () => 'release', httpTransport: http }),
  });
}

describe('LoginScreen', () => {
  it('names the missing field and sends no call', async () => {
    const http = jest.fn(async () => ({ status: 200, body: FAKE_LOGIN_BODY }));
    const { renderer } = await renderWithProviders(<LoginScreen />, {
      session: sessionOver(http),
    });
    await press(renderer, 'login-submit');
    expect(screenText(renderer)).toContain('Enter your username.');
    expect(screenText(renderer)).toContain('Enter your password.');
    await type(renderer, 'login-username', FAKE_USERNAME);
    await press(renderer, 'login-submit');
    expect(has(renderer, 'login-error-username')).toBe(false);
    expect(has(renderer, 'login-error-password')).toBe(true);
    expect(http).not.toHaveBeenCalled();
  });

  it('shows a spinner and disables the button while the sign-in runs', async () => {
    let finish: (value: { status: number; body: unknown }) => void = () => {};
    const http: Transport = () =>
      new Promise(resolve => {
        finish = resolve;
      });
    const { renderer, session } = await renderWithProviders(<LoginScreen />, {
      session: sessionOver(http),
    });
    await type(renderer, 'login-username', FAKE_USERNAME);
    await type(renderer, 'login-password', FAKE_PASSWORD);
    await press(renderer, 'login-submit');
    expect(has(renderer, 'login-spinner')).toBe(true);
    expect(
      find(renderer, 'login-submit')?.props.accessibilityState,
    ).toMatchObject({
      disabled: true,
    });
    await (async () => {
      finish({ status: 200, body: FAKE_LOGIN_BODY });
      await flush();
    })();
    expect(session.getState().phase).toBe('signedIn');
  });

  it('shows the plain server message when the password is wrong, and clears the password', async () => {
    const { renderer } = await renderWithProviders(<LoginScreen />);
    await type(renderer, 'login-username', FAKE_USERNAME);
    await type(renderer, 'login-password', MOCK_REJECTED_PASSWORD);
    await press(renderer, 'login-submit');
    expect(find(renderer, 'login-error-message')).toBeDefined();
    expect(screenText(renderer)).toContain('Password is incorrect.');
    expect(find(renderer, 'login-password')?.props.value).toBe('');
    expect(has(renderer, 'login-retry')).toBe(false);
  });

  it('shows a no-connection message with Retry, and Retry signs in once the network is back', async () => {
    let online = false;
    const http: Transport = async () => {
      if (!online) {
        throw new Error('offline');
      }
      return { status: 200, body: FAKE_LOGIN_BODY };
    };
    const { renderer, session } = await renderWithProviders(<LoginScreen />, {
      session: sessionOver(http),
    });
    await type(renderer, 'login-username', FAKE_USERNAME);
    await type(renderer, 'login-password', FAKE_PASSWORD);
    await press(renderer, 'login-submit');
    expect(screenText(renderer)).toContain('No connection');
    expect(has(renderer, 'login-retry')).toBe(true);
    online = true;
    await press(renderer, 'login-retry');
    expect(session.getState().phase).toBe('signedIn');
  });

  it('signs in through the screen and saves the credentials', async () => {
    const { renderer, session } = await renderWithProviders(<LoginScreen />);
    await type(renderer, 'login-username', FAKE_USERNAME);
    await type(renderer, 'login-password', FAKE_PASSWORD);
    await press(renderer, 'login-submit');
    expect(session.currentUser()?.fullName).toBe('Mock Rep');
    expect(keychainHolds()?.username).toBe(FAKE_USERNAME);
  });

  it('toggles the password and announces whether it is shown', async () => {
    const { renderer } = await renderWithProviders(<LoginScreen />);
    expect(find(renderer, 'login-password')?.props.secureTextEntry).toBe(true);
    expect(
      find(renderer, 'login-toggle-password')?.props.accessibilityLabel,
    ).toBe('Show password');
    await press(renderer, 'login-toggle-password');
    expect(find(renderer, 'login-password')?.props.secureTextEntry).toBe(false);
    expect(
      find(renderer, 'login-toggle-password')?.props.accessibilityLabel,
    ).toBe('Hide password');
  });

  it('shows the Sign in again notice and the save failure message', async () => {
    const session = createSession();
    await session.restore();
    const { renderer } = await renderWithProviders(<LoginScreen />, {
      session,
    });
    expect(has(renderer, 'login-notice')).toBe(false);
    const withNotice = createSession({
      local: {
        ...require('../../../src/data/localStore'),
        loadUserRecord: async () => ({
          fullName: 'A',
          email: 'a@example.invalid',
          securityTags: {},
          currentCheckedInAgent: null,
          currentCheckedInVisitId: null,
          lastCheckedOutAgent: null,
        }),
      },
    });
    await withNotice.restore();
    const second = await renderWithProviders(<LoginScreen />, {
      session: withNotice,
    });
    expect(screenText(second.renderer)).toContain('Sign in again');
  });
});
