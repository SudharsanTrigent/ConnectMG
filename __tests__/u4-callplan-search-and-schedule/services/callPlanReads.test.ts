import {
  createCallPlanReads,
  weekStatusOf,
  weekStatusesOf,
} from '../../../src/domain/callPlanReads';
import { parseCallPlan } from '../../../src/data/callPlanSource';
import { NOW, R3_THREE_WEEKS } from '../fixtures';
import { byKey, gatewayOf, heldGateway, signedInSession } from '../helpers';

describe('call plan reads', () => {
  it('shares one call between two callers for the same range', async () => {
    const session = await signedInSession();
    const { gateway, requests } = gatewayOf(
      'development',
      byKey({ getCallPlan: R3_THREE_WEEKS }),
    );
    const reads = createCallPlanReads({ gateway, session, now: () => NOW });
    const range = reads.range();
    const [a, b] = await Promise.all([reads.read(range), reads.read(range)]);
    expect(requests.filter(r => r.key === 'getCallPlan')).toHaveLength(1);
    expect(a).toEqual(b);
    expect(a.ok && a.value).toHaveLength(4);
    // After the call ended, a new request makes a new call.
    await reads.read(range);
    expect(requests).toHaveLength(2);
    expect(requests[0].form.start_date).toBe('20261214');
    expect(requests[0].form.end_date).toBe('20270212');
  });

  it('drops an answer that arrives after a server switch', async () => {
    const session = await signedInSession();
    const { gateway, pending } = heldGateway('development');
    const reads = createCallPlanReads({ gateway, session, now: () => NOW });
    const first = reads.read(reads.range());
    await Promise.resolve();
    await session.switchServer('FL');
    pending[0].release(R3_THREE_WEEKS);
    const result = await first;
    expect(result.ok).toBe(false);
  });

  it('reads an out-of-range week once, Monday to Friday', async () => {
    const session = await signedInSession();
    const { gateway, requests } = gatewayOf(
      'development',
      byKey({ getCallPlan: [] }),
    );
    const reads = createCallPlanReads({ gateway, session, now: () => NOW });
    const week = await reads.readWeek('2026-12-07');
    expect(week).toEqual({ ok: true, value: [] });
    expect(requests).toHaveLength(1);
    expect(requests[0].form.start_date).toBe('20261207');
    expect(requests[0].form.end_date).toBe('20261211');
  });

  it('fails without a signed-in user and sends nothing', async () => {
    const session = await signedInSession();
    await session.signOut();
    const { gateway, requests } = gatewayOf('development', byKey({}));
    const reads = createCallPlanReads({ gateway, session, now: () => NOW });
    expect((await reads.read(reads.range())).ok).toBe(false);
    expect(requests).toHaveLength(0);
  });

  it('works out the status of each week from the visits', () => {
    const visits = parseCallPlan(R3_THREE_WEEKS);
    const range = { start: '2026-12-14', end: '2027-02-12' };
    const statuses = weekStatusesOf(range, visits, NOW);
    expect(statuses['2026-12-14']).toEqual({
      weekStart: '2026-12-14',
      hasPlan: true,
      plannedDays: ['MON', 'WED'],
      isPast: false,
    });
    expect(statuses['2026-12-28'].hasPlan).toBe(false);
    expect(statuses['2027-01-04'].plannedDays).toEqual(['FRI']);
    expect(weekStatusOf('2026-12-07', [], NOW).isPast).toBe(true);
  });
});
