import {
  KEY_ELEVATED_NOTES,
  createElevatedNotesStore,
} from '../../../src/data/elevatedNotesStore';
import { survivesSignOut } from '../../../src/data/localStore';
import {
  resetAsyncStorage,
  seedStorage,
} from '../../u1-app-skeleton/mocks/asyncStorage';

describe('elevated notes store', () => {
  beforeEach(() => {
    resetAsyncStorage();
  });

  it('adds a note and lists it', async () => {
    const store = createElevatedNotesStore();
    await store.add('900101', ' TEST call back ');
    expect(await store.list()).toEqual(['900101|TEST call back']);
    expect(await store.isElevated('900101', 'TEST call back')).toBe(true);
    expect(await store.isElevated('900102', 'TEST call back')).toBe(false);
  });

  it('does not add the same note twice', async () => {
    const store = createElevatedNotesStore();
    await store.add('900101', 'TEST same');
    await store.add('900101', 'TEST same');
    expect(await store.list()).toHaveLength(1);
  });

  it('treats an unreadable value as an empty list', async () => {
    seedStorage({ [KEY_ELEVATED_NOTES]: '{not json' });
    const store = createElevatedNotesStore();
    expect(await store.list()).toEqual([]);
    seedStorage({ [KEY_ELEVATED_NOTES]: '{"a":1}' });
    expect(await store.list()).toEqual([]);
    await store.add('900101', 'TEST fresh');
    expect(await store.list()).toEqual(['900101|TEST fresh']);
  });

  it('keeps the key through sign-out', () => {
    expect(survivesSignOut(KEY_ELEVATED_NOTES)).toBe(true);
  });
});
