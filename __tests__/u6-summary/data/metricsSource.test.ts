import {
  buildAgentProductionCall,
  parseAgentProduction,
} from '../../../src/data/metricsSource';
import {
  MALFORMED_BODY,
  R8_PRODUCTION,
  R8_PRODUCTION_EMPTY,
} from '../fixtures';

describe('agent production source', () => {
  it('builds the reports call with the agent number as the office', () => {
    const call = buildAgentProductionCall('FL', '900101', '202611');
    expect(call.table).toBe('mobile_mktg_store');
    expect(call.path).toBe('/reports/');
    expect(call.form).toEqual({
      Report: 'Marketing',
      Table: 'mobile_mktg_store',
      RptDate: '202611',
      State: 'FL',
      Office: '900101',
    });
  });

  it('maps three periods from one answer', () => {
    const production = parseAgentProduction(R8_PRODUCTION, '202611');
    expect(production?.reportMonth).toBe('202611');
    expect(production?.monthly.newBusinessApps.display).toBe('4');
    expect(production?.ytd.newBusinessApps.display).toBe('40');
    expect(production?.itd.newBusinessApps.display).toBe('400');
    expect(production?.monthly.lossRatio.display).toBe('10%');
  });

  it('gives null for the empty answer', () => {
    expect(parseAgentProduction(R8_PRODUCTION_EMPTY, '202611')).toBeNull();
  });

  it('throws on a malformed body', () => {
    expect(() => parseAgentProduction(MALFORMED_BODY, '202611')).toThrow();
  });
});
