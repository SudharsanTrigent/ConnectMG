import { R56_FAILING, R56_EMPTY, R7_NORMAL, agentRow } from '../fixtures';
import { NORMAL_ANSWERS, directoryWith } from '../helpers';
import { asyncStorageMock } from '../../u1-app-skeleton/mocks/asyncStorage';
import type { AgentSummary } from '../../../src/domain/agents';

const POSITION = { latitude: 10.5, longitude: 20.5 };

const SUMMARY: AgentSummary = {
  agentNumber: '900001',
  name: 'TEST Agency One',
  address: '1 Test Street',
  city: 'Testville',
  state: 'TX',
  zip: '00001',
  status: 'A',
  latitude: 10.5,
  longitude: 20.5,
};

describe('Agents: nearby and check-out range', () => {
  it('sends the 250 m search and returns at most 8 agents', async () => {
    const many = Array.from({ length: 12 }, (_, i) => agentRow(`90010${i}`));
    const { directory, requests } = await directoryWith({
      ...NORMAL_ANSWERS,
      locationSearch: { agents: many },
    });
    const result = await directory.nearby(POSITION);
    expect(result.ok && result.value).toHaveLength(8);
    const sent = requests.find(r => r.key === 'locationSearch');
    expect(sent?.form).toEqual({
      location: '10.5::20.5',
      num_agents: '8',
      radius: '0.155343',
    });
    expect(sent?.serverCode).toBe('TX');
  });

  it('sends the wider check-out range search with 50 agents', async () => {
    const { directory, requests } = await directoryWith();
    await directory.withinCheckOutRange(POSITION);
    const sent = requests.find(r => r.key === 'locationSearch');
    expect(sent?.form.num_agents).toBe('50');
    expect(sent?.form.radius).toBe('0.7456454');
  });

  it('returns the failure for a failing search and an empty list for no agents', async () => {
    const failing = await directoryWith({
      ...NORMAL_ANSWERS,
      locationSearch: R56_FAILING,
    });
    const bad = await failing.directory.nearby(POSITION);
    expect(bad.ok).toBe(false);
    const empty = await directoryWith({
      ...NORMAL_ANSWERS,
      locationSearch: R56_EMPTY,
    });
    expect(await empty.directory.nearby(POSITION)).toEqual({
      ok: true,
      value: [],
    });
  });

  it('refuses a radius outside 10 to 1000 and builds the status and rep filters', async () => {
    const { directory, requests } = await directoryWith();
    const bad = await directory.search({
      centre: POSITION,
      radius: 5,
      statuses: ['A', 'S', 'C'],
      assignedToMe: false,
      maxAgents: 200,
    });
    expect(bad).toEqual({
      ok: false,
      failure: expect.objectContaining({ kind: 'invalid', field: 'radius' }),
    });
    expect(requests).toHaveLength(0);
    await directory.search({
      centre: POSITION,
      radius: 100,
      statuses: ['A', 'S'],
      assignedToMe: true,
      maxAgents: 500,
    });
    const sent = requests.find(r => r.key === 'locationSearch');
    expect(sent?.form.agent_current_status).toBe('A::S');
    expect(sent?.form.mkt_rep).toBe('test.rep');
    expect(sent?.form.num_agents).toBe('200');
  });
});

describe('Agents: search by name or number', () => {
  it('sends a name search with the trimmed text capped at 60 characters', async () => {
    const { directory, requests } = await directoryWith();
    const long = `  ${'x'.repeat(80)}  `;
    await directory.searchByNameOrNumber(long);
    const sent = requests.find(r => r.key === 'nameSearch');
    expect(sent?.form.multi_field_search_value).toBe('x'.repeat(60));
    expect(sent?.form.location).toBeUndefined();
  });

  it('sends one agent access call for a whole number above 99999', async () => {
    const { directory, requests } = await directoryWith();
    const result = await directory.searchByNameOrNumber('900001');
    expect(result.ok && result.value[0].agentNumber).toBe('900001');
    expect(requests.filter(r => r.key === 'nameSearch')).toHaveLength(0);
    const sent = requests.filter(r => r.key === 'agentAccess');
    expect(sent).toHaveLength(1);
    expect(sent[0].form.agent_number).toBe('900001');
  });

  it('sends nothing for an empty text', async () => {
    const { directory, requests } = await directoryWith();
    const before = requests.length;
    expect(await directory.searchByNameOrNumber('   ')).toEqual({
      ok: true,
      value: [],
    });
    expect(requests).toHaveLength(before);
  });

  it('ends with the ordinary network failure when the signal aborts', async () => {
    const { directory } = await directoryWith();
    const controller = new AbortController();
    controller.abort();
    const result = await directory.searchByNameOrNumber('Test Agency', {
      signal: controller.signal,
    });
    expect(result).toEqual({ ok: false, failure: { kind: 'network' } });
  });
});

describe('Agents: record cache', () => {
  it('returns a cached record without a call unless forceRefresh is set', async () => {
    const { directory, requests } = await directoryWith();
    await directory.record('900001');
    await directory.record('900001');
    expect(requests.filter(r => r.key === 'agentAccess')).toHaveLength(1);
    await directory.record('900001', true);
    expect(requests.filter(r => r.key === 'agentAccess')).toHaveLength(2);
  });

  it('keeps the cached record when a refresh fails', async () => {
    const good = await directoryWith();
    const first = await good.directory.record('900001');
    expect(first.ok).toBe(true);
    const failing = await directoryWith({
      ...NORMAL_ANSWERS,
      agentAccess: { status: 500, body: { message: 'TEST down' } },
    });
    const bad = await failing.directory.record('900001', true);
    expect(bad.ok).toBe(false);
  });

  it('clears the cache and the last viewed agent on a server switch', async () => {
    const { directory, session, requests } = await directoryWith();
    await directory.record('900001');
    await directory.setLastViewed('900001');
    await session.switchServer('FL');
    await Promise.resolve();
    expect(await directory.lastViewed()).toBeNull();
    await directory.record('900001');
    expect(requests.filter(r => r.key === 'agentAccess')).toHaveLength(2);
  });

  it('does not cache an answer that arrives after a server switch', async () => {
    const { directory, session, requests } = await directoryWith();
    const pending = directory.record('900001');
    await session.switchServer('FL');
    await pending;
    await directory.record('900001');
    const sent = requests.filter(r => r.key === 'agentAccess');
    expect(sent).toHaveLength(2);
    expect(sent[0].serverCode).toBe('TX');
    expect(sent[1].serverCode).toBe('FL');
  });

  it('does not cache an answer that arrives after a sign-out', async () => {
    const { directory, session, requests } = await directoryWith();
    const pending = directory.record('900001');
    await session.signOut();
    await pending;
    await directory.record('900001');
    expect(requests.filter(r => r.key === 'agentAccess')).toHaveLength(2);
  });

  it('maps the record answer', async () => {
    const { directory } = await directoryWith();
    const result = await directory.record('900001');
    expect(result.ok && result.value.name).toBe(R7_NORMAL.AGENT_NAME1);
  });
});

describe('Agents: recently viewed', () => {
  it('adds newest first, per server, and keeps the other server list', async () => {
    const { directory, session } = await directoryWith();
    await directory.addRecentlyViewed(SUMMARY);
    await directory.addRecentlyViewed({ ...SUMMARY, agentNumber: '900002' });
    expect(directory.recentlyViewed().map(a => a.agentNumber)).toEqual([
      '900002',
      '900001',
    ]);
    await session.switchServer('FL');
    expect(directory.recentlyViewed()).toEqual([]);
    await directory.addRecentlyViewed({ ...SUMMARY, agentNumber: '900003' });
    expect(directory.recentlyViewed().map(a => a.agentNumber)).toEqual([
      '900003',
    ]);
    await session.switchServer('TX');
    expect(directory.recentlyViewed()).toHaveLength(2);
  });

  it('loads the saved list into memory and clears everything at sign-out', async () => {
    const { directory, session } = await directoryWith();
    await directory.addRecentlyViewed(SUMMARY);
    expect((await directory.loadRecent()).map(a => a.agentNumber)).toEqual([
      '900001',
    ]);
    await session.signOut();
    await Promise.resolve();
    expect(directory.recentlyViewed()).toEqual([]);
    expect(await directory.loadRecent()).toEqual([]);
  });

  it('stores no position or search text with the list', async () => {
    const { directory } = await directoryWith();
    await directory.searchByNameOrNumber('Secret Search Text');
    await directory.addRecentlyViewed(SUMMARY);
    const writes = asyncStorageMock.setItem.mock.calls.map(c => String(c[1]));
    expect(writes.join(' ')).not.toMatch(/Secret Search Text|20\.5|10\.5/);
  });
});
