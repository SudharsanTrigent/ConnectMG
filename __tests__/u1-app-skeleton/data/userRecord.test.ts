import {
  parseUserRecord,
  readSavedUserRecord,
} from '../../../src/data/userRecord';
import { FAKE_LOGIN_BODY } from '../fixtures';

describe('userRecord', () => {
  it('reads the login response fields', () => {
    expect(parseUserRecord(FAKE_LOGIN_BODY)).toEqual({
      fullName: 'Fake Rep',
      email: 'fake.rep@example.invalid',
      securityTags: { reports: 'Y' },
      currentCheckedInAgent: null,
      currentCheckedInVisitId: null,
      lastCheckedOutAgent: '12345',
    });
  });

  it('refuses an answer without a full name or email', () => {
    expect(parseUserRecord({ email: 'a@example.invalid' })).toBeNull();
    expect(parseUserRecord({ full_name: 'A' })).toBeNull();
    expect(parseUserRecord([])).toBeNull();
    expect(parseUserRecord('text')).toBeNull();
  });

  it('keeps only text security tags and turns numbers into text ids', () => {
    const record = parseUserRecord({
      ...FAKE_LOGIN_BODY,
      security_tags: { a: 'Y', b: 3 },
      current_checked_in_agent: 4455,
    });
    expect(record?.securityTags).toEqual({ a: 'Y' });
    expect(record?.currentCheckedInAgent).toBe('4455');
  });

  it('refuses saved text that is not a user record', () => {
    expect(readSavedUserRecord('[]')).toBeNull();
    expect(readSavedUserRecord('{"fullName":"A"}')).toBeNull();
  });
});
