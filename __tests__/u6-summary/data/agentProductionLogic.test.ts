import { parseAgentProduction } from '../../../src/data/metricsSource';
import {
  formatProductionPremiumItd,
  productionPenetration,
} from '../../../src/domain/statsFormat';

const row = (nbc: number, wp: number, il: number, ep: number, pif: number) => ({
  NBC_MTD: nbc,
  NBC_YTD: nbc * 10,
  NBC_ITD: nbc * 100,
  WP_ITD: wp,
  IL_ITD: il,
  EP_ITD: ep,
  PIF_MTD: pif,
});

describe('agent production, Flutter business logic', () => {
  it('adds every row of the answer, not just the first', () => {
    const body = {
      success: [row(1, 1000000, 90, 100, 5), row(2, 1320000, 95, 100, 8)],
    };
    const p = parseAgentProduction(body, '202611');
    expect(p?.itd.newBusinessApps.display).toBe('300');
    expect(p?.itd.writtenPremium.display).toBe('2.32M');
    expect(p?.itd.lossRatio.display).toBe('92%');
    expect(p?.itd.inforcePolicyCount.display).toBe('13');
    expect(p?.monthly.inforcePolicyCount.display).toBe('13');
    expect(p?.itd.requotes.display).toBe('0');
  });
  it('formats ITD written premium like Flutter', () => {
    expect(formatProductionPremiumItd(2320000)).toBe('2.32M');
    expect(formatProductionPremiumItd(25000)).toBe('25K');
    expect(formatProductionPremiumItd(2500)).toBe('2.5K');
    expect(formatProductionPremiumItd(0.00001)).toBe('0');
  });
  it('works penetration from monthly new business and the premium volume', () => {
    expect(productionPenetration(30.00001, '300').display).toBe('10%');
    expect(productionPenetration(30, null).display).toBe('?');
    expect(productionPenetration(30, '0').display).toBe('?');
    expect(productionPenetration(0.00001, '300').display).toBe('0%');
  });
});
