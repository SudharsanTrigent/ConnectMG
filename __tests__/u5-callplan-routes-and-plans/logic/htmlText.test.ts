import { decodeHtmlEntities } from '../../../src/core/htmlText';
import { parseCallPlan } from '../../../src/data/callPlanSource';
import { textOf } from '../../../src/data/agentsSource';

describe('decodeHtmlEntities', () => {
  it('decodes the ampersand in an agency name', () => {
    expect(decodeHtmlEntities('MOUTRAY &amp; ASSOCIATES INSURANCE')).toBe(
      'MOUTRAY & ASSOCIATES INSURANCE',
    );
  });

  it('decodes the other named, decimal and hex references', () => {
    expect(
      decodeHtmlEntities('&lt;b&gt; &quot;A&quot; &apos;B&#39; &#x26; &AMP;'),
    ).toBe('<b> "A" \'B\' & &');
  });

  it('decodes only once, so text is never decoded twice', () => {
    expect(decodeHtmlEntities('A &amp;amp; B')).toBe('A &amp; B');
    expect(decodeHtmlEntities('&amp;lt;')).toBe('&lt;');
  });

  it('leaves plain text, a lone ampersand and unknown or invalid references as written', () => {
    expect(decodeHtmlEntities('R&D Insurance')).toBe('R&D Insurance');
    expect(decodeHtmlEntities('A & B')).toBe('A & B');
    expect(decodeHtmlEntities('&unknown; &#0; &#xD800; &#99999999;')).toBe(
      '&unknown; &#0; &#xD800; &#99999999;',
    );
  });
});

describe('server text is decoded where it enters the app', () => {
  it('decodes agent search text', () => {
    expect(textOf('  MOUTRAY &amp; ASSOCIATES  ')).toBe('MOUTRAY & ASSOCIATES');
    expect(textOf(42)).toBe('42');
    expect(textOf(null)).toBe('');
  });

  it('decodes the agent name and address in a call plan read', () => {
    const [visit] = parseCallPlan({
      '12/14/2026': [
        {
          VisitId: 'TEST-0001',
          AgentNumber: '265300',
          AgentName: 'MOUTRAY &amp; ASSOCIATES',
          AgentAddress: '1 Main St &amp; 2nd Ave',
          AgentCity: 'ABILENE',
        },
      ],
    });
    expect(visit.agentName).toBe('MOUTRAY & ASSOCIATES');
    expect(visit.address).toBe('1 Main St & 2nd Ave');
  });
});
