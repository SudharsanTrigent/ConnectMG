import { createMetricsProvider } from '../../../src/domain/metricsProvider';
import { createSession } from '../../../src/domain/session';
import { R4_UNREADABLE, R8_EMPTY, R8_FAILING } from '../fixtures';
import {
  NORMAL_ANSWERS,
  metricsWith,
  scriptedGateway,
  signedInSession,
} from '../helpers';

describe('Metrics (C6)', () => {
  it('sends one reports call for all three periods, with the previous month', async () => {
    const { metrics, requests } = await metricsWith();
    const before = requests.length;
    const result = await metrics.repStats();
    expect(result.ok && result.value?.reportMonth).toBe('202611');
    const sent = requests.slice(before);
    expect(sent).toHaveLength(1);
    expect(sent[0].form).toEqual({
      Report: 'Marketing',
      Table: 'mobile_mktg_rep',
      RptDate: '202611',
      State: 'TX',
      Rep: 'test.rep',
    });
  });

  it('uses December of the year before in January', async () => {
    const { metrics, requests } = await metricsWith(
      NORMAL_ANSWERS,
      new Date(2026, 0, 10),
    );
    await metrics.repStats();
    const sent = requests.find(r => r.key === 'mobile_mktg_rep');
    expect(sent?.form.RptDate).toBe('202512');
  });

  it('returns null for the empty reports answer and a failure for a failing one', async () => {
    const empty = await metricsWith({
      ...NORMAL_ANSWERS,
      mobile_mktg_rep: R8_EMPTY,
    });
    expect(await empty.metrics.repStats()).toEqual({ ok: true, value: null });
    const failing = await metricsWith({
      ...NORMAL_ANSWERS,
      mobile_mktg_rep: R8_FAILING,
    });
    const result = await failing.metrics.repStats();
    expect(result.ok).toBe(false);
  });

  it('sends two visit stats calls with the week and month starts', async () => {
    const { metrics, requests } = await metricsWith();
    const before = requests.length;
    const counts = await metrics.visitCounts();
    const sent = requests.slice(before);
    expect(sent).toHaveLength(2);
    const starts = sent.map(r => r.form.start_date).sort();
    expect(starts).toEqual(['20261201', '20261213']);
    sent.forEach(r => expect(r.form.end_date).toBe('20261216'));
    expect(counts.week).toEqual({ ok: true, value: 12 });
    expect(counts.month).toEqual({ ok: true, value: 12 });
  });

  it('keeps one count when the other call fails, and never rejects', async () => {
    const session = await signedInSession();
    let call = 0;
    const gateway = {
      send: jest.fn(async (_call: unknown, parse: (b: unknown) => unknown) => {
        call += 1;
        if (call === 1) {
          return { ok: true as const, value: parse({ visits_completed: 5 }) };
        }
        throw new Error('boom');
      }),
    };
    const metrics = createMetricsProvider({
      gateway: gateway as never,
      session,
      now: () => new Date(2026, 11, 16),
    });
    const counts = await metrics.visitCounts();
    expect(counts.week).toEqual({ ok: true, value: 5 });
    expect(counts.month).toEqual({ ok: false, failure: { kind: 'network' } });
  });

  it('reads an unreadable visit count as a server failure for that call only', async () => {
    const { metrics } = await metricsWith({
      ...NORMAL_ANSWERS,
      visitStats: R4_UNREADABLE,
    });
    const counts = await metrics.visitCounts();
    expect(counts.week.ok).toBe(false);
    expect(counts.month.ok).toBe(false);
  });

  it('returns the two fixed goals with no call', async () => {
    const { metrics, requests } = await metricsWith();
    const before = requests.length;
    const goals = metrics.goals();
    expect(requests).toHaveLength(before);
    expect(goals.map(g => [g.id, g.title, g.badge, g.target])).toEqual([
      ['week', 'Visits this Week', 'This Week', 30],
      ['month', 'Visits this Month', 'This Month', 130],
    ]);
  });

  it('asks the rep to sign in again when no one is signed in, with no call', async () => {
    const { gateway, requests } = scriptedGateway();
    const metrics = createMetricsProvider({
      gateway,
      session: createSession(),
    });
    const stats = await metrics.repStats();
    const counts = await metrics.visitCounts();
    expect(stats.ok).toBe(false);
    expect(counts.week.ok).toBe(false);
    expect(requests).toHaveLength(0);
  });
});
