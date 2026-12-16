import { createGateway } from '../../../src/data/gateway';
import {
  buildRepStatsCall,
  buildVisitStatsCall,
  parseRepStats,
  parseVisitCount,
} from '../../../src/data/metricsSource';
import {
  R4_NORMAL,
  R4_TEXT,
  R8_EMPTY,
  R8_NORMAL,
  TEST_USERNAME,
  scriptedTransport,
} from '../fixtures';

describe('metrics call forms', () => {
  it('builds the R8 form with the previous month, the server code and a lower-case rep', () => {
    const call = buildRepStatsCall('FL', TEST_USERNAME, '202611');
    expect(call.path).toBe('/reports/');
    expect(call.table).toBe('mobile_mktg_rep');
    expect(call.form).toEqual({
      Report: 'Marketing',
      Table: 'mobile_mktg_rep',
      RptDate: '202611',
      State: 'FL',
      Rep: 'test.rep',
    });
    expect(call.form.location).toBeUndefined();
  });

  it('builds the R4 form with the dates and a lower-case username', () => {
    const call = buildVisitStatsCall(
      'TX',
      TEST_USERNAME,
      '20261213',
      '20261216',
    );
    expect(call.path).toBe('/callPlan/');
    expect(call.action).toBe('visitStats');
    expect(call.form).toEqual({
      action: 'visitStats',
      username: 'test.rep',
      start_date: '20261213',
      end_date: '20261216',
    });
  });

  it('passes the guard as reads in a development build', async () => {
    const { transport, requests } = scriptedTransport({
      mobile_mktg_rep: R8_NORMAL,
      visitStats: R4_NORMAL,
    });
    const gateway = createGateway({
      buildKind: () => 'development',
      httpTransport: transport,
    });
    const stats = await gateway.send(
      buildRepStatsCall('TX', TEST_USERNAME, '202611'),
      body => parseRepStats(body, '202611'),
    );
    const visits = await gateway.send(
      buildVisitStatsCall('TX', TEST_USERNAME, '20261201', '20261216'),
      parseVisitCount,
    );
    expect(stats.ok && visits.ok).toBe(true);
    expect(requests).toHaveLength(2);
  });
});

describe('answer mapping', () => {
  it('reads {"success": []} as the empty answer, not zeros', () => {
    expect(parseRepStats(R8_EMPTY, '202611')).toBeNull();
  });

  it('maps the header numbers and the three periods', () => {
    const stats = parseRepStats(R8_NORMAL, '202611');
    expect(stats).not.toBeNull();
    expect(stats?.reportMonth).toBe('202611');
    expect(stats?.agencyCount).toBe('12');
    expect(stats?.officeCount).toBe('15');
    expect(stats?.premiumVolume).toBe('100.2K');
    expect(stats?.monthly.newBusinessApps.display).toBe('20');
    expect(stats?.ytd.newBusinessApps.display).toBe('210');
    expect(stats?.itd.writtenPremium.display).toBe('900.0K');
  });

  it('uses the one PIF series for every period', () => {
    const stats = parseRepStats(R8_NORMAL, '202611');
    expect(stats?.monthly.inforcePolicyCount.display).toBe('340');
    expect(stats?.ytd.inforcePolicyCount).toEqual(
      stats?.monthly.inforcePolicyCount,
    );
    expect(stats?.itd.inforcePolicyCount).toEqual(
      stats?.monthly.inforcePolicyCount,
    );
  });

  it('computes the loss ratio and the tones', () => {
    const stats = parseRepStats(R8_NORMAL, '202611');
    expect(stats?.monthly.lossRatio.display).toBe('40%');
    expect(stats?.monthly.lossRatio.tone).toBe('green');
    expect(stats?.ytd.lossRatio.display).toBe('60%');
    expect(stats?.ytd.lossRatio.tone).toBe('yellow');
    expect(stats?.monthly.requotes.tone).toBe('red');
    expect(stats?.monthly.newBusinessApps.tone).toBe('green');
  });

  it('shows Penetration as 0 with no tone', () => {
    const stats = parseRepStats(R8_NORMAL, '202611');
    expect(stats?.monthly.penetration).toEqual({
      value: 0,
      display: '0',
      tone: 'none',
    });
  });

  it('shows 0 for a field the answer does not carry and "0" counts when missing', () => {
    const stats = parseRepStats({ success: [{}] }, '202611');
    expect(stats?.agencyCount).toBe('0');
    expect(stats?.premiumVolume).toBe('0');
    expect(stats?.ytd.writtenPremium.display).toBe('0');
  });

  it('treats an odd answer as unreadable', () => {
    expect(() => parseRepStats({}, '202611')).toThrow();
    expect(() => parseRepStats({ success: ['x'] }, '202611')).toThrow();
    expect(() => parseRepStats(null, '202611')).toThrow();
  });

  it('reads a visit count as a number or text, and a non-whole value as unreadable', () => {
    expect(parseVisitCount(R4_NORMAL)).toBe(12);
    expect(parseVisitCount(R4_TEXT)).toBe(21);
    expect(() => parseVisitCount({ visits_completed: 'many' })).toThrow();
    expect(() => parseVisitCount({ visits_completed: 2.5 })).toThrow();
    expect(() => parseVisitCount({})).toThrow();
    expect(() => parseVisitCount('x')).toThrow();
  });
});
