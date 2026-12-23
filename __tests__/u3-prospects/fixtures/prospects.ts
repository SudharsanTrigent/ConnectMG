import { FIELDS } from '../../../src/domain/prospects/types';
import type { Prospect } from '../../../src/domain/prospects/types';

export function makeProspect(overrides: Partial<Prospect> = {}): Prospect {
  const base = {} as Prospect;
  FIELDS.forEach(field => {
    base[field] = '';
  });
  return { ...base, ...overrides };
}

/** `count` invented prospects with distinct, zero-padded names. */
export function makeProspects(count: number): Prospect[] {
  return Array.from({ length: count }, (_, i) => {
    const n = String(i + 1).padStart(3, '0');
    return makeProspect({
      agency: `TEST Agency ${n}`,
      address: `${i + 1} Test Street`,
      city: `Testville ${n}`,
      state: 'TX',
      county: `Test County ${n}`,
      zip: String(70000 + i),
      rank: ['A', 'B', 'C', 'D'][i % 4],
      phone: `555 010 ${n}`,
      email: `test.${n}@example.test`,
    });
  });
}
