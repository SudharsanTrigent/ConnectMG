import { fromBase64, toBase64 } from '../../../src/core/base64';
import { readCopy } from '../../../src/data/prospects/fileReader';
import { READ_FAILED_MESSAGE } from '../../../src/data/prospects/filePickerPort';
import { documentsControl, givePickerFile } from '../mocks/documents';

describe('base64 decode', () => {
  it('reads back what toBase64 wrote, with and without padding', () => {
    ['', 'a', 'ab', 'abc', 'abcd', 'TEST Agency 12'].forEach(text => {
      const bytes = fromBase64(toBase64(text)) as Uint8Array;
      expect(Buffer.from(bytes).toString('utf8')).toBe(text);
    });
    expect(Array.from(fromBase64('AAH/gA') as Uint8Array)).toEqual([
      0, 1, 255, 128,
    ]);
    expect(fromBase64('AA H/\ngA==')).toEqual(fromBase64('AAH/gA'));
  });

  it('refuses text outside the base64 alphabet', () => {
    expect(fromBase64('ab$d')).toBeNull();
    expect(fromBase64('abcde')).toBeNull();
  });
});

describe('FileReader', () => {
  it('reads an xlsx copy as base64, decodes it and deletes the copy', async () => {
    const path = givePickerFile('a.xlsx', { base64: toBase64('PK-bytes') });
    const result = await readCopy(path, 'xlsx');
    expect(result.ok && result.value.kind).toBe('xlsx');
    expect(
      result.ok &&
        result.value.kind === 'xlsx' &&
        Buffer.from(result.value.bytes).toString('utf8'),
    ).toBe('PK-bytes');
    expect(documentsControl.readCalls).toEqual([{ path, encoding: 'base64' }]);
    expect(documentsControl.unlinked).toEqual([path]);
  });

  it('reads a csv copy as UTF-8 text and deletes the copy', async () => {
    const path = givePickerFile('a.csv', { text: 'Agency\nTEST' });
    const result = await readCopy(path, 'csv');
    expect(result).toEqual({
      ok: true,
      value: { kind: 'csv', text: 'Agency\nTEST' },
    });
    expect(documentsControl.readCalls[0].encoding).toBe('utf8');
    expect(documentsControl.unlinked).toEqual([path]);
  });

  it('fails with a plain message and still deletes the copy when the read fails', async () => {
    const path = givePickerFile('a.csv', { text: 'x' });
    documentsControl.readFails = true;
    const result = await readCopy(path, 'csv');
    expect(!result.ok && result.failure).toEqual({
      kind: 'invalid',
      message: READ_FAILED_MESSAGE,
    });
    expect(documentsControl.unlinked).toEqual([path]);
  });

  it('fails on bytes that are not base64 and survives a copy that cannot be deleted', async () => {
    const path = givePickerFile('a.xlsx', { base64: '%%%' });
    documentsControl.unlinkFails = true;
    const result = await readCopy(path, 'xlsx');
    expect(result.ok).toBe(false);
    expect(documentsControl.unlinked).toEqual([path]);
  });

  it('never calls the blob-util network functions', async () => {
    const path = givePickerFile('a.csv', { text: 'x' });
    await readCopy(path, 'csv');
    expect(documentsControl.blobFetchCalls).toBe(0);
  });
});
