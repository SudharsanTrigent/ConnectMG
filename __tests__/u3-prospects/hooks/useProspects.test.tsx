import { UNREADABLE_ROWS_MESSAGE } from '../../../src/data/prospects/prospectStore';
import {
  emailLink,
  mapsLink,
  phoneLink,
} from '../../../src/domain/prospects/linkBuilder';
import { gatewayCalls } from '../fixtures/gatewaySpy';
import {
  BLANK_ROWS,
  BLANK_ROWS_CSV,
  HEADER_ONLY_ROWS,
  MISSING_COUNTY_CSV,
  NO_HEADER_ROWS,
  VALID_CSV,
  VALID_ROWS,
  bigRows,
  xlsxBase64,
} from '../fixtures/build';
import {
  asyncStorageControl,
  seedStorage,
} from '../../u1-app-skeleton/mocks/asyncStorage';
import {
  documentsControl,
  givePickerFile,
  pickerCancels,
} from '../mocks/documents';
import { networkCalls } from '../mocks/network';
import { mountProspects, unmountAll } from './harness';

afterEach(unmountAll);

const logged = (): string =>
  [console.warn, console.error, console.log]
    .flatMap(fn => (fn as jest.Mock).mock.calls)
    .map(call => call.join(' '))
    .join('\n');

describe('useProspects: opening the tab', () => {
  it('starts empty with the default view when nothing is stored', async () => {
    const { hook } = await mountProspects();
    expect(hook().opening).toBe(false);
    expect(hook().files).toEqual([]);
    expect(hook().selected).toBeNull();
    expect(hook().columns).toEqual([
      'agency',
      'rank',
      'city',
      'state',
      'county',
    ]);
    expect(hook().page.total).toBe(0);
  });

  it('selects the first file when none is selected, and nothing when the selected name is gone', async () => {
    seedStorage({ prospectData_files: '["a.csv","b.csv"]' });
    const first = await mountProspects();
    expect(first.hook().selected).toBe('a.csv');
    expect(first.hook().message).toBe(UNREADABLE_ROWS_MESSAGE);
    await unmountAll();
    seedStorage({ prospectData_selected: 'gone.csv' });
    const second = await mountProspects();
    expect(second.hook().selected).toBeNull();
    expect(second.hook().files).toEqual(['a.csv', 'b.csv']);
  });
});

describe('useProspects: import', () => {
  it('imports a valid csv file and shows page 1 of it', async () => {
    const { hook, importFile } = await mountProspects();
    await importFile('agents.csv', { text: VALID_CSV });
    expect(hook().files).toEqual(['agents.csv']);
    expect(hook().selected).toBe('agents.csv');
    expect(hook().rowCount).toBe(2);
    expect(hook().page.items[0].agency).toBe('TEST Alpha Agency');
    expect(hook().page.items[0].zip).toBe('02134');
    expect(hook().view).toMatchObject({
      searchText: '',
      sort: null,
      pageSize: 10,
      page: 1,
    });
    expect(hook().busy).toBe(false);
    expect(hook().message).toBeNull();
    expect(documentsControl.unlinked).toHaveLength(1);
  });

  it('imports xlsx files, skips blank rows and accepts a header-only file', async () => {
    const { hook, importFile } = await mountProspects();
    await importFile('full.xlsx', { base64: await xlsxBase64(VALID_ROWS) });
    expect(hook().rowCount).toBe(3);
    await importFile('blanks.xlsx', { base64: await xlsxBase64(BLANK_ROWS) });
    expect(hook().rowCount).toBe(2);
    await importFile('blanks.csv', { text: BLANK_ROWS_CSV });
    expect(hook().rowCount).toBe(2);
    await importFile('none.xlsx', {
      base64: await xlsxBase64(HEADER_ONLY_ROWS),
    });
    expect(hook().rowCount).toBe(0);
    expect(hook().selected).toBe('none.xlsx');
    expect(hook().files).toEqual([
      'full.xlsx',
      'blanks.xlsx',
      'blanks.csv',
      'none.xlsx',
    ]);
  });

  it('replaces a same-name file silently, keeps its place and resets the view', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('agents.csv', { text: VALID_CSV });
    await importFile('other.csv', { text: BLANK_ROWS_CSV });
    await run(async () => hook().setSearch('alpha'));
    expect(hook().view.searchText).toBe('alpha');
    await importFile('agents.csv', { text: BLANK_ROWS_CSV });
    expect(hook().files).toEqual(['agents.csv', 'other.csv']);
    expect(hook().selected).toBe('agents.csv');
    expect(hook().rowCount).toBe(2);
    expect(hook().view.searchText).toBe('');
    expect(hook().message).toBeNull();
  });

  it('does nothing when the picker is closed', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('agents.csv', { text: VALID_CSV });
    pickerCancels();
    await run(() => hook().browse());
    expect(hook().message).toBeNull();
    expect(hook().selected).toBe('agents.csv');
    expect(hook().busy).toBe(false);
  });

  it('shows each failure message, keeps the earlier file and clears the loading state', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('agents.csv', { text: VALID_CSV });

    await importFile('nocounty.csv', { text: MISSING_COUNTY_CSV });
    expect(hook().message).toBe(
      'Missing required column: County. Required columns are Agency, Address, City, State and County.',
    );
    await importFile('noheader.xlsx', {
      base64: await xlsxBase64(NO_HEADER_ROWS),
    });
    expect(hook().message).toBe(
      "This file's columns don't match the required format. The first row must name the columns.",
    );
    await importFile('notes.pdf', { text: 'x' });
    expect(hook().message).toBe('Only .xlsx and .csv files can be imported');
    await importFile('broken.xlsx', { base64: 'AAAA' });
    expect(hook().message).toBe('This file could not be read');

    givePickerFile('unreadable.csv', { text: 'x' });
    documentsControl.readFails = true;
    await run(() => hook().browse());
    expect(hook().message).toBe('This file could not be read');

    expect(hook().files).toEqual(['agents.csv']);
    expect(hook().selected).toBe('agents.csv');
    expect(hook().rowCount).toBe(2);
    expect(hook().busy).toBe(false);
    await run(async () => hook().dismissMessage());
    expect(hook().message).toBeNull();
  });

  it('reports a failed store write and does not add the file', async () => {
    const { hook, run } = await mountProspects();
    givePickerFile('agents.csv', { text: VALID_CSV });
    asyncStorageControl.failSet = true;
    await run(() => hook().browse());
    asyncStorageControl.failSet = false;
    expect(hook().message).toBe('Could not save to this tablet.');
    expect(hook().files).toEqual([]);
    expect(hook().busy).toBe(false);
  });

  it('ignores a second Browse Files while an import runs', async () => {
    const { hook, run } = await mountProspects();
    givePickerFile('agents.csv', { text: VALID_CSV });
    await run(() => Promise.all([hook().browse(), hook().browse()]));
    expect(documentsControl.pickCalls).toBe(1);
  });
});

describe('useProspects: pick and delete', () => {
  it('switches files and resets search, sort and page size', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('a.csv', { text: VALID_CSV });
    await importFile('b.csv', { text: BLANK_ROWS_CSV });
    await run(async () => {
      hook().setSearch('beta');
      hook().sortBy('agency');
      hook().setPageSize(25);
    });
    expect(hook().view).toMatchObject({ searchText: 'beta', pageSize: 25 });
    await run(() => hook().select('a.csv'));
    expect(hook().selected).toBe('a.csv');
    expect(hook().view).toMatchObject({
      searchText: '',
      sort: null,
      pageSize: 10,
      page: 1,
    });
    expect(hook().rowCount).toBe(2);
    await run(() => hook().select('missing.csv'));
    expect(hook().selected).toBe('a.csv');
  });

  it('selects the first remaining file after a delete, then the empty state after the last', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('a.csv', { text: VALID_CSV });
    await importFile('b.csv', { text: BLANK_ROWS_CSV });
    await run(() => hook().removeSelected());
    expect(hook().files).toEqual(['a.csv']);
    expect(hook().selected).toBe('a.csv');
    await run(() => hook().removeSelected());
    expect(hook().files).toEqual([]);
    expect(hook().selected).toBeNull();
    expect(hook().page.items).toEqual([]);
    await run(() => hook().removeSelected());
    expect(hook().message).toBeNull();
  });

  it('keeps a file with unreadable rows selectable and deletable, with its message', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('a.csv', { text: VALID_CSV });
    await importFile('b.csv', { text: BLANK_ROWS_CSV });
    seedStorage({ 'prospectData_b.csv': '{broken' });
    await run(() => hook().select('a.csv'));
    await run(() => hook().select('b.csv'));
    expect(hook().message).toBe(UNREADABLE_ROWS_MESSAGE);
    expect(hook().selected).toBe('b.csv');
    expect(hook().page.items).toEqual([]);
    await run(() => hook().removeSelected());
    expect(hook().files).toEqual(['a.csv']);
    expect(hook().message).toBeNull();
  });

  it('keeps the file when a delete cannot be saved', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('a.csv', { text: VALID_CSV });
    asyncStorageControl.failSet = true;
    await run(() => hook().removeSelected());
    asyncStorageControl.failSet = false;
    expect(hook().files).toEqual(['a.csv']);
    expect(hook().message).toBe('Could not save to this tablet.');
  });
});

describe('useProspects: table state', () => {
  it('cycles the sort, ignores a sort tap with fewer than 2 rows and saves the Columns choice', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('none.xlsx', {
      base64: await xlsxBase64(HEADER_ONLY_ROWS),
    });
    await run(async () => hook().sortBy('agency'));
    expect(hook().view.sort).toBeNull();
    expect(hook().sortActive).toBe(false);

    await importFile('agents.csv', { text: VALID_CSV });
    await run(async () => hook().sortBy('agency'));
    expect(hook().view.sort).toEqual({ column: 'agency', direction: 'asc' });
    await run(async () => hook().sortBy('agency'));
    expect(hook().view.sort?.direction).toBe('desc');
    expect(hook().page.items[0].agency).toBe('TEST Beta Agency');
    await run(async () => hook().sortBy('agency'));
    expect(hook().view.sort).toBeNull();

    await run(async () => hook().setColumns(['city', 'zip']));
    expect(hook().columns).toEqual(['agency', 'city', 'zip']);
    const second = await mountProspects();
    expect(second.hook().columns).toEqual(['agency', 'city', 'zip']);
  });

  it('keeps the page inside its range', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('big.xlsx', { base64: await xlsxBase64(bigRows(30)) });
    expect(hook().page.pages).toBe(3);
    await run(async () => hook().setPage(2));
    expect(hook().page.page).toBe(2);
    await run(async () => hook().setPage(99));
    expect(hook().page.page).toBe(3);
    await run(async () => hook().setPageSize('all'));
    expect(hook().page).toMatchObject({ pages: 1, page: 1 });
    expect(hook().page.items).toHaveLength(30);
  });
});

describe('Prospects privacy and the no-network rule', () => {
  it('logs no file name, header or cell value for any failure', async () => {
    const { importFile } = await mountProspects();
    await importFile('secret-name.csv', { text: MISSING_COUNTY_CSV });
    await importFile('secret-notes.pdf', { text: 'x' });
    await importFile('secret-ok.csv', { text: VALID_CSV });
    const text = logged();
    expect(text).toContain('prospects.importFailed kind=invalid');
    expect(text).toContain('prospects.importFailed kind=notAllowed');
    ['secret', 'TEST', 'Agency', 'County', '.csv', '.pdf'].forEach(word =>
      expect(text).not.toContain(word),
    );
  });

  it('runs import, browse, search, sort and the detail links with no network call and no gateway use', async () => {
    const { hook, run, importFile } = await mountProspects();
    await importFile('big.xlsx', { base64: await xlsxBase64(bigRows(1000)) });
    expect(hook().rowCount).toBe(1000);
    expect(hook().page.pages).toBe(100);

    await run(async () => hook().setSearch('Agency 05'));
    expect(hook().page.total).toBe(100);
    await run(async () => hook().sortBy('city'));
    await run(async () => hook().setPage(3));
    expect(hook().page.page).toBe(3);
    const row = hook().page.items[0];
    expect(mapsLink(row)).toContain('https://www.google.com/maps/search/');
    expect(phoneLink(row)).toMatch(/^tel:\d+$/);
    expect(emailLink(row)).toMatch(/^mailto:/);

    expect(networkCalls).toEqual([]);
    expect(documentsControl.blobFetchCalls).toBe(0);
    expect(gatewayCalls()).toBe(0);
  });
});
