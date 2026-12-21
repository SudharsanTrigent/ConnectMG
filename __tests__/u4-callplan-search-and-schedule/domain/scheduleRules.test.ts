import type { AgentSummary } from '../../../src/domain/agents';
import type { PlannedVisit } from '../../../src/domain/callPlan';
import {
  addAgent,
  daysFromVisits,
  dayOfAgent,
  emptyDays,
  mergeRead,
  moveDown,
  moveUp,
  removeAgent,
  scheduledNumbers,
  totalAgents,
} from '../../../src/domain/scheduleRules';
import { weekActions } from '../../../src/domain/weekActions';

const agent = (n: string, name = `TEST Agency ${n}`): AgentSummary => ({
  agentNumber: n,
  name,
  address: '1 Test Street',
  city: 'Testville',
  state: 'TX',
  zip: '00001',
  status: 'A',
  latitude: 10,
  longitude: 20,
});

const visit = (
  id: string,
  n: string,
  day: PlannedVisit['day'],
): PlannedVisit => ({
  visitId: id,
  date: '2026-12-14',
  day,
  agentNumber: n,
  agentName: `TEST Agency ${n}`,
  address: '1 Test Street',
  city: 'Testville',
  state: 'TX',
  zip: '00001',
  status: 'S',
  suspensionCode: '',
  marketingRep: '',
  latitude: null,
  longitude: null,
  hours: [],
});

describe('schedule rules', () => {
  it('refuses an agent already on a day, naming the day', () => {
    const first = addAgent(emptyDays(), 'TUE', agent('900001'));
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    const second = addAgent(first.value, 'FRI', agent('900001', 'TEST One'));
    expect(second.ok).toBe(false);
    if (!second.ok && second.failure.kind === 'notAllowed') {
      expect(second.failure.reason).toBe(
        'TEST One is already scheduled on Tuesday',
      );
    }
    expect(dayOfAgent(first.value, '900001')).toBe('TUE');
    expect(totalAgents(first.value)).toBe(1);
  });

  it('moves an agent up and down and ignores a move past either end', () => {
    let days = emptyDays();
    ['1', '2', '3'].forEach(n => {
      const added = addAgent(days, 'MON', agent(n));
      if (added.ok) {
        days = added.value;
      }
    });
    expect(moveUp(days, 'MON', 0)).toBe(days);
    expect(moveDown(days, 'MON', 2)).toBe(days);
    const up = moveUp(days, 'MON', 2);
    expect(up.MON.map(a => a.agentNumber)).toEqual(['1', '3', '2']);
    const down = moveDown(days, 'MON', 0);
    expect(down.MON.map(a => a.agentNumber)).toEqual(['2', '1', '3']);
    expect(days.MON.map(a => a.agentNumber)).toEqual(['1', '2', '3']);
  });

  it('removes an agent from a day only', () => {
    const added = addAgent(emptyDays(), 'WED', agent('5'));
    if (!added.ok) {
      throw new Error('add failed');
    }
    expect(removeAgent(added.value, 'WED', '5').WED).toEqual([]);
    expect(scheduledNumbers(added.value)).toEqual(['5']);
  });

  it('places saved visits on their days with the visit id', () => {
    const days = daysFromVisits([
      visit('v1', '1', 'MON'),
      visit('v2', '2', 'MON'),
      visit('v3', '1', 'TUE'),
    ]);
    expect(days.MON.map(a => a.savedVisitId)).toEqual(['v1', 'v2']);
    expect(days.TUE).toEqual([]);
    expect(days.MON[0].status).toBe('S');
  });

  it('merges a read: the server replaces saved entries and tablet-only entries stay', () => {
    const held = emptyDays();
    held.MON = [{ ...agent('1'), savedVisitId: 'old' }, { ...agent('9') }];
    held.TUE = [{ ...agent('2') }];
    const read = emptyDays();
    read.MON = [{ ...agent('3'), savedVisitId: 'v3' }];
    read.WED = [{ ...agent('2'), savedVisitId: 'v2' }];
    const merged = mergeRead(held, read);
    expect(merged.MON.map(a => a.agentNumber)).toEqual(['3', '9']);
    // agent 2 is now saved on Wednesday, so the tablet-only copy on Tuesday is dropped.
    expect(merged.TUE).toEqual([]);
    expect(merged.WED.map(a => a.agentNumber)).toEqual(['2']);
    // agent 1 was cancelled on the server and disappears.
    expect(scheduledNumbers(merged)).not.toContain('1');
  });

  it('offers the right actions for each week status', () => {
    const base = { weekStart: '2026-12-14', plannedDays: [] as never[] };
    expect(weekActions(null)).toMatchObject({ create: false, edit: false });
    expect(
      weekActions({ ...base, hasPlan: false, isPast: false }),
    ).toMatchObject({ create: true, edit: false, work: false });
    expect(
      weekActions({ ...base, hasPlan: true, isPast: false }),
    ).toMatchObject({ create: false, edit: true, work: true });
    expect(weekActions({ ...base, hasPlan: true, isPast: true })).toMatchObject(
      { create: false, edit: false, work: true },
    );
    const none = weekActions({ ...base, hasPlan: false, isPast: true });
    expect(none).toMatchObject({ create: false, edit: false, work: false });
    expect(none.note).toBe('Nothing was planned that week');
  });
});
