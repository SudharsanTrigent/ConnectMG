import { createGateway } from '../../../src/data/gateway';
import {
  buildAgentAccessCall,
  buildLocationSearchCall,
  buildNameSearchCall,
  dateOrNull,
  parseAgentAccessRow,
  parseAgentRecord,
  parseAgentRows,
  textOf,
} from '../../../src/data/agentsSource';
import {
  MOCK_AGENT_RECORD,
  MOCK_AGENT_ROWS,
  R56_NORMAL,
  agentRow,
  scriptedTransport,
} from '../fixtures';

describe('agent call forms', () => {
  it('builds the R5 form with location, num_agents and radius only', () => {
    const call = buildLocationSearchCall(
      'TX',
      { latitude: 10.5, longitude: -20.25 },
      8,
      0.155343,
    );
    expect(call.path).toBe('/agentSearch/');
    expect(call.action).toBe('locationSearch');
    expect(call.form).toEqual({
      location: '10.5::-20.25',
      num_agents: '8',
      radius: '0.155343',
    });
    expect(call.form.mkt_rep).toBeUndefined();
    expect(call.form.agent_current_status).toBeUndefined();
  });

  it('builds the check-out range form with 50 agents and the wider radius', () => {
    const call = buildLocationSearchCall(
      'FL',
      { latitude: 1, longitude: 2 },
      50,
      0.7456454,
    );
    expect(call.serverCode).toBe('FL');
    expect(call.form.num_agents).toBe('50');
    expect(call.form.radius).toBe('0.7456454');
  });

  it('builds the R6 form with the search text and the fixed fields', () => {
    const call = buildNameSearchCall('TX', 'Test Agency');
    expect(call.action).toBe('nameSearch');
    expect(call.form).toEqual({
      multi_field_search_value: 'Test Agency',
      multi_field_search_fields: 'agt_name::city',
      multi_field_search_sort_order: 'agent_status::agt_name',
      num_agents: '250',
    });
    expect(call.form.location).toBeUndefined();
  });

  it('builds the R7 form with the agent number and carries the abort signal', () => {
    const controller = new AbortController();
    const call = buildAgentAccessCall('TX', '900001', controller.signal);
    expect(call.path).toBe('/');
    expect(call.form).toEqual({
      action: 'agentAccess',
      agent_number: '900001',
    });
    expect(call.signal).toBe(controller.signal);
  });

  it('passes the guard as a read in a development build', async () => {
    const { transport, requests } = scriptedTransport({
      locationSearch: R56_NORMAL,
    });
    const gateway = createGateway({
      buildKind: () => 'development',
      httpTransport: transport,
    });
    const result = await gateway.send(
      buildLocationSearchCall('TX', { latitude: 1, longitude: 2 }, 8, 0.1),
      parseAgentRows,
    );
    expect(result.ok).toBe(true);
    expect(requests).toHaveLength(1);
  });
});

describe('answer mapping', () => {
  it('maps a search row to an agent summary', () => {
    const [first] = parseAgentRows({ agents: MOCK_AGENT_ROWS });
    expect(first).toEqual({
      agentNumber: '900001',
      name: 'TEST Agency One',
      address: '1 Test Street',
      city: 'Testville',
      state: 'TX',
      zip: '00001',
      status: 'A',
      latitude: 10.5,
      longitude: 20.5,
    });
  });

  it('joins the second name, address and zip parts and keeps the visit id', () => {
    const [row] = parseAgentRows({
      agents: [
        agentRow('900003', {
          agent_name2: 'Branch',
          agent_address2: 'Suite 4',
          agent_zip2: '1234',
          visit_id: 'v-9',
        }),
      ],
    });
    expect(row.name).toBe('TEST Agency 900003 Branch');
    expect(row.address).toBe('1 Test Street Suite 4');
    expect(row.zip).toBe('00001-1234');
    expect(row.visitId).toBe('v-9');
  });

  it('maps missing fields to empty values and missing coordinates to null, never null text', () => {
    const [row] = parseAgentRows({
      agents: [{ agent_number: 900004, agent_name1: null, lat: '', long: 'x' }],
    });
    expect(row.agentNumber).toBe('900004');
    expect(row.name).toBe('');
    expect(row.city).toBe('');
    expect(row.latitude).toBeNull();
    expect(row.longitude).toBeNull();
    expect(row.status).toBe('C');
    expect(JSON.stringify(row)).not.toMatch(/null"|undefined/);
  });

  it('reads an answer with no agents as an empty list and an odd shape as unreadable', () => {
    expect(parseAgentRows({ agents: [] })).toEqual([]);
    expect(() => parseAgentRows({})).toThrow();
    expect(() => parseAgentRows('text')).toThrow();
  });

  it('maps the agent access answer to one result row for a number search', () => {
    expect(parseAgentAccessRow(MOCK_AGENT_RECORD)).toEqual([
      expect.objectContaining({
        agentNumber: '900001',
        name: 'TEST Agency One',
        city: 'Testville',
        state: 'TX',
        status: 'A',
        latitude: 10.5,
      }),
    ]);
    expect(parseAgentAccessRow({})).toEqual([]);
    expect(() => parseAgentAccessRow([])).toThrow();
  });

  it('maps the agent record: dates, hours, lists and flags', () => {
    const record = parseAgentRecord({
      ...MOCK_AGENT_RECORD,
      AGENT_SUSP_DATE: '00000000',
      AGENT_CONTRACT_DATE: '20240131',
      AGENT_CONTRACT_VERSION_NUM: '001',
      AGENT_MON_OPEN_TIME: '0900',
      AGENT_CHECKIN_ENABLED: 'Y',
      AGENT_PH_AREA: '555',
      AGENT_PH_NBR1: '010',
      AGENT_PH_NBR2: '0001',
      Contacts: [
        {
          AGENT_CONTACT_NAME: 'TEST Contact',
          AGENT_CONTACT_TITLE: 'Owner',
          AGENT_CONTACT_EMAIL: 'c@example.invalid',
        },
      ],
      AGENT_NOTES: [
        { NOTES_SUBJECT: 'Hi', NOTES_LINES: 'Line', NOTES_DATE: '99999999' },
      ],
      AGENT_COMPETITORS: [
        { COMPETITOR_COMPANY_NAME: 'TEST Co', IS_AGENT_ASSIGNED: 'YES' },
      ],
      Officers: ['TEST Officer'],
    });
    expect(record.suspensionDate).toBeNull();
    expect(record.contractDate).toBe('20240131');
    expect(record.contractVersion).toBe('001');
    expect(record.hours.monOpen).toBe('0900');
    expect(record.hours.satClose).toBe('');
    expect(record.checkInEnabled).toBe(true);
    expect(record.phone).toBe('555-010-0001');
    expect(record.contacts[0].name).toBe('TEST Contact');
    expect(record.notes[0].date).toBeNull();
    expect(record.competitors[0].assigned).toBe(true);
    expect(record.officers).toEqual(['TEST Officer']);
    expect(() => parseAgentRecord({})).toThrow();
  });

  it('turns no-date texts into null and plain values into text', () => {
    expect(dateOrNull('00000000')).toBeNull();
    expect(dateOrNull('99999999')).toBeNull();
    expect(dateOrNull('')).toBeNull();
    expect(dateOrNull('20250101')).toBe('20250101');
    expect(textOf(null)).toBe('');
    expect(textOf(5)).toBe('5');
  });
});
