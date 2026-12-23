/* eslint-disable no-script-url -- the tests feed javascript: text to the link builders on purpose */
import {
  emailLink,
  mapsLink,
  phoneLink,
} from '../../../src/domain/prospects/linkBuilder';
import { rankDisplay } from '../../../src/domain/prospects/rank';
import { makeProspect } from '../fixtures/prospects';

describe('maps link', () => {
  it('joins the non-blank address parts in order and encodes them', () => {
    const link = mapsLink(
      makeProspect({
        address: ' 1 Test St & Co? #5 ',
        city: 'Testville',
        state: '',
        zip: '02134',
        country: 'USA',
      }),
    );
    expect(link).toBe(
      'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent('1 Test St & Co? #5, Testville, 02134, USA'),
    );
    expect(link).not.toContain(' ');
    expect(link).not.toContain('#');
  });

  it('keeps line breaks and javascript text inside the encoded query', () => {
    const link = mapsLink(
      makeProspect({ address: 'javascript:alert(1)\nline two' }),
    ) as string;
    expect(
      link.startsWith('https://www.google.com/maps/search/?api=1&query='),
    ).toBe(true);
    expect(link).not.toContain('\n');
    expect(link.indexOf('javascript:')).toBe(-1);
  });

  it('is null when all five fields are blank', () => {
    expect(mapsLink(makeProspect({ address: ' ', note: 'x' }))).toBeNull();
  });
});

describe('phone link', () => {
  it('keeps digits and one leading plus only', () => {
    expect(phoneLink(makeProspect({ phone: '+1 (555) 010-0002' }))).toBe(
      'tel:+15550100002',
    );
    expect(phoneLink(makeProspect({ phone: '555 010 0001 ext. 5' }))).toBe(
      'tel:55501000015',
    );
    expect(phoneLink(makeProspect({ phone: '5#5*5,5;5' }))).toBe('tel:55555');
  });

  it('is disabled for a blank value or one with no digit', () => {
    expect(phoneLink(makeProspect({ phone: '' }))).toBeNull();
    expect(phoneLink(makeProspect({ phone: 'n/a' }))).toBeNull();
    expect(phoneLink(makeProspect({ phone: 'javascript:alert(1)' }))).toBe(
      'tel:1',
    );
  });
});

describe('email link', () => {
  it('encodes a valid address', () => {
    expect(emailLink(makeProspect({ email: ' test.one@example.test ' }))).toBe(
      `mailto:${encodeURIComponent('test.one@example.test')}`,
    );
  });

  it('refuses a value with no @, two @, a space, a line break or a control character', () => {
    [
      '',
      'nobody',
      'a@b@c',
      'a b@c.test',
      'a@c.test\nbcc:x@y.test',
      'a@c\u0007.test',
    ].forEach(email => {
      expect(emailLink(makeProspect({ email }))).toBeNull();
    });
  });

  it('never builds a link from javascript text', () => {
    const link = emailLink(
      makeProspect({ email: 'javascript:alert(1)@x.test' }),
    );
    expect(link === null || link.startsWith('mailto:')).toBe(true);
  });
});

describe('rank display', () => {
  it('shows A, B and C as a badge, ignoring case and edge spaces', () => {
    expect(rankDisplay(' a ')).toEqual({ kind: 'badge', letter: 'A' });
    expect(rankDisplay('B')).toEqual({ kind: 'badge', letter: 'B' });
    expect(rankDisplay('c')).toEqual({ kind: 'badge', letter: 'C' });
  });

  it('shows another value as text and a blank value as nothing', () => {
    expect(rankDisplay('High')).toEqual({ kind: 'text', text: 'High' });
    expect(rankDisplay('AB')).toEqual({ kind: 'text', text: 'AB' });
    expect(rankDisplay('  ')).toEqual({ kind: 'none' });
  });
});
