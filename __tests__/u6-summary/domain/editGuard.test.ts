import {
  MSG_DEV_BUILD,
  MSG_EDITING_NOT_SET_UP,
  editVerdict,
} from '../../../src/domain/editGuard';
import { NORMAL_REP, TEST_ACCOUNT } from '../fixtures';

describe('editVerdict (NFR1.1 to NFR1.4)', () => {
  it('allows only a release build with a real user', () => {
    expect(editVerdict('release', NORMAL_REP, 'other.rep')).toEqual({
      allowed: true,
    });
    expect(editVerdict('release', NORMAL_REP, TEST_ACCOUNT)).toEqual({
      allowed: true,
    });
  });

  it('refuses in development and test builds, even for a real user', () => {
    ['development', 'test'].forEach(kind => {
      expect(
        editVerdict(kind as 'development' | 'test', 'real.rep', TEST_ACCOUNT),
      ).toEqual({ allowed: false, reason: MSG_DEV_BUILD });
    });
  });

  it('refuses the test account in capitals and with spaces', () => {
    expect(editVerdict('release', ' TEST.REP ', TEST_ACCOUNT)).toEqual({
      allowed: false,
      reason: MSG_DEV_BUILD,
    });
    expect(editVerdict('release', 'test.rep', '  Test.Rep')).toEqual({
      allowed: false,
      reason: MSG_DEV_BUILD,
    });
  });

  it('fails closed with no signed-in user', () => {
    expect(editVerdict('release', null, TEST_ACCOUNT).allowed).toBe(false);
    expect(editVerdict('release', '   ', TEST_ACCOUNT).allowed).toBe(false);
  });

  it('refuses a release build when the setting is missing, empty or blank', () => {
    [null, '', '   '].forEach(setting => {
      expect(editVerdict('release', NORMAL_REP, setting)).toEqual({
        allowed: false,
        reason: MSG_EDITING_NOT_SET_UP,
      });
    });
  });

  it('refuses in development when the setting is missing', () => {
    expect(editVerdict('development', NORMAL_REP, null).allowed).toBe(false);
  });
});
