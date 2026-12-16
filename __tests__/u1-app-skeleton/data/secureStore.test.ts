import {
  readCredentials,
  removeCredentials,
  saveCredentials,
} from '../../../src/data/secureStore';
import { FAKE_PASSWORD, FAKE_USERNAME } from '../fixtures';
import {
  keychainControl,
  keychainHolds,
  keychainMock,
} from '../mocks/keychain';

describe('secureStore', () => {
  it('saves and reads the username and password', async () => {
    const saved = await saveCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    expect(saved.ok).toBe(true);
    expect(await readCredentials()).toEqual({
      username: FAKE_USERNAME,
      password: FAKE_PASSWORD,
    });
  });

  it('saves with unlocked-only, this-device-only access', async () => {
    await saveCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    const options = keychainMock.setGenericPassword.mock.calls[0][2];
    expect(options?.accessible).toBe('AccessibleWhenUnlockedThisDeviceOnly');
  });

  it('reads null when nothing is saved or the keychain cannot be read', async () => {
    expect(await readCredentials()).toBeNull();
    await saveCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    keychainControl.failGet = true;
    expect(await readCredentials()).toBeNull();
  });

  it('reports a failing save, whether it throws or answers false', async () => {
    keychainControl.failSet = true;
    const thrown = await saveCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    expect(thrown.ok).toBe(false);
    keychainControl.failSet = false;
    keychainControl.setReturnsFalse = true;
    const refused = await saveCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    expect(refused.ok).toBe(false);
    if (!refused.ok && refused.failure.kind === 'notAllowed') {
      expect(refused.failure.reason).toBe(
        'Could not save your sign-in on this tablet',
      );
    }
    expect(keychainHolds()).toBeNull();
  });

  it('removes the credentials and reports a failing removal', async () => {
    await saveCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    expect((await removeCredentials()).ok).toBe(true);
    expect(keychainHolds()).toBeNull();
    keychainControl.failReset = true;
    expect((await removeCredentials()).ok).toBe(false);
  });
});
