import { parseAgentRecord } from '../../../src/data/agentsSource';
import type { AgentNote } from '../../../src/domain/agents';
import {
  buildNoteSubject,
  displayTime,
  formatAvgNb,
  formatLimit,
  formatPhone,
  hoursRows,
  isDuplicateNote,
  parseNoteSubject,
  sortedNotes,
  toSummaryView,
} from '../../../src/domain/summaryView';
import { R7_FULL, makeRecord, r7WithNotes } from '../fixtures';

const note = (overrides: Partial<AgentNote>): AgentNote => ({
  subject: 'TELEPHONE CONTACT - I',
  lines: 'TEST text',
  date: '202612011530',
  createUser: 'TEST.REP',
  ...overrides,
});

describe('toSummaryView', () => {
  it('maps a full record', () => {
    const view = toSummaryView(parseAgentRecord(R7_FULL));
    expect(view.initial).toBe('T');
    expect(view.statusLabel).toBe('Active');
    expect(view.phone).toBe('555-010-0101');
    expect(view.marketingRep).toBe('TEST.REP.TWO');
    expect(view.hoursText).toBe('Mon-Fri: 9:30-5:00');
    expect(view.hoursList).toEqual(['Mon-Fri: 9:30-5:00']);
    expect(view.lastVisit).toEqual({ text: '12/01/2026', red: false });
    expect(view.avgNb).toEqual({ text: '250,000', red: false });
    expect(view.contract).toEqual({ text: 'Yes', red: false });
    expect(view.group).toBe('TESTGRP');
    expect(view.eAndO).toEqual({ text: '12/31/2027', red: false });
    expect(view.limitText).toBe('Limits: $1M');
    expect(view.rater).toBe('ITC');
    expect(view.competitors).toEqual(['TEST Rival One', 'TEST Rival Three']);
    expect(view.contacts.map(c => c.slot)).toEqual([1, 2, 3, 5]);
    expect(view.contacts[0].label).toBe('TEST Anna, Owner');
    expect(view.address).toBe('1 Test Street, Testville, TX 00001');
    expect(view.position).toEqual({ latitude: 10.5, longitude: 20.5 });
  });

  it('shows the red values', () => {
    const view = toSummaryView(
      makeRecord({
        lastVisitDate: null,
        premiumVolume: '000000000000',
        underwritingGrade: '002',
        eAndO: '999999',
        comparativeRater: '',
        latitude: 0,
        longitude: 0,
      }),
    );
    expect(view.lastVisit).toEqual({ text: 'N/A', red: true });
    expect(view.avgNb).toEqual({ text: 'Needs to be Updated!', red: true });
    expect(view.contract).toEqual({ text: 'NO', red: true });
    expect(view.eAndO).toEqual({ text: 'Missing!', red: true });
    expect(view.rater).toBe('None');
    expect(view.position).toBeNull();
  });

  it('formats phone, limit, hours and times', () => {
    expect(formatPhone('5550100101')).toBe('555-010-0101');
    expect(formatPhone(' odd ')).toBe('odd');
    expect(formatLimit('500000')).toBe('Limits: $500,000');
    expect(formatLimit('')).toBe('Limits: N/A');
    expect(formatLimit('2500000')).toBe('Limits: $2.5M');
    expect(formatAvgNb('')).toEqual({
      text: 'Needs to be Updated!',
      red: true,
    });
    expect(displayTime('09300000')).toBe('9:30 AM');
    expect(displayTime('17000000')).toBe('5:00 PM');
    expect(displayTime('00000000')).toBe('');
    expect(displayTime('99999999')).toBe('');
    const rows = hoursRows(makeRecord());
    expect(rows.map(row => row.enabled)).toEqual([true, false, false]);
  });

  it('shows hours 12-hour with no AM or PM, as Flutter _formatTime does', () => {
    const base = makeRecord();
    const view = toSummaryView(
      makeRecord({
        hours: {
          ...base.hours,
          monOpen: '23000000',
          monClose: '23300000',
          satOpen: '00150000',
          satClose: '12000000',
        },
      }),
    );
    // A stored 23:00 shows as 11:00, 00:15 as 12:15 and noon as 12:00.
    expect(view.hoursList).toEqual([
      'Mon-Fri: 11:00-11:30',
      'Sat: 12:15-12:00',
    ]);
    expect(view.hoursText).toBe('Mon-Fri: 11:00-11:30   Sat: 12:15-12:00');
    // The Edit dialog keeps its AM and PM times.
    expect(
      hoursRows(
        makeRecord({ hours: { ...base.hours, monOpen: '23000000' } }),
      )[0].open,
    ).toBe('11:00 PM');
  });

  it('shows N/A for the hours when every group is closed', () => {
    const base = makeRecord();
    const view = toSummaryView(
      makeRecord({
        hours: { ...base.hours, monOpen: '99999999', monClose: '99999999' },
      }),
    );
    expect(view.hoursText).toBe('N/A');
    expect(view.hoursList).toEqual([]);
  });
});

describe('notes', () => {
  it('parses the subject on the last separator', () => {
    expect(parseNoteSubject('TELEPHONE CONTACT - I')).toEqual({
      icon: 'phone',
      reason: 'Marketing Call',
    });
    expect(parseNoteSubject('PERSONAL CONTACT (AGT) - J').icon).toBe('owner');
    expect(parseNoteSubject('PERSONAL CONTACT (CSR) - A').icon).toBe('csr');
    expect(parseNoteSubject('EMAIL CONTACT - Z')).toEqual({
      icon: 'email',
      reason: 'Z',
    });
    expect(parseNoteSubject('Other - thing - I')).toEqual({
      icon: 'general',
      reason: 'Marketing Call',
    });
    expect(parseNoteSubject('Plain subject')).toEqual({
      icon: 'general',
      reason: 'Plain subject',
    });
  });

  it('shows the date and time, and the date alone when there is no time', () => {
    const [first] = sortedNotes([note({ date: '202612011530' })]);
    expect(first.dateText).toBe('12/01/2026 | 3:30 PM');
    const [day] = sortedNotes([note({ date: '20261201' })]);
    expect(day.dateText).toBe('12/01/2026');
    const [none] = sortedNotes([note({ date: null })]);
    expect(none.dateText).toBe('');
  });

  it('sorts newest first, undated last, ties in server order', () => {
    const sorted = sortedNotes([
      note({ lines: 'old', date: '202601010900' }),
      note({ lines: 'none', date: null }),
      note({ lines: 'new', date: '20261201' }),
      note({ lines: 'tie', date: '20261201' }),
    ]);
    expect(sorted.map(n => n.text)).toEqual(['new', 'tie', 'old', 'none']);
  });

  it('reads 344 notes from the record', () => {
    const record = parseAgentRecord(r7WithNotes(344));
    expect(sortedNotes(record.notes)).toHaveLength(344);
  });

  it('builds the subject and detects a retried note', () => {
    expect(buildNoteSubject('csr', 'I')).toBe('PERSONAL CONTACT (CSR) - I');
    const held = [note({ date: '202612020900', lines: 'Sent text' })];
    expect(
      isDuplicateNote(held, 'test.rep', 'TELEPHONE CONTACT - I', ' Sent text '),
    ).toBe(true);
    expect(
      isDuplicateNote(held, 'other', 'TELEPHONE CONTACT - I', 'Sent text'),
    ).toBe(false);
    expect(
      isDuplicateNote(held, 'test.rep', 'EMAIL CONTACT - I', 'Sent text'),
    ).toBe(false);
    expect(isDuplicateNote([], 'a', 'b', 'c')).toBe(false);
  });
});
