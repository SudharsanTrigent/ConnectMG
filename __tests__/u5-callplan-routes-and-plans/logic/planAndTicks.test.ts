import { buildCreatePayload } from '../../../src/domain/createPlan';
import { stopsKeyOf } from '../../../src/domain/routePlanner';
import { emptyDays } from '../../../src/domain/scheduleRules';
import { canTickWeek, tickKeyOf, visitedLine } from '../../../src/domain/ticks';
import {
  AGENT_A,
  AGENT_B,
  AGENT_C,
  NEXT_WEEK,
  NOW,
  PAST_WEEK,
  plannedVisit,
  stop,
  WEEK,
} from '../fixtures';

describe('create payload', () => {
  const saved = stop('900001', 10.5, 20.5, { savedVisitId: '7001' });

  it('sends a saved visit by id and any other agent by number, in Monday to Friday order', () => {
    const days = emptyDays();
    days.WED = [AGENT_C];
    days.MON = [saved, AGENT_B];
    expect(buildCreatePayload(WEEK, days)).toEqual([
      { checkin_date: 20261214, visits: [{ id: 7001 }, { number: '900002' }] },
      { checkin_date: 20261216, visits: [{ number: '900003' }] },
    ]);
  });

  it('uses the route order when the day still matches and the rep order after a change', () => {
    const days = emptyDays();
    days.MON = [AGENT_A, AGENT_B];
    days.TUE = [AGENT_C];
    const routes = {
      MON: {
        stopsKey: stopsKeyOf(days.MON),
        orderedStops: [AGENT_B, AGENT_A],
      },
      // The rep changed Tuesday after this route was found.
      TUE: { stopsKey: '900009', orderedStops: [stop('900009', 1, 1)] },
    };
    const payload = buildCreatePayload(WEEK, days, routes);
    expect(payload[0].visits).toEqual([
      { number: '900002' },
      { number: '900001' },
    ]);
    expect(payload[1]).toEqual({
      checkin_date: 20261215,
      visits: [{ number: '900003' }],
    });
  });

  it('leaves out empty days and an agent with neither number nor visit id, and holds no names', () => {
    const days = emptyDays();
    days.FRI = [stop('', 1, 1), AGENT_A];
    const payload = buildCreatePayload(WEEK, days);
    expect(payload).toEqual([
      { checkin_date: 20261218, visits: [{ number: '900001' }] },
    ]);
    expect(JSON.stringify(payload)).not.toContain('TEST');
    expect(buildCreatePayload(WEEK, emptyDays())).toEqual([]);
  });
});

describe('ticks', () => {
  it('builds the tick key from the visit date as MM/dd/yyyy and the visit id', () => {
    expect(tickKeyOf({ date: '2026-12-22', visitId: 'TEST-0010' })).toBe(
      '12/22/2026TEST-0010',
    );
  });

  it('allows ticks in the current and later weeks and not in a past week', () => {
    expect(canTickWeek(PAST_WEEK, NOW)).toBe(false);
    expect(canTickWeek(WEEK, NOW)).toBe(true);
    expect(canTickWeek(NEXT_WEEK, NOW)).toBe(true);
  });

  it('counts the ticked visits of a day', () => {
    const visits = [
      plannedVisit('TEST-0001', '900101', '2026-12-14'),
      plannedVisit('TEST-0002', '900102', '2026-12-14'),
    ];
    expect(visitedLine(visits, new Set())).toBe('0 of 2 visited');
    expect(visitedLine(visits, new Set([tickKeyOf(visits[1])]))).toBe(
      '1 of 2 visited',
    );
  });
});
