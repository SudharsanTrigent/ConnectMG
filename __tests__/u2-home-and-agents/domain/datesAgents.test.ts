import {
  isAgentNumberSearch,
  statusLabel,
  unreadableAnswer,
} from '../../../src/domain/agents';
import {
  asOfText,
  previousMonth,
  startOfMonth,
  startOfWeek,
  today,
} from '../../../src/domain/dates';

describe('date helpers', () => {
  it('gives the previous month as YYYYMM', () => {
    expect(previousMonth(new Date(2026, 11, 15))).toBe('202611');
    expect(previousMonth(new Date(2026, 2, 1))).toBe('202602');
  });

  it('rolls January back to December of the year before', () => {
    expect(previousMonth(new Date(2026, 0, 20))).toBe('202512');
  });

  it('starts the week on Sunday', () => {
    // Wednesday 2026-12-16
    expect(startOfWeek(new Date(2026, 11, 16))).toBe('20261213');
    // A Sunday is its own start
    expect(startOfWeek(new Date(2026, 11, 13))).toBe('20261213');
    // A Saturday
    expect(startOfWeek(new Date(2026, 11, 19))).toBe('20261213');
  });

  it('crosses a month boundary when the week starts in the month before', () => {
    // Thursday 2026-01-01 -> Sunday 2025-12-28
    expect(startOfWeek(new Date(2026, 0, 1))).toBe('20251228');
  });

  it('gives the month start and today', () => {
    expect(startOfMonth(new Date(2026, 11, 16))).toBe('20261201');
    expect(today(new Date(2026, 11, 6))).toBe('20261206');
  });

  it('writes the As of text', () => {
    expect(asOfText('202611')).toBe('As of 2026 Nov');
    expect(asOfText('202601')).toBe('As of 2026 Jan');
    expect(asOfText('202613')).toBe('');
  });
});

describe('agent helpers', () => {
  it('treats a whole number above 99999 as an agent number search', () => {
    expect(isAgentNumberSearch('100000')).toBe(true);
    expect(isAgentNumberSearch('  123456 ')).toBe(true);
  });

  it('treats other text as a name search', () => {
    expect(isAgentNumberSearch('99999')).toBe(false);
    expect(isAgentNumberSearch('12a456')).toBe(false);
    expect(isAgentNumberSearch('1234567.5')).toBe(false);
    expect(isAgentNumberSearch('Test Agency')).toBe(false);
  });

  it('spells out the status words', () => {
    expect(statusLabel('A')).toBe('Active');
    expect(statusLabel('S')).toBe('Suspended');
    expect(statusLabel('C')).toBe('Cancelled');
  });

  it('gives the unreadable answer failure', () => {
    expect(unreadableAnswer()).toEqual({
      ok: false,
      failure: {
        kind: 'server',
        status: 200,
        message: 'The server answer could not be read.',
      },
    });
  });
});
