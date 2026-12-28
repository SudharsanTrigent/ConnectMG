import {
  buildAgentUpdateCall,
  parseAgentRecord,
  parseUpdateAnswer,
  toServerTime,
} from '../../../src/data/agentsSource';
import { EDIT_SUCCESS, MALFORMED_BODY, R7_FULL } from '../fixtures';

const form = (change: Parameters<typeof buildAgentUpdateCall>[2]) =>
  buildAgentUpdateCall('TX', '900101', change).form;

describe('parseAgentRecord (U6 additions)', () => {
  it('maps the agency code', () => {
    expect(parseAgentRecord(R7_FULL).agencyCode).toBe('TESTGRP');
  });

  it('gives each contact its list position plus one and keeps the empty one', () => {
    const { contacts } = parseAgentRecord(R7_FULL);
    expect(contacts.map(c => c.slot)).toEqual([1, 2, 3, 4, 5]);
    expect(contacts[3]).toEqual({ slot: 4, name: '', title: '', email: '' });
  });

  it('keeps the slot of a later entry when an earlier one is not an object', () => {
    const { contacts } = parseAgentRecord({
      ...R7_FULL,
      Contacts: ['bad', { AGENT_CONTACT_NAME: 'TEST Zed' }],
    });
    expect(contacts).toHaveLength(1);
    expect(contacts[0].slot).toBe(2);
  });

  it('keeps fewer than five entries as sent', () => {
    const { contacts } = parseAgentRecord({
      ...R7_FULL,
      Contacts: [{ AGENT_CONTACT_NAME: 'TEST One' }],
    });
    expect(contacts.map(c => c.slot)).toEqual([1]);
  });

  it('reads a note date from NOTES_DATE or from the create date and time', () => {
    const { notes } = parseAgentRecord(R7_FULL);
    expect(notes[0].date).toBe('202612011530');
    expect(notes[1].date).toBe('20261202093000');
  });

  it('reads no date when neither field holds one', () => {
    const { notes } = parseAgentRecord({
      ...R7_FULL,
      AGENT_NOTES: [{ NOTES_SUBJECT: 'X', NOTES_DATE: '99999999' }],
    });
    expect(notes[0].date).toBeNull();
  });
});

describe('buildAgentUpdateCall', () => {
  it('always names the action and the agent', () => {
    const call = buildAgentUpdateCall('FL', '900101', {
      email: 'a@test.invalid',
    });
    expect(call.serverCode).toBe('FL');
    expect(call.action).toBe('agentUpdate');
    expect(call.form.action).toBe('agentUpdate');
    expect(call.form.agent_number).toBe('900101');
  });

  it('sends only the one field that changed', () => {
    expect(form({ email: ' new@test.invalid ' })).toEqual({
      action: 'agentUpdate',
      agent_number: '900101',
      agent_email_addr: 'new@test.invalid',
    });
  });

  it('pads the premium volume to 12 digits and sends zeros for an empty value', () => {
    expect(form({ premiumVolume: '1,250' }).agent_prem_volume).toBe(
      '000000001250',
    );
    expect(form({ premiumVolume: '' }).agent_prem_volume).toBe('000000000000');
  });

  it('splits the phone into three fields', () => {
    const fields = form({
      phoneArea: '555',
      phoneNumber1: '020',
      phoneNumber2: '0202',
    });
    expect(fields.agent_ph_area).toBe('555');
    expect(fields.agent_ph_nbr1).toBe('020');
    expect(fields.agent_ph_nbr2).toBe('0202');
  });

  it('converts hours to HHMM times 10000, and an empty time to 0', () => {
    const fields = form({
      hours: {
        'Mon-Fri': { open: '9:30 AM', close: '5:00 PM' },
        Sat: { open: '', close: '' },
      },
    });
    expect(fields.agent_mon_open_time).toBe('9300000');
    expect(fields.agent_fri_close_time).toBe('17000000');
    expect(fields.agent_thur_open_time).toBe('9300000');
    expect(fields.agent_sat_open_time).toBe('0');
    expect(fields.agent_sun_open_time).toBeUndefined();
    expect(toServerTime('12:00 AM')).toBe('0');
    expect(toServerTime('12:15 PM')).toBe('12150000');
    expect(toServerTime('nonsense')).toBe('0');
  });

  it('sends the competitor ids joined, or 0 for none', () => {
    expect(form({ competitors: ['11', '13'] }).competitors).toBe('11,13');
    expect(form({ competitors: [] }).competitors).toBe('0');
  });

  it('sends the rater text', () => {
    expect(form({ comparativeRater: 'None' }).agent_comparative_rater).toBe(
      'None',
    );
  });

  it('sends a contact by its slot, and empty values for a delete', () => {
    const update = form({
      contactSlot: {
        slot: 4,
        name: 'TEST D',
        title: 'Boss',
        email: 'd@t.test',
      },
    });
    expect(update.agent_contact_name4).toBe('TEST D');
    expect(update.agent_contact_title4).toBe('Boss');
    expect(update.agent_contact_email4).toBe('d@t.test');
    const removed = form({
      contactSlot: { slot: 2, name: '', title: '', email: '' },
    });
    expect(removed.agent_contact_name2).toBe('');
    expect(removed.agent_contact_email2).toBe('');
  });

  it('sends a note as one JSON value', () => {
    const fields = form({
      note: {
        author: 'Test.Rep',
        subject: 'TELEPHONE CONTACT - I',
        lines: 'TEST text',
      },
    });
    expect(JSON.parse(fields.new_contact)).toEqual({
      NOTES_AUTHOR: 'Test.Rep',
      NOTES_SUBJECT: 'TELEPHONE CONTACT - I',
      NOTES_LINES: 'TEST text',
    });
  });
});

describe('parseUpdateAnswer', () => {
  it('accepts an object answer', () => {
    expect(parseUpdateAnswer(EDIT_SUCCESS)).toBe(true);
  });

  it('throws on a body it cannot read', () => {
    expect(() => parseUpdateAnswer(MALFORMED_BODY)).toThrow();
  });
});
