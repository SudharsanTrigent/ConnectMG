import {
  buildCompetitorsChange,
  buildContactChange,
  buildContactDelete,
  buildEditChange,
  buildNoteChange,
  buildRaterChange,
  editValuesOf,
  nextFreeSlot,
  splitPhone,
} from '../../../src/domain/agentChange';
import { makeRecord } from '../fixtures';

describe('buildEditChange', () => {
  const record = makeRecord();

  it('returns null when nothing changed', () => {
    expect(buildEditChange(record, editValuesOf(record))).toBeNull();
  });

  it('sends only the changed field', () => {
    const values = { ...editValuesOf(record), email: ' new@test.invalid ' };
    expect(buildEditChange(record, values)).toEqual({
      email: 'new@test.invalid',
    });
  });

  it('sends all three phone parts when one changed', () => {
    const values = { ...editValuesOf(record), phone: '555-010-0999' };
    expect(buildEditChange(record, values)).toEqual({
      phoneArea: '555',
      phoneNumber1: '010',
      phoneNumber2: '0999',
    });
    expect(splitPhone('555')).toEqual(['555', '', '']);
  });

  it('sends premium digits and an empty premium as no digits', () => {
    const base = editValuesOf(record);
    expect(
      buildEditChange(record, { ...base, premiumVolume: '300,000' }),
    ).toEqual({ premiumVolume: '300000' });
    expect(buildEditChange(record, { ...base, premiumVolume: '' })).toEqual({
      premiumVolume: '',
    });
  });

  it('sends a changed hours group and an unticked group as empty times', () => {
    const base = editValuesOf(record);
    const changed = buildEditChange(record, {
      ...base,
      hours: {
        ...base.hours,
        'Mon-Fri': { enabled: true, open: '8:00 AM', close: '5:00 PM' },
      },
    });
    expect(changed).toEqual({
      hours: { 'Mon-Fri': { open: '8:00 AM', close: '5:00 PM' } },
    });
    const closed = buildEditChange(record, {
      ...base,
      hours: {
        ...base.hours,
        'Mon-Fri': { ...base.hours['Mon-Fri'], enabled: false },
      },
    });
    expect(closed).toEqual({ hours: { 'Mon-Fri': { open: '', close: '' } } });
  });
});

describe('rater, competitors and contacts', () => {
  const record = makeRecord();

  it('rater: unchanged gives no change', () => {
    expect(buildRaterChange(record, 'ITC')).toBeNull();
    expect(buildRaterChange(record, 'FSC')).toEqual({
      comparativeRater: 'FSC',
    });
    expect(
      buildRaterChange(makeRecord({ comparativeRater: '' }), 'None'),
    ).toBeNull();
  });

  it('competitors: same set gives no change, none ticked gives an empty list', () => {
    expect(buildCompetitorsChange(record, ['11'])).toBeNull();
    expect(buildCompetitorsChange(record, ['12', '11'])).toEqual({
      competitors: ['11', '12'],
    });
    expect(buildCompetitorsChange(record, [])).toEqual({ competitors: [] });
  });

  it('contact: changed values use the slot, unchanged gives null, delete empties', () => {
    expect(
      buildContactChange(record, 2, {
        name: 'TEST Ben',
        title: 'CSR',
        email: 'ben@test.invalid',
      }),
    ).toBeNull();
    expect(
      buildContactChange(record, 2, {
        name: 'TEST Bo',
        title: 'CSR',
        email: '',
      }),
    ).toEqual({
      contactSlot: { slot: 2, name: 'TEST Bo', title: 'CSR', email: '' },
    });
    expect(
      buildContactChange(record, 3, { name: '', title: '', email: '' }),
    ).toBeNull();
    expect(buildContactDelete(2)).toEqual({
      contactSlot: { slot: 2, name: '', title: '', email: '' },
    });
  });

  it('next free slot: the empty entry first, then the number after the last, else null', () => {
    expect(nextFreeSlot(record)).toBe(4);
    const used = makeRecord({
      contacts: [1, 2, 3].map(slot => ({
        slot,
        name: 'n',
        title: '',
        email: '',
      })),
    });
    expect(nextFreeSlot(used)).toBe(4);
    const full = makeRecord({
      contacts: [1, 2, 3, 4, 5].map(slot => ({
        slot,
        name: 'n',
        title: '',
        email: '',
      })),
    });
    expect(nextFreeSlot(full)).toBeNull();
  });

  it('note: empty text gives null, otherwise the subject is built', () => {
    expect(buildNoteChange('a', 'phone', 'I', '   ')).toBeNull();
    expect(buildNoteChange('a', 'email', 'A', ' hi ')).toEqual({
      note: { author: 'a', subject: 'EMAIL CONTACT - A', lines: 'hi' },
    });
  });
});
