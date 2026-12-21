import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { MAP_BASE_URL } from '../../../src/config/settings';
import {
  MSG_MAP_BAD_KEY,
  MSG_MAP_MISSING_KEY,
  MapView,
} from '../../../src/presentation/map/MapView';
import { configMock } from '../../u1-app-skeleton/mocks/config';
import {
  flush,
  has,
  renderWithProviders,
  screenText,
} from '../../u1-app-skeleton/presentation/helpers';
import { summary } from '../fixtures';
import { allowsLoad, fromPage, liveInstances, sentTo } from '../mocks/webview';

const KEY = 'test-map-key-0123456789abcdef';
const AGENTS = [summary('1')];

async function render(props: Partial<React.ComponentProps<typeof MapView>>) {
  const rendered = await renderWithProviders(
    <MapView testID="map" {...props} />,
  );
  return rendered;
}

describe('MapView', () => {
  beforeEach(() => {
    configMock.GOOGLE_MAPS_KEY = KEY;
  });

  it('shows "Map is not available" with no WebView when the key is missing', async () => {
    delete configMock.GOOGLE_MAPS_KEY;
    const { renderer } = await render({});
    expect(liveInstances()).toHaveLength(0);
    expect(has(renderer, 'map-unavailable')).toBe(true);
    expect(screenText(renderer)).toContain(MSG_MAP_MISSING_KEY);
    expect(MSG_MAP_MISSING_KEY.startsWith('Map is not available')).toBe(true);
  });

  it('shows the same message with no WebView when the key is malformed', async () => {
    configMock.GOOGLE_MAPS_KEY = 'bad key!';
    const { renderer } = await render({});
    expect(liveInstances()).toHaveLength(0);
    expect(screenText(renderer)).toContain(MSG_MAP_BAD_KEY);
  });

  it('loads the page with the key at the base address and the narrowed settings', async () => {
    await render({});
    const [web] = liveInstances();
    expect(web.props.source.baseUrl).toBe(MAP_BASE_URL);
    expect(web.props.source.html).toContain(KEY);
    expect(web.props.originWhitelist).toEqual(
      expect.arrayContaining([
        'https://maps.googleapis.com',
        'https://maps.gstatic.com',
      ]),
    );
    expect(web.props.originWhitelist).not.toContain('*');
    expect(web.props.allowFileAccess).toBe(false);
    expect(web.props.allowUniversalAccessFromFileURLs).toBe(false);
    expect(web.props.onConsoleMessage).toBeUndefined();
    expect(web.props.webviewDebuggingEnabled).toBe(__DEV__);
  });

  it('holds messages until mapReady and resends on a second mapReady', async () => {
    const { renderer } = await render({
      centre: { latitude: 31.5, longitude: -97.2 },
      agents: [summary('1'), summary('2', { latitude: null, longitude: null })],
      scheduled: ['1'],
    });
    const [web] = liveInstances();
    expect(web.sent).toHaveLength(0);
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    expect(sentTo(web).map(m => m.type)).toEqual(['setCentre', 'setAgents']);
    expect(sentTo(web)[1].agents).toHaveLength(1);
    expect(sentTo(web)[1].scheduled).toEqual(['1']);
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    expect(web.sent).toHaveLength(4);
    expect(renderer).toBeTruthy();
  });

  it('sends setScheduled after one add and show when it becomes visible', async () => {
    let setProps!: (
      props: Partial<React.ComponentProps<typeof MapView>>,
    ) => void;
    function Host() {
      const [props, set] = React.useState<
        Partial<React.ComponentProps<typeof MapView>>
      >({ agents: AGENTS, scheduled: [], visible: false });
      setProps = set;
      return <MapView testID="map" {...props} />;
    }
    await renderWithProviders(<Host />);
    const [web] = liveInstances();
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'mapReady' }),
    );
    web.sent.length = 0;
    await ReactTestRenderer.act(async () =>
      setProps({ agents: AGENTS, scheduled: ['1'], visible: false }),
    );
    expect(sentTo(web)).toEqual([{ type: 'setScheduled', scheduled: ['1'] }]);
    await ReactTestRenderer.act(async () =>
      setProps({ agents: AGENTS, scheduled: ['1'], visible: true }),
    );
    expect(sentTo(web).map(m => m.type)).toEqual(['setScheduled', 'show']);
  });
  it('drops unknown, malformed and oversized page messages', async () => {
    const moved = jest.fn();
    await render({ onCentreMoved: moved });
    const [web] = liveInstances();
    await ReactTestRenderer.act(async () => {
      fromPage(web, { type: 'openUrl', url: 'https://x.test' });
      fromPage(web, 'not json', { raw: true });
      fromPage(web, { type: 'centreMoved', lat: 'a', lng: 1 });
      fromPage(web, {
        type: 'centreMoved',
        lat: 1,
        lng: 2,
        pad: 'x'.repeat(2000),
      });
    });
    expect(moved).not.toHaveBeenCalled();
    await ReactTestRenderer.act(async () =>
      fromPage(web, { type: 'centreMoved', lat: 1.5, lng: 2.5 }),
    );
    expect(moved).toHaveBeenCalledWith({ latitude: 1.5, longitude: 2.5 });
  });

  it('refuses navigation to another address after the first load', async () => {
    await render({});
    const [web] = liveInstances();
    expect(allowsLoad(web, 'https://evil.test/')).toBe(false);
    expect(allowsLoad(web, MAP_BASE_URL)).toBe(true);
    await ReactTestRenderer.act(async () => web.props.onLoadEnd());
    expect(allowsLoad(web, MAP_BASE_URL)).toBe(false);
    expect(allowsLoad(web, 'https://maps.googleapis.com/x')).toBe(false);
  });

  it('shows "Map is not available" when the page fails', async () => {
    const { renderer } = await render({});
    const [web] = liveInstances();
    await ReactTestRenderer.act(async () => web.props.onError());
    expect(has(renderer, 'map-unavailable')).toBe(true);
    expect(screenText(renderer)).toContain('Map is not available');
  });

  it('starts the page again after a lost WebView process', async () => {
    await render({ centre: { latitude: 1, longitude: 2 } });
    const [first] = liveInstances();
    await ReactTestRenderer.act(async () =>
      fromPage(first, { type: 'mapReady' }),
    );
    await ReactTestRenderer.act(async () => first.props.onRenderProcessGone());
    await flush();
    const live = liveInstances();
    expect(live).toHaveLength(1);
    expect(live[0]).not.toBe(first);
    expect(live[0].sent).toHaveLength(0);
    await ReactTestRenderer.act(async () =>
      fromPage(live[0], { type: 'mapReady' }),
    );
    expect(sentTo(live[0]).map(m => m.type)).toContain('setCentre');
  });
});
