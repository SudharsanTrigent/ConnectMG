import {
  buildGetCallPlanCall,
  buildUpdateVisitsCall,
  parseCallPlan,
} from '../../../src/data/callPlanSource';
import { createGateway } from '../../../src/data/gateway';
import { mockTransport } from '../../../src/data/mockTransport';
import {
  R3_EMPTY,
  R3_THREE_WEEKS,
  TEST_USERNAME,
  dayKey,
  visitRow,
} from '../fixtures';

describe('call plan source', () => {
  it('builds the getCallPlan form exactly', () => {
    expect(
      buildGetCallPlanCall('TX', TEST_USERNAME, '20261214', '20270212'),
    ).toEqual({
      serverCode: 'TX',
      path: '/callPlan/',
      action: 'getCallPlan',
      form: {
        action: 'getCallPlan',
        username: 'test.rep',
        start_date: '20261214',
        end_date: '20270212',
        include_cancelled_visits: 'N',
      },
    });
  });

  it('builds the updateVisits form exactly, with numbers kept as numbers', () => {
    const call = buildUpdateVisitsCall('FL', TEST_USERNAME, ['7001', 'v-2']);
    expect(call.action).toBe('updateVisits');
    expect(call.path).toBe('/callPlan/');
    expect(call.form.action).toBe('updateVisits');
    expect(call.form.username).toBe('test.rep');
    expect(JSON.parse(call.form.visits)).toEqual([
      { visit_id: 7001, visit_status: 'C' },
      { visit_id: 'v-2', visit_status: 'C' },
    ]);
  });

  it('maps visits and leaves a missing coordinate null', () => {
    const visits = parseCallPlan({
      [dayKey('2026-12-14')]: [
        visitRow('7001', '900101', { AgentLatitude: '', AgentLongitude: 'x' }),
        visitRow('7002', '900102', {
          AgentCurrentStatus: '',
          AgentStatus: 'S',
        }),
      ],
    });
    expect(visits).toHaveLength(2);
    expect(visits[0]).toMatchObject({
      visitId: '7001',
      date: '2026-12-14',
      day: 'MON',
      agentNumber: '900101',
      latitude: null,
      longitude: null,
      status: 'A',
    });
    expect(visits[0].hours).toHaveLength(7);
    expect(visits[0].hours[1]).toEqual({ open: '08:00', close: '17:00' });
    expect(visits[1].status).toBe('S');
  });

  it('drops weekend days, bad keys and rows with no agent number', () => {
    const visits = parseCallPlan({
      [dayKey('2026-12-19')]: [visitRow('1', '900101')],
      'not a date': [visitRow('2', '900102')],
      [dayKey('2026-12-15')]: [visitRow('3', ''), visitRow('4', '900104')],
      '20261216': [visitRow('5', '900105')],
    });
    expect(visits.map(v => v.visitId)).toEqual(['4', '5']);
  });

  it('reads the empty plan and refuses an unreadable answer', () => {
    expect(parseCallPlan(R3_EMPTY)).toEqual([]);
    expect(() => parseCallPlan('oops')).toThrow();
    expect(() => parseCallPlan([1])).toThrow();
  });

  it('reads the mock answer of the mock transport through the gateway', async () => {
    const gateway = createGateway({ buildKind: () => 'test' });
    const read = await gateway.send(
      buildGetCallPlanCall('TX', 'mock.rep', '20261214', '20270212'),
      parseCallPlan,
    );
    expect(read.ok).toBe(true);
    if (read.ok) {
      const dates = Array.from(new Set(read.value.map(v => v.date)));
      expect(dates).toEqual([
        '2026-12-14',
        '2026-12-16',
        '2026-12-21',
        '2026-12-23',
        '2026-12-28',
        '2026-12-30',
      ]);
    }
    const failing = await gateway.send(
      buildGetCallPlanCall('TX', 'mock-fail', '20261214', '20261218'),
      parseCallPlan,
    );
    expect(failing.ok).toBe(false);
    const empty = await gateway.send(
      buildGetCallPlanCall('TX', 'mock-empty', '20261214', '20261218'),
      parseCallPlan,
    );
    expect(empty).toEqual({ ok: true, value: [] });
  });

  it('passes the guard in a test build for updateVisits and is answered by the mock, as in a release build', async () => {
    const call = buildUpdateVisitsCall('TX', 'mock.rep', ['7001']);
    const sentInTest = await createGateway({ buildKind: () => 'test' }).send(
      call,
      () => undefined,
    );
    expect(sentInTest.ok).toBe(true);
    const failingInTest = await createGateway({
      buildKind: () => 'test',
    }).send(buildUpdateVisitsCall('TX', 'mock-fail', ['7001']), () => undefined);
    expect(failingInTest.ok).toBe(false);
    if (!failingInTest.ok) {
      expect(failingInTest.failure.kind).not.toBe('blockedByGuard');
    }
    const release = createGateway({
      buildKind: () => 'release',
      httpTransport: mockTransport,
    });
    expect((await release.send(call, () => undefined)).ok).toBe(true);
    const failing = await release.send(
      buildUpdateVisitsCall('TX', 'mock-fail', ['7001']),
      () => undefined,
    );
    expect(failing.ok).toBe(false);
  });

  it('keeps the same plan in a fixture of three weeks', () => {
    expect(parseCallPlan(R3_THREE_WEEKS)).toHaveLength(4);
  });
});
