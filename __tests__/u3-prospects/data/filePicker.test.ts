import {
  READ_FAILED_MESSAGE,
  WRONG_TYPE_MESSAGE,
  fileKindOf,
  pickSpreadsheet,
} from '../../../src/data/prospects/filePickerPort';
import {
  givePickerFile,
  pickerCancels,
  pickerCopyFails,
  pickerFails,
  pickerModule,
} from '../mocks/documents';

describe('FilePickerPort', () => {
  it('asks the picker for xlsx and csv files and returns the copy path and the name', async () => {
    const path = givePickerFile('agents.xlsx', { base64: '' });
    const result = await pickSpreadsheet();
    expect(result).toEqual({ ok: true, value: { path, name: 'agents.xlsx' } });
    expect(pickerModule.pick.mock.calls[0][0]).toMatchObject({
      type: expect.arrayContaining([
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv',
      ]),
      allowMultiSelection: false,
    });
    expect(pickerModule.keepLocalCopy.mock.calls[0][0]).toMatchObject({
      destination: 'cachesDirectory',
    });
  });

  it('returns null when the picker is closed without a choice', async () => {
    pickerCancels();
    expect(await pickSpreadsheet()).toEqual({ ok: true, value: null });
  });

  it('fails with a plain message when the picker errors or the copy fails', async () => {
    pickerFails();
    const picked = await pickSpreadsheet();
    expect(!picked.ok && picked.failure).toEqual({
      kind: 'invalid',
      message: READ_FAILED_MESSAGE,
    });
    pickerCopyFails('agents.xlsx');
    const copied = await pickSpreadsheet();
    expect(!copied.ok && copied.failure).toEqual({
      kind: 'invalid',
      message: READ_FAILED_MESSAGE,
    });
  });

  it('refuses another extension before copying it', async () => {
    givePickerFile('agents.pdf', { text: '' });
    const result = await pickSpreadsheet();
    expect(!result.ok && result.failure).toEqual({
      kind: 'notAllowed',
      reason: WRONG_TYPE_MESSAGE,
    });
    expect(pickerModule.keepLocalCopy).not.toHaveBeenCalled();
  });

  it('knows the two file kinds, ignoring case', () => {
    expect(fileKindOf('A.XLSX')).toBe('xlsx');
    expect(fileKindOf('a.csv ')).toBe('csv');
    expect(fileKindOf('a.xls')).toBeNull();
  });
});
