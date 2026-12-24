import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { MAP_PAGE_HTML } from '../../../src/presentation/assets/map/mapPageHtml';
import {
  buildMapHtml,
  buildNumberedPins,
  buildRouteLine,
  createMapChannel,
  parsePageMessage,
} from '../../../src/presentation/map/mapBridge';
import type { RoutePin } from '../../../src/presentation/map/mapBridge';
import { MapView } from '../../../src/presentation/map/MapView';
import { configMock } from '../../u1-app-skeleton/mocks/config';
import { renderWithProviders } from '../../u1-app-skeleton/presentation/helpers';
import {
  fromPage,
  liveInstances,
  sentTo,
} from '../../u4-callplan-search-and-schedule/mocks/webview';
import { KNOWN_POINTS, TEST_MAP_KEY } from '../fixtures';

const pin = (
  number: number,
  agent: string,
  overrides: Partial<RoutePin> = {},
): RoutePin => ({
  number,
  agentNumber: agent,
  latitude: 10.5 + number / 100,
  longitude: 20.5,
  status: 'A',
  ...overrides,
});

const PINS = [pin(1, '900001'), pin(2, '900002')];

interface Controls {
  set: (next: Partial<React.ComponentProps<typeof MapView>>) => void;
}

function Controlled({
  controls,
  initial,
}: {
  controls: Controls;
  initial: Partial<React.ComponentProps<typeof MapView>>;
}) {
  const [props, setProps] = React.useState(initial);
  controls.set = next => setProps(current => ({ ...current, ...next }));
  return <MapView testID="route-map" {...props} />;
}

async function open(initial: Partial<React.ComponentProps<typeof MapView>>) {
  configMock.GOOGLE_MAPS_KEY = TEST_MAP_KEY;
  const controls: Controls = { set: () => undefined };
  const rendered = await renderWithProviders(
    <Controlled controls={controls} initial={initial} />,
  );
  const web = liveInstances().slice(-1)[0];
  const update = (next: Partial<React.ComponentProps<typeof MapView>>) =>
    ReactTestRenderer.act(async () => controls.set(next));
  const ready = () =>
    ReactTestRenderer.act(async () => fromPage(web, { type: 'mapReady' }));
  const types = () => sentTo(web).map(m => m.type);
  return { ...rendered, web, update, ready, types };
}

describe('map route mode', () => {
  it('sends setMode after mapReady and again on a second mapReady, in order', async () => {
    const line = KNOWN_POINTS;
    const { web, ready, types } = await open({
      mode: 'route',
      routeLine: line,
      numberedPins: PINS,
    });
    expect(web.sent).toHaveLength(0);
    await ready();
    expect(types()).toEqual(['setMode', 'routeLine', 'numberedPins']);
    await ready();
    expect(types()).toEqual([
      'setMode',
      'routeLine',
      'numberedPins',
      'setMode',
      'routeLine',
      'numberedPins',
    ]);
    expect(sentTo(web)[0]).toEqual({ type: 'setMode', mode: 'route' });
  });

  it('sends one routeLine and one numberedPins on open, and again only when they change', async () => {
    const { ready, update, types } = await open({
      mode: 'route',
      routeLine: KNOWN_POINTS,
      numberedPins: PINS,
    });
    await ready();
    expect(types().filter(t => t === 'routeLine')).toHaveLength(1);
    expect(types().filter(t => t === 'numberedPins')).toHaveLength(1);
    await update({ routeLine: [] });
    expect(types().filter(t => t === 'routeLine')).toHaveLength(2);
    expect(types().filter(t => t === 'numberedPins')).toHaveLength(1);
  });

  it('sends one tickColour per changed tick and one selectPin per selection', async () => {
    const { web, ready, update } = await open({
      mode: 'route',
      numberedPins: PINS,
      ticked: [],
      selectedAgent: null,
    });
    await ready();
    const count = (type: string) => sentTo(web).filter(m => m.type === type);
    await update({ ticked: ['900001'] });
    await update({ ticked: ['900001', '900002'] });
    await update({ ticked: ['900002'] });
    expect(count('tickColour')).toEqual([
      { type: 'tickColour', agent: '900001', ticked: true },
      { type: 'tickColour', agent: '900002', ticked: true },
      { type: 'tickColour', agent: '900001', ticked: false },
    ]);
    await update({ selectedAgent: '900002' });
    await update({ selectedAgent: null });
    // Nothing was selected before the page was ready, so only the two changes are sent.
    expect(count('selectPin')).toEqual([
      { type: 'selectPin', agent: '900002' },
      { type: 'selectPin', agent: null },
    ]);
  });

  it('holds ticks and the selection until the page is ready and resends them', async () => {
    const { web, ready, update } = await open({
      mode: 'route',
      numberedPins: PINS,
      ticked: ['900001'],
      selectedAgent: '900002',
    });
    await update({ ticked: ['900001'] });
    expect(web.sent).toHaveLength(0);
    await ready();
    expect(sentTo(web).map(m => m.type)).toEqual([
      'setMode',
      'numberedPins',
      'tickColour',
      'selectPin',
    ]);
  });

  it('refuses a line over 50,000 points and a pin number over 200 without sending', () => {
    const sent: string[] = [];
    const channel = createMapChannel(text => sent.push(text));
    channel.ready();
    const long = Array.from({ length: 50001 }, () => KNOWN_POINTS[0]);
    expect(buildRouteLine(long)).toBeNull();
    expect(channel.setRouteLine(long)).toBe(false);
    expect(buildRouteLine(long.slice(0, 50000))).not.toBeNull();
    expect(channel.setNumberedPins([pin(201, '900001')])).toBe(false);
    expect(buildNumberedPins([pin(0, '1')])).toBeNull();
    expect(buildNumberedPins([pin(1, 'x'.repeat(20))])).toBeNull();
    expect(buildNumberedPins([pin(1, '1', { latitude: 95 })])).toBeNull();
    expect(
      buildNumberedPins(
        Array.from({ length: 201 }, (_, i) => pin(1 + (i % 200), String(i))),
      ),
    ).toBeNull();
    expect(buildRouteLine([{ latitude: Number.NaN, longitude: 1 }])).toBeNull();
    expect(sent).toEqual([]);
  });

  it('accepts pinTapped only in route mode and only for an agent on the shown day', async () => {
    const tapped = jest.fn();
    const route = await open({
      mode: 'route',
      numberedPins: PINS,
      onPinTapped: tapped,
    });
    await ReactTestRenderer.act(async () =>
      fromPage(route.web, { type: 'pinTapped', agent: '900002' }),
    );
    await ReactTestRenderer.act(async () =>
      fromPage(route.web, { type: 'pinTapped', agent: '999999' }),
    );
    expect(tapped.mock.calls).toEqual([['900002']]);

    // Set Region and Search Results: a pin tap does nothing and no route message is sent.
    const other = jest.fn();
    const browse = await open({ numberedPins: PINS, onPinTapped: other });
    await browse.ready();
    await ReactTestRenderer.act(async () =>
      fromPage(browse.web, { type: 'pinTapped', agent: '900002' }),
    );
    expect(other).not.toHaveBeenCalled();
    expect(browse.types()).not.toContain('setMode');
  });

  it('ignores malformed page messages', () => {
    expect(parsePageMessage('{"type":"pinTapped","agent":42}')).toBeNull();
    expect(parsePageMessage('{"type":"pinTapped","agent":""}')).toBeNull();
    expect(
      parsePageMessage(`{"type":"pinTapped","agent":"${'9'.repeat(20)}"}`),
    ).toBeNull();
    expect(parsePageMessage('{"type":"pinTapped"')).toBeNull();
    expect(parsePageMessage('{"type":"other"}')).toBeNull();
    expect(
      parsePageMessage(`{"type":"pinTapped","agent":"${'9'.repeat(1100)}"}`),
    ).toBeNull();
    expect(parsePageMessage('{"type":"pinTapped","agent":"900001"}')).toEqual({
      type: 'pinTapped',
      agent: '900001',
    });
  });

  it('sends names with quotes and a script end tag as data and never into the page text', () => {
    const sent: string[] = [];
    const channel = createMapChannel(text => sent.push(text));
    channel.ready();
    const nasty = 'A"</script><b>';
    channel.setNumberedPins([pin(1, nasty.slice(0, 14))]);
    expect(sent).toHaveLength(1);
    expect(JSON.parse(sent[0]).pins[0].a).toBe(nasty.slice(0, 14));
    const html = buildMapHtml(TEST_MAP_KEY) as string;
    expect(html).not.toContain(nasty.slice(0, 5));
  });

  it('passes check:map on the changed page and draws data with no markup calls', () => {
    const { problems } = require('../../../scripts/check-map');
    const { generate, PAGE, MODULE } = require('../../../scripts/build-map');
    const fs = require('fs');
    const page: string = fs.readFileSync(PAGE, 'utf8');
    const moduleText: string = fs
      .readFileSync(MODULE, 'utf8')
      .replace(/\r\n/g, '\n');
    expect(problems(page, moduleText, generate())).toEqual([]);
    expect(MAP_PAGE_HTML).toContain("'pinTapped'");
    expect(MAP_PAGE_HTML).toContain('routeMode');
    expect(MAP_PAGE_HTML).not.toMatch(/innerHTML|eval|console\./);
  });
});
