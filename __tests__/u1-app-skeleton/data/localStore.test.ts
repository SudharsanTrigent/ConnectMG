import {
  KEY_SERVER_CODE,
  KEY_THEME_MODE,
  KEY_USER_RECORD,
  clearForSignOut,
  loadServerCode,
  loadThemeMode,
  loadUserRecord,
  removeUserRecord,
  saveServerCode,
  saveThemeMode,
  saveUserRecord,
  survivesSignOut,
} from '../../../src/data/localStore';
import type { UserRecord } from '../../../src/data/userRecord';
import {
  asyncStorageControl,
  seedStorage,
  storedKeys,
} from '../mocks/asyncStorage';

const RECORD: UserRecord = {
  fullName: 'Fake Rep',
  email: 'fake.rep@example.invalid',
  securityTags: { reports: 'Y' },
  currentCheckedInAgent: null,
  currentCheckedInVisitId: null,
  lastCheckedOutAgent: '12345',
};

describe('localStore', () => {
  it('saves and reads the user record', async () => {
    const saved = await saveUserRecord(RECORD);
    expect(saved.ok).toBe(true);
    expect(await loadUserRecord()).toEqual(RECORD);
  });

  it('returns null when no record is saved or the saved text is unreadable', async () => {
    expect(await loadUserRecord()).toBeNull();
    seedStorage({ [KEY_USER_RECORD]: '{not json' });
    expect(await loadUserRecord()).toBeNull();
  });

  it('saves and reads the theme choice, defaulting to Follow system', async () => {
    expect(await loadThemeMode()).toBe('system');
    await saveThemeMode('dark');
    expect(await loadThemeMode()).toBe('dark');
  });

  it('falls back to Follow system when the stored theme value is unreadable', async () => {
    seedStorage({ [KEY_THEME_MODE]: 'purple' });
    expect(await loadThemeMode()).toBe('system');
    asyncStorageControl.failGet = true;
    expect(await loadThemeMode()).toBe('system');
  });

  it('saves and reads the server choice, defaulting to TX', async () => {
    expect(await loadServerCode()).toBe('TX');
    await saveServerCode('FL');
    expect(await loadServerCode()).toBe('FL');
    seedStorage({ [KEY_SERVER_CODE]: 'ZZ' });
    expect(await loadServerCode()).toBe('TX');
  });

  it('reports a failing save as a typed failure', async () => {
    asyncStorageControl.failSet = true;
    const saved = await saveThemeMode('light');
    expect(saved.ok).toBe(false);
    if (!saved.ok) {
      expect(saved.failure.kind).toBe('notAllowed');
    }
  });

  it('sign-out clear keeps the listed keys and removes the rest', async () => {
    await saveUserRecord(RECORD);
    seedStorage({
      prospectData_files: '[]',
      prospectData_list1: 'x',
      elevatedNotes: 'n',
      callPlanWorkCheckListVisitedArray: '[]',
      call_plan_work_checked_agents_2026_01_01: '[]',
      app_version: '1',
      [KEY_THEME_MODE]: 'dark',
      [KEY_SERVER_CODE]: 'FL',
      lastClosestAgent: 'a',
      jsonOSISCallPlanWorkData: '{}',
    });
    const cleared = await clearForSignOut();
    expect(cleared.ok).toBe(true);
    expect(storedKeys()).toEqual(
      [
        'app_version',
        'callPlanWorkCheckListVisitedArray',
        'call_plan_work_checked_agents_2026_01_01',
        'elevatedNotes',
        'prospectData_files',
        'prospectData_list1',
        KEY_SERVER_CODE,
        KEY_THEME_MODE,
      ].sort(),
    );
  });

  it('a failing clear leaves the user record in place', async () => {
    await saveUserRecord(RECORD);
    seedStorage({ lastClosestAgent: 'a' });
    asyncStorageControl.failRemove = true;
    const cleared = await clearForSignOut();
    expect(cleared.ok).toBe(false);
    expect(await loadUserRecord()).toEqual(RECORD);
  });

  it('a clear that cannot list the keys fails without removing anything', async () => {
    await saveUserRecord(RECORD);
    asyncStorageControl.failGetAllKeys = true;
    const cleared = await clearForSignOut();
    expect(cleared.ok).toBe(false);
    expect(storedKeys()).toEqual([KEY_USER_RECORD]);
  });

  it('removes the user record and reports a failing removal', async () => {
    await saveUserRecord(RECORD);
    expect((await removeUserRecord()).ok).toBe(true);
    expect(await loadUserRecord()).toBeNull();
    asyncStorageControl.failRemove = true;
    expect((await removeUserRecord()).ok).toBe(false);
  });

  it('knows which keys survive sign-out', () => {
    expect(survivesSignOut('prospectData_abc')).toBe(true);
    expect(survivesSignOut('theme_mode')).toBe(true);
    expect(survivesSignOut('user_record')).toBe(false);
    expect(survivesSignOut('lastPlaceViewedID')).toBe(false);
  });
});
