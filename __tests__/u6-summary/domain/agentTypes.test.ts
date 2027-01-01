import {
  DEFAULT_NOTE_REASON,
  HOURS_GROUPS,
  INTERACTION_TYPES,
  NOTE_REASONS,
  RATER_OPTIONS,
  WEEKDAYS,
} from '../../../src/domain/agents';

describe('U6 agent types', () => {
  it('holds the Flutter note reasons and defaults to Marketing Call', () => {
    expect(NOTE_REASONS.map(reason => reason.code)).toEqual([
      'A',
      'B',
      'C',
      'E',
      'F',
      'G',
      'H',
      'I',
      'J',
    ]);
    const fallback = NOTE_REASONS.find(
      reason => reason.code === DEFAULT_NOTE_REASON,
    );
    expect(fallback?.text).toBe('Marketing Call');
  });

  it('maps each interaction type to its server subject, phone first', () => {
    expect(INTERACTION_TYPES.map(type => type.subject)).toEqual([
      'TELEPHONE CONTACT',
      'EMAIL CONTACT',
      'PERSONAL CONTACT (CSR)',
      'PERSONAL CONTACT (AGT)',
    ]);
    expect(INTERACTION_TYPES[0].id).toBe('phone');
  });

  it('lists the eleven raters ending with Other and None', () => {
    expect(RATER_OPTIONS).toHaveLength(11);
    expect(RATER_OPTIONS.slice(-2)).toEqual(['Other', 'None']);
    expect(RATER_OPTIONS[0]).toBe('ITC');
  });

  it('names the three hours groups and the five weekdays', () => {
    expect(HOURS_GROUPS).toEqual(['Mon-Fri', 'Sat', 'Sun']);
    expect(WEEKDAYS).toEqual(['mon', 'tues', 'wed', 'thur', 'fri']);
  });
});
