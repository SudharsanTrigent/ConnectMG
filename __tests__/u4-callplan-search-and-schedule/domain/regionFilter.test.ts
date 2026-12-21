import {
  MSG_RADIUS,
  checkRadius,
  defaultFilterOptions,
  parseRadius,
  statusValue,
  toSearchFilter,
  toggleStatus,
  withCentre,
} from '../../../src/domain/regionFilter';

describe('region filter', () => {
  it('starts with the Figma defaults', () => {
    expect(defaultFilterOptions()).toEqual({
      statuses: { active: true, suspended: true, cancelled: false },
      assignedToMe: true,
      radius: 400,
      maxAgents: 200,
    });
  });

  it('refuses a radius of 9 and 1001 and accepts the limits', () => {
    [9, 1001, 10.5, NaN].forEach(value => {
      const result = checkRadius(value);
      expect(result.ok).toBe(false);
      if (!result.ok && result.failure.kind === 'invalid') {
        expect(result.failure.message).toBe(MSG_RADIUS);
      }
    });
    expect(checkRadius(10).ok).toBe(true);
    expect(checkRadius(1000).ok).toBe(true);
  });

  it('reads typed radius text', () => {
    expect(parseRadius(' 250 ')).toEqual({ ok: true, value: 250 });
    expect(parseRadius('').ok).toBe(false);
    expect(parseRadius('12a').ok).toBe(false);
    expect(parseRadius('5000').ok).toBe(false);
  });

  it('keeps the last status on', () => {
    const only = { active: true, suspended: false, cancelled: false };
    expect(toggleStatus(only, 'active')).toBe(only);
    const two = { active: true, suspended: true, cancelled: false };
    expect(toggleStatus(two, 'active')).toEqual({
      active: false,
      suspended: true,
      cancelled: false,
    });
  });

  it('builds the status parameter for every combination', () => {
    const cases: [boolean, boolean, boolean, string | null][] = [
      [true, false, false, 'A'],
      [false, true, false, 'S'],
      [false, false, true, 'C'],
      [true, true, false, 'A::S'],
      [true, false, true, 'A::C'],
      [false, true, true, 'S::C'],
      [true, true, true, null],
    ];
    cases.forEach(([active, suspended, cancelled, expected]) => {
      expect(statusValue({ active, suspended, cancelled })).toBe(expected);
    });
  });

  it('turns a filter into the search filter of Agents', () => {
    const filter = withCentre(
      defaultFilterOptions(),
      { latitude: 1, longitude: 2 },
      'A Place',
    );
    expect(filter.centreName).toBe('A Place');
    expect(toSearchFilter(filter)).toEqual({
      centre: { latitude: 1, longitude: 2 },
      radius: 400,
      statuses: ['A', 'S'],
      assignedToMe: true,
      maxAgents: 200,
    });
    expect(
      withCentre(defaultFilterOptions(), { latitude: 1, longitude: 2 }),
    ).not.toHaveProperty('centreName');
  });
});
