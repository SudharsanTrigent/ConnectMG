import React from 'react';
import { Linking } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';
import {
  saveColumns,
  saveImportedFile,
} from '../../../src/data/prospects/prospectStore';
import { ProspectsScreen } from '../../../src/presentation/screens/prospects/ProspectsScreen';
import {
  find,
  has,
  press,
  renderWithProviders,
  screenText,
  type,
} from '../../u1-app-skeleton/presentation/helpers';
import { storedValue } from '../../u1-app-skeleton/mocks/asyncStorage';
import {
  MISSING_COUNTY_CSV,
  VALID_CSV,
  VALID_ROWS,
  xlsxBase64,
} from '../fixtures/build';
import { makeProspect, makeProspects } from '../fixtures/prospects';
import { givePickerFile } from '../mocks/documents';
import { settle } from '../hooks/harness';

type Rendered = Awaited<ReturnType<typeof renderWithProviders>>;
const mounted: Rendered[] = [];

afterEach(async () => {
  await ReactTestRenderer.act(async () => {
    mounted.splice(0).forEach(r => r.renderer.unmount());
  });
  jest.restoreAllMocks();
});

async function renderScreen() {
  const rendered = await renderWithProviders(<ProspectsScreen />);
  mounted.push(rendered);
  await settle();
  return rendered.renderer;
}

function textOf(node: ReactTestInstance | undefined): string {
  if (!node) {
    return '';
  }
  return node
    .findAll(n => typeof n.type === 'string' && (n.type as string) === 'Text')
    .map(n => n.children.join(''))
    .join('');
}

async function tap(renderer: ReactTestRenderer.ReactTestRenderer, id: string) {
  await press(renderer, id);
  await settle();
}

async function typeText(
  renderer: ReactTestRenderer.ReactTestRenderer,
  id: string,
  text: string,
) {
  await type(renderer, id, text);
  await settle();
}

const agencyAt = (r: ReactTestRenderer.ReactTestRenderer, i: number) =>
  textOf(find(r, `cell-${i}-agency`));

describe('Prospects screen', () => {
  it('shows the empty state with Browse Files, then page 1 of an imported file', async () => {
    const r = await renderScreen();
    expect(screenText(r)).toContain('No prospects yet');
    expect(has(r, 'state-empty-action')).toBe(true);
    givePickerFile('agents.csv', { text: VALID_CSV });
    await tap(r, 'state-empty-action');
    expect(has(r, 'state-empty')).toBe(false);
    expect(agencyAt(r, 0)).toBe('TEST Alpha Agency');
    expect(textOf(find(r, 'result-count'))).toBe('Showing 2 results out of 2');
    expect(textOf(find(r, 'file-selector'))).toContain('agents.csv');
  });

  it('shows an import failure above the table, keeps the file and lets it be dismissed', async () => {
    await saveImportedFile('a.csv', makeProspects(3), []);
    const r = await renderScreen();
    givePickerFile('nocounty.csv', { text: MISSING_COUNTY_CSV });
    await tap(r, 'browse-files');
    expect(textOf(find(r, 'import-error-message'))).toMatch(
      /^Missing required column: County\./,
    );
    expect(agencyAt(r, 0)).toBe('TEST Agency 001');
    await tap(r, 'import-error-dismiss');
    expect(has(r, 'import-error-banner')).toBe(false);
  });

  it('switches files and clears the search and sort', async () => {
    await saveImportedFile('a.csv', makeProspects(3), []);
    await saveImportedFile(
      'b.xlsx',
      [makeProspect({ agency: 'TEST Only B' })],
      ['a.csv'],
    );
    const r = await renderScreen();
    expect(agencyAt(r, 0)).toBe('TEST Only B');
    await tap(r, 'file-selector');
    await tap(r, 'file-option-a.csv');
    expect(agencyAt(r, 0)).toBe('TEST Agency 001');
    await typeText(r, 'prospects-search-input', 'Agency 002');
    await tap(r, 'sort-agency');
    await tap(r, 'file-selector');
    await tap(r, 'file-option-b.xlsx');
    await tap(r, 'file-selector');
    await tap(r, 'file-option-a.csv');
    expect(find(r, 'prospects-search-input')?.props.value).toBe('');
    expect(textOf(find(r, 'sort-agency'))).toContain('↕');
  });

  it('asks before deleting, names the file, and then shows the next file', async () => {
    await saveImportedFile('a.csv', makeProspects(2), []);
    await saveImportedFile(
      'b.csv',
      [makeProspect({ agency: 'TEST Only B' })],
      ['a.csv'],
    );
    const r = await renderScreen();
    await tap(r, 'delete-file');
    expect(textOf(find(r, 'delete-confirm-text'))).toBe(
      'Delete b.csv from this tablet? Its prospects are removed.',
    );
    await tap(r, 'delete-cancel');
    expect(has(r, 'delete-confirm')).toBe(false);
    expect(storedValue('prospectData_b.csv')).toBeDefined();
    await tap(r, 'delete-file');
    await tap(r, 'delete-confirm-button');
    expect(storedValue('prospectData_b.csv')).toBeUndefined();
    expect(agencyAt(r, 0)).toBe('TEST Agency 001');
    await tap(r, 'delete-file');
    await tap(r, 'delete-confirm-button');
    expect(screenText(r)).toContain('No prospects yet');
  });

  it('searches from 3 characters and says so when nothing matches', async () => {
    await saveImportedFile('a.csv', makeProspects(12), []);
    const r = await renderScreen();
    await typeText(r, 'prospects-search-input', 'Ag');
    expect(textOf(find(r, 'result-count'))).toBe(
      'Showing 10 results out of 12',
    );
    await typeText(r, 'prospects-search-input', 'agency 011');
    expect(textOf(find(r, 'result-count'))).toBe('Showing 1 results out of 1');
    await typeText(r, 'prospects-search-input', 'zzzz');
    expect(screenText(r)).toContain('No prospects match your search');
    expect(find(r, 'prospects-search-input')?.props.value).toBe('zzzz');
    await tap(r, 'prospects-search-clear');
    expect(has(r, 'prospect-table')).toBe(true);
  });

  it('shows sort controls on shown sortable columns only, and cycles them', async () => {
    const rows = [
      makeProspect({ agency: 'TEST B', city: 'x', county: 'y' }),
      makeProspect({ agency: 'TEST A', city: 'x', county: 'y' }),
    ];
    await saveImportedFile('a.csv', rows, []);
    const r = await renderScreen();
    ['agency', 'city', 'county'].forEach(c =>
      expect(has(r, `sort-${c}`)).toBe(true),
    );
    ['zip', 'rank', 'state'].forEach(c =>
      expect(has(r, `sort-${c}`)).toBe(false),
    );
    await tap(r, 'sort-agency');
    expect(agencyAt(r, 0)).toBe('TEST A');
    expect(textOf(find(r, 'sort-agency'))).toContain('▲');
    await tap(r, 'sort-agency');
    expect(agencyAt(r, 0)).toBe('TEST B');
    expect(textOf(find(r, 'sort-agency'))).toContain('▼');
    await tap(r, 'sort-agency');
    expect(textOf(find(r, 'sort-agency'))).toContain('↕');
  });

  it('keeps a sort when its column is hidden and brings the control back', async () => {
    const rows = [
      makeProspect({ agency: 'TEST B', city: 'b' }),
      makeProspect({ agency: 'TEST A', city: 'a' }),
    ];
    await saveImportedFile('a.csv', rows, []);
    await saveColumns(['agency', 'city']);
    const r = await renderScreen();
    await tap(r, 'sort-city');
    expect(agencyAt(r, 0)).toBe('TEST A');
    await tap(r, 'columns-button');
    await tap(r, 'column-city');
    await tap(r, 'columns-close');
    expect(has(r, 'sort-city')).toBe(false);
    expect(agencyAt(r, 0)).toBe('TEST A');
    await tap(r, 'columns-button');
    await tap(r, 'column-city');
    await tap(r, 'columns-close');
    expect(textOf(find(r, 'sort-city'))).toContain('▲');
  });

  it('locks Agency in the Columns sheet and saves the choice', async () => {
    await saveImportedFile('a.csv', makeProspects(2), []);
    const r = await renderScreen();
    expect(
      ['agency', 'rank', 'city', 'state', 'county'].every(c =>
        has(r, `header-${c}`),
      ),
    ).toBe(true);
    await tap(r, 'columns-button');
    expect(find(r, 'column-agency')?.props.accessibilityState).toMatchObject({
      checked: true,
      disabled: true,
    });
    await tap(r, 'column-agency');
    expect(has(r, 'header-agency')).toBe(true);
    await tap(r, 'column-zip');
    await tap(r, 'column-rank');
    await tap(r, 'columns-close');
    expect(has(r, 'header-zip')).toBe(true);
    expect(has(r, 'header-rank')).toBe(false);
    expect(JSON.parse(storedValue('prospectData_columns') as string)).toEqual([
      'agency',
      'city',
      'state',
      'county',
      'zip',
    ]);
  });

  it('pages 30 rows by 10 into 3 pages and words the count', async () => {
    await saveImportedFile('a.csv', makeProspects(30), []);
    const r = await renderScreen();
    expect(textOf(find(r, 'page-label'))).toBe('Page 1 of 3');
    expect(textOf(find(r, 'result-count'))).toBe(
      'Showing 10 results out of 30',
    );
    await tap(r, 'page-next');
    await tap(r, 'page-next');
    expect(textOf(find(r, 'page-label'))).toBe('Page 3 of 3');
    expect(agencyAt(r, 0)).toBe('TEST Agency 021');
    await tap(r, 'page-size-25');
    expect(textOf(find(r, 'page-label'))).toBe('Page 1 of 2');
    expect(textOf(find(r, 'result-count'))).toBe(
      'Showing 25 results out of 30',
    );
    await tap(r, 'page-size-all');
    expect(has(r, 'page-controls')).toBe(false);
    expect(textOf(find(r, 'result-count'))).toBe('Showing all 30 results');
    expect(has(r, 'prospect-list-virtual')).toBe(true);
  });

  it('shows a rank badge for A, B and C and plain text for another value', async () => {
    const rows = ['a', 'B', 'c', 'High', ''].map((rank, i) =>
      makeProspect({ agency: `TEST ${i}`, rank }),
    );
    await saveImportedFile('a.csv', rows, []);
    const r = await renderScreen();
    expect(has(r, 'rank-badge-A')).toBe(true);
    expect(has(r, 'rank-badge-B')).toBe(true);
    expect(has(r, 'rank-badge-C')).toBe(true);
    expect(textOf(find(r, 'rank-text'))).toBe('High');
    expect(textOf(find(r, 'cell-4-rank'))).toBe('');
  });

  it('opens the detail sheet with dashes for blanks and buttons that follow the link rules', async () => {
    const rows = [
      makeProspect({
        agency: 'TEST Full',
        address: '1 Test St',
        city: 'Testville',
        phone: '555 010 0001',
        email: 'a@b.test',
      }),
      makeProspect({ agency: 'TEST Empty' }),
      makeProspect({
        agency: 'TEST Bad',
        phone: 'n/a',
        email: 'not an email',
        note: 'only note',
      }),
    ];
    await saveImportedFile('a.csv', rows, []);
    const r = await renderScreen();
    await tap(r, 'prospect-row-0');
    expect(textOf(find(r, 'detail-field-agency'))).toBe('TEST Full');
    expect(textOf(find(r, 'detail-field-zip'))).toBe('—');
    ['detail-maps', 'detail-phone', 'detail-email'].forEach(id =>
      expect(find(r, id)?.props.accessibilityState?.disabled === true).toBe(
        false,
      ),
    );
    await tap(r, 'detail-close');
    expect(has(r, 'detail-sheet')).toBe(false);
    await tap(r, 'prospect-row-1');
    ['detail-maps', 'detail-phone', 'detail-email'].forEach(id =>
      expect(find(r, id)?.props.accessibilityState?.disabled === true).toBe(
        true,
      ),
    );
    await tap(r, 'detail-close');
    await tap(r, 'prospect-row-2');
    expect(textOf(find(r, 'detail-field-note'))).toBe('only note');
    expect(find(r, 'detail-phone')?.props.accessibilityState.disabled).toBe(
      true,
    );
    expect(find(r, 'detail-email')?.props.accessibilityState.disabled).toBe(
      true,
    );
  });

  it('hands the maps, phone and email links to Linking, and says when maps cannot open', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await saveImportedFile(
      'a.csv',
      [
        makeProspect({
          agency: 'TEST Full',
          address: '1 Test St & Co',
          city: 'Testville',
          zip: '02134',
          phone: '+1 (555) 010-0002',
          email: 'a@b.test',
        }),
      ],
      [],
    );
    const r = await renderScreen();
    await tap(r, 'prospect-row-0');
    await tap(r, 'detail-maps');
    expect(open).toHaveBeenLastCalledWith(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        '1 Test St & Co, Testville, 02134',
      )}`,
    );
    await tap(r, 'detail-phone');
    expect(open).toHaveBeenLastCalledWith('tel:+15550100002');
    await tap(r, 'detail-email');
    expect(open).toHaveBeenLastCalledWith(
      `mailto:${encodeURIComponent('a@b.test')}`,
    );
    open.mockRejectedValueOnce(new Error('no app'));
    await tap(r, 'detail-maps');
    expect(textOf(find(r, 'detail-message'))).toBe(
      "Couldn't open maps on this tablet.",
    );
  });

  it('shows the file with no rows, and a file whose saved rows cannot be read', async () => {
    await saveImportedFile('a.xlsx', [], []);
    const empty = await renderScreen();
    expect(screenText(empty)).toContain('This file has no prospects');
    await ReactTestRenderer.act(async () => {
      mounted.splice(0).forEach(m => m.renderer.unmount());
    });
    const { default: storage } = jest.requireMock(
      '@react-native-async-storage/async-storage',
    );
    await storage.setItem('prospectData_a.xlsx', '{broken');
    const broken = await renderScreen();
    expect(textOf(find(broken, 'import-error-message'))).toBe(
      "This file's saved data could not be read. Import it again.",
    );
    expect(has(broken, 'delete-file')).toBe(true);
    expect(has(broken, 'prospect-table')).toBe(false);
  });

  it('imports an xlsx file through Browse Files and shows its rows', async () => {
    const r = await renderScreen();
    givePickerFile('book.xlsx', { base64: await xlsxBase64(VALID_ROWS) });
    await tap(r, 'state-empty-action');
    expect(agencyAt(r, 1)).toBe('TEST Beta Agency');
    expect(has(r, 'rank-badge-A')).toBe(true);
  });
});
