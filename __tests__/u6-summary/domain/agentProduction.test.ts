import { createMetricsProvider } from '../../../src/domain/metricsProvider';
import { R8_FAILING } from '../../u2-home-and-agents/fixtures';
import {
  scriptedGateway,
  signedInSession,
} from '../../u2-home-and-agents/helpers';
import { R8_PRODUCTION, R8_PRODUCTION_EMPTY } from '../fixtures';

async function providerWith(answers: Record<string, unknown>, now: Date) {
  const session = await signedInSession();
  const { gateway, requests } = scriptedGateway(answers);
  const metrics = createMetricsProvider({ gateway, session, now: () => now });
  return { metrics, requests, session };
}

describe('C6 agentProduction', () => {
  it('sends one call for the agent on the selected server for the previous month', async () => {
    const { metrics, requests } = await providerWith(
      { mobile_mktg_store: R8_PRODUCTION },
      new Date(2026, 11, 16),
    );
    const result = await metrics.agentProduction('900101');
    expect(result.ok && result.value?.reportMonth).toBe('202611');
    expect(requests.filter(r => r.key === 'mobile_mktg_store')).toHaveLength(1);
    const sent = requests.find(r => r.key === 'mobile_mktg_store');
    expect(sent?.form).toEqual({
      Report: 'Marketing',
      Table: 'mobile_mktg_store',
      RptDate: '202611',
      State: 'TX',
      Office: '900101',
    });
    expect(sent?.serverCode).toBe('TX');
  });

  it('uses December of the year before in January', async () => {
    const { metrics, requests } = await providerWith(
      { mobile_mktg_store: R8_PRODUCTION },
      new Date(2026, 0, 10),
    );
    await metrics.agentProduction('900101');
    expect(
      requests.find(r => r.key === 'mobile_mktg_store')?.form.RptDate,
    ).toBe('202512');
  });

  it('returns null for the empty answer and a failure for a failing one', async () => {
    const empty = await providerWith(
      { mobile_mktg_store: R8_PRODUCTION_EMPTY },
      new Date(2026, 11, 16),
    );
    expect(await empty.metrics.agentProduction('900101')).toEqual({
      ok: true,
      value: null,
    });
    const failing = await providerWith(
      { mobile_mktg_store: R8_FAILING },
      new Date(2026, 11, 16),
    );
    expect((await failing.metrics.agentProduction('900101')).ok).toBe(false);
  });
});
