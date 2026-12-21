import {
  KEY_SLOT,
  MAX_PAGE_MESSAGE,
  buildMapHtml,
  createMapChannel,
  parsePageMessage,
  pinsOf,
} from '../../../src/presentation/map/mapBridge';
import { summary } from '../fixtures';

const KEY = 'test-map-key-0123456789abcdef';

describe('map bridge: page text', () => {
  it('puts the key in the one slot and nowhere else', () => {
    const html = buildMapHtml(KEY) as string;
    expect(html).toContain(KEY);
    expect(html).not.toContain(KEY_SLOT);
    expect(html.split(KEY).length - 1).toBe(1);
  });

  it('builds no page without a key or with a malformed key', () => {
    expect(buildMapHtml(null)).toBeNull();
    expect(buildMapHtml('short')).toBeNull();
    expect(buildMapHtml('has spaces in it 0123456789')).toBeNull();
    expect(buildMapHtml('x"></script><script>0123456789')).toBeNull();
    expect(buildMapHtml('a'.repeat(61))).toBeNull();
  });
});

describe('map bridge: messages from the page', () => {
  it('accepts mapReady and a centreMoved with valid numbers', () => {
    expect(parsePageMessage('{"type":"mapReady"}')).toEqual({
      type: 'mapReady',
    });
    expect(
      parsePageMessage('{"type":"centreMoved","lat":31.5,"lng":-97.2}'),
    ).toEqual({ type: 'centreMoved', lat: 31.5, lng: -97.2 });
  });

  it('drops unknown, malformed and out-of-range messages', () => {
    expect(parsePageMessage('{"type":"openUrl","url":"x"}')).toBeNull();
    expect(parsePageMessage('not json')).toBeNull();
    expect(parsePageMessage('null')).toBeNull();
    expect(parsePageMessage(42)).toBeNull();
    expect(parsePageMessage('{"type":"centreMoved","lat":"1","lng":2}')).toBe(
      null,
    );
    expect(parsePageMessage('{"type":"centreMoved","lat":91,"lng":2}')).toBe(
      null,
    );
    expect(parsePageMessage('{"type":"centreMoved","lat":1,"lng":181}')).toBe(
      null,
    );
  });

  it('drops a message over 1 KB', () => {
    const big = JSON.stringify({
      type: 'mapReady',
      pad: 'x'.repeat(MAX_PAGE_MESSAGE),
    });
    expect(parsePageMessage(big)).toBeNull();
  });
});

describe('map bridge: pins', () => {
  it('keeps only agents with valid coordinates', () => {
    const pins = pinsOf([
      summary('1'),
      summary('2', { latitude: null, longitude: null }),
      summary('3', { latitude: 95 }),
      summary('4', { status: 'S' }),
    ]);
    expect(pins.map(p => p.n)).toEqual(['1', '4']);
    expect(pins[1].s).toBe('S');
  });
});

describe('map bridge: channel', () => {
  function channelWithLog() {
    const sent: any[] = [];
    const channel = createMapChannel(text => sent.push(JSON.parse(text)));
    return { channel, sent };
  }

  it('holds messages until mapReady, then sends only the latest state', () => {
    const { channel, sent } = channelWithLog();
    channel.setCentre(1, 2, 12);
    channel.setAgents([summary('1')], []);
    channel.setAgents([summary('1'), summary('2')], ['2']);
    channel.show();
    expect(sent).toEqual([]);
    channel.ready();
    expect(sent.map(m => m.type)).toEqual(['setCentre', 'setAgents']);
    expect(sent[1].agents).toHaveLength(2);
    expect(sent[1].scheduled).toEqual(['2']);
  });

  it('resends the current state on a second mapReady and after a reset', () => {
    const { channel, sent } = channelWithLog();
    channel.setCentre(1, 2, 12);
    channel.setAgents([summary('1')], ['1']);
    channel.ready();
    channel.ready();
    expect(sent.map(m => m.type)).toEqual([
      'setCentre',
      'setAgents',
      'setCentre',
      'setAgents',
    ]);
    channel.reset();
    expect(channel.isReady()).toBe(false);
    channel.setScheduled(['9']);
    expect(sent).toHaveLength(4);
    channel.ready();
    expect(sent[5].scheduled).toEqual(['9']);
  });

  it('sends show and setScheduled once the page is ready', () => {
    const { channel, sent } = channelWithLog();
    channel.ready();
    channel.show();
    channel.setScheduled(['3']);
    expect(sent).toEqual([
      { type: 'show' },
      { type: 'setScheduled', scheduled: ['3'] },
    ]);
  });

  it('sends names with quotes, backslashes and markup only as JSON data', () => {
    const { channel, sent } = channelWithLog();
    const nasty = 'TEST O"Brien \\ </script><b>x</b>';
    channel.ready();
    channel.setAgents([summary('1', { name: nasty })], []);
    // The page gets numbers and coordinates only; the name never travels.
    expect(JSON.stringify(sent[0])).not.toContain('script');
    expect(sent[0].agents[0]).toEqual({
      n: '1',
      lat: 10.5,
      lng: 20.5,
      s: 'A',
    });
  });
});
