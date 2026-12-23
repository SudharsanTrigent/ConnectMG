import { clearForSignOut } from '../../../src/data/localStore';
import {
  KEY_COLUMNS,
  KEY_FILES,
  KEY_SELECTED,
  UNREADABLE_ROWS_MESSAGE,
  clearSelected,
  deleteStoredFile,
  loadColumns,
  loadFileList,
  loadRows,
  loadSelected,
  rowsKey,
  saveColumns,
  saveImportedFile,
} from '../../../src/data/prospects/prospectStore';
import {
  asyncStorageControl,
  seedStorage,
  storedKeys,
  storedValue,
} from '../../u1-app-skeleton/mocks/asyncStorage';
import { makeProspects } from '../fixtures/prospects';

describe('ProspectStore', () => {
  it('stores a new file under its rows key, the selection and the file list', async () => {
    const rows = makeProspects(3);
    const result = await saveImportedFile('a.xlsx', rows, []);
    expect(result).toEqual({ ok: true, value: ['a.xlsx'] });
    expect(await loadFileList()).toEqual(['a.xlsx']);
    expect(await loadSelected()).toBe('a.xlsx');
    const loaded = await loadRows('a.xlsx');
    expect(loaded).toEqual({ ok: true, value: rows });
    expect(storedKeys()).toEqual(
      [KEY_FILES, KEY_SELECTED, rowsKey('a.xlsx')].sort(),
    );
  });

  it('keeps a second name beside the first and a replaced name in its place', async () => {
    await saveImportedFile('a.xlsx', makeProspects(1), []);
    await saveImportedFile('b.csv', makeProspects(2), ['a.xlsx']);
    const replaced = await saveImportedFile('a.xlsx', makeProspects(5), [
      'a.xlsx',
      'b.csv',
    ]);
    expect(replaced).toEqual({ ok: true, value: ['a.xlsx', 'b.csv'] });
    const rows = await loadRows('a.xlsx');
    expect(rows.ok && rows.value).toHaveLength(5);
    expect(await loadFileList()).toEqual(['a.xlsx', 'b.csv']);
  });

  it('leaves the list unchanged when a write fails', async () => {
    await saveImportedFile('a.xlsx', makeProspects(1), []);
    asyncStorageControl.failSet = true;
    const result = await saveImportedFile('b.csv', makeProspects(2), [
      'a.xlsx',
    ]);
    expect(!result.ok && result.failure).toEqual({
      kind: 'notAllowed',
      reason: 'Could not save to this tablet.',
    });
    asyncStorageControl.failSet = false;
    expect(await loadFileList()).toEqual(['a.xlsx']);
    expect(storedValue(rowsKey('b.csv'))).toBeUndefined();
  });

  it('keeps the old rows when a same-name replace fails', async () => {
    const old = makeProspects(2);
    await saveImportedFile('a.xlsx', old, []);
    asyncStorageControl.failSet = true;
    const result = await saveImportedFile('a.xlsx', makeProspects(9), [
      'a.xlsx',
    ]);
    asyncStorageControl.failSet = false;
    expect(result.ok).toBe(false);
    expect(await loadRows('a.xlsx')).toEqual({ ok: true, value: old });
  });

  it('removes the new rows when the file list cannot be written', async () => {
    const realSet = jest.requireMock(
      '@react-native-async-storage/async-storage',
    ).default.setItem as jest.Mock;
    const original = realSet.getMockImplementation();
    realSet.mockImplementation(async (key: string, value: string) => {
      if (key === KEY_FILES) {
        throw new Error('mock storage failure');
      }
      seedStorage({ [key]: value });
    });
    const result = await saveImportedFile('c.csv', makeProspects(1), []);
    realSet.mockImplementation(original);
    expect(result.ok).toBe(false);
    expect(storedValue(rowsKey('c.csv'))).toBeUndefined();
  });

  it('returns a failure, not an empty file, for rows that cannot be read', async () => {
    seedStorage({
      [rowsKey('bad.csv')]: '{not json',
      [rowsKey('short.csv')]: JSON.stringify([['only', 'two']]),
      [rowsKey('typed.csv')]: JSON.stringify([
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      ]),
      [rowsKey('shape.csv')]: '{"a":1}',
    });
    for (const name of [
      'bad.csv',
      'short.csv',
      'typed.csv',
      'shape.csv',
      'missing.csv',
    ]) {
      const result = await loadRows(name);
      expect(!result.ok && result.failure).toEqual({
        kind: 'invalid',
        message: UNREADABLE_ROWS_MESSAGE,
      });
    }
  });

  it('writes the list before it removes the rows of a deleted file', async () => {
    await saveImportedFile('a.xlsx', makeProspects(1), []);
    await saveImportedFile('b.csv', makeProspects(1), ['a.xlsx']);
    asyncStorageControl.failSet = true;
    const refused = await deleteStoredFile('a.xlsx', ['a.xlsx', 'b.csv']);
    asyncStorageControl.failSet = false;
    expect(refused.ok).toBe(false);
    expect(storedValue(rowsKey('a.xlsx'))).toBeDefined();
    const done = await deleteStoredFile('a.xlsx', ['a.xlsx', 'b.csv']);
    expect(done).toEqual({ ok: true, value: ['b.csv'] });
    expect(storedValue(rowsKey('a.xlsx'))).toBeUndefined();
    await clearSelected();
    expect(await loadSelected()).toBeNull();
  });

  it('saves and reads the Columns choice, in field order, and ignores a bad value', async () => {
    expect(await loadColumns()).toBeNull();
    await saveColumns(['city', 'agency', 'zip']);
    expect(await loadColumns()).toEqual(['agency', 'city', 'zip']);
    seedStorage({ [KEY_COLUMNS]: '["agency","nonsense"]' });
    expect(await loadColumns()).toBeNull();
    seedStorage({ [KEY_COLUMNS]: 'oops' });
    expect(await loadColumns()).toBeNull();
    seedStorage({ [KEY_FILES]: '{"a":1}' });
    expect(await loadFileList()).toEqual([]);
  });

  it('keeps every prospectData_ key through sign-out, the Columns choice included', async () => {
    await saveImportedFile('a.xlsx', makeProspects(1), []);
    await saveColumns(['agency', 'city']);
    seedStorage({ transient_key: 'x' });
    await clearForSignOut();
    expect(storedKeys()).toEqual(
      [KEY_COLUMNS, KEY_FILES, KEY_SELECTED, rowsKey('a.xlsx')].sort(),
    );
  });
});
