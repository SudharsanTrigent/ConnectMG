import { MAX_ROUTE_POINTS } from '../../config/settings';
import type { LatLng } from '../../core/geo';
import type { AgentSummary } from '../../domain/agents';
import { MAP_PAGE_HTML } from '../assets/map/mapPageHtml';

/**
 * The messages between the app and the map page, and the rules that guard them
 * (NFR1.6, NFR1.7, NFR1.8, NFR1.15, NFR7.2, NFR7.8; NFR Design R-04). Agent data
 * goes to the page only as one JSON string through `postMessage`.
 */
export type AppToPage =
  | { type: 'setCentre'; lat: number; lng: number; zoom: number }
  | {
      type: 'setAgents';
      agents: { n: string; lat: number; lng: number; s: 'A' | 'S' | 'C' }[];
      scheduled: string[];
    }
  | { type: 'setScheduled'; scheduled: string[] }
  | { type: 'show' }
  // Route mode (U5): Optimize Routes and Work.
  | { type: 'setMode'; mode: MapMode }
  | { type: 'routeLine'; points: [number, number][] }
  | { type: 'numberedPins'; pins: NumberedPinMessage[] }
  | { type: 'tickColour'; agent: string; ticked: boolean }
  | { type: 'selectPin'; agent: string | null };

export type MapMode = 'browse' | 'route';

/** One numbered pin as the page receives it. */
export interface NumberedPinMessage {
  /** The stop number, 1 to 200. */
  n: number;
  /** The agent number. */
  a: string;
  lat: number;
  lng: number;
  s: 'A' | 'S' | 'C';
}

/** One numbered pin as the screens hand it over. */
export interface RoutePin {
  number: number;
  agentNumber: string;
  latitude: number;
  longitude: number;
  status: 'A' | 'S' | 'C';
}

export type PageToApp =
  | { type: 'mapReady' }
  | { type: 'centreMoved'; lat: number; lng: number }
  | { type: 'pinTapped'; agent: string };

/** Most numbered pins in one message (the search cap of 200 agents). */
export const MAX_NUMBERED_PINS = 200;
/** An agent number in a message is shorter than this. */
export const MAX_AGENT_TEXT = 20;

/** The one place in the page that takes the key. */
export const KEY_SLOT = '__GOOGLE_MAPS_KEY__';
const KEY_FORMAT = /^[A-Za-z0-9_-]{20,60}$/;
/** A page message longer than this is dropped. */
export const MAX_PAGE_MESSAGE = 1024;

export function isValidKey(key: string | null): key is string {
  return key !== null && KEY_FORMAT.test(key);
}

/** The page text with the key in its slot, or null when the key is missing or malformed. */
export function buildMapHtml(key: string | null): string | null {
  return isValidKey(key) ? MAP_PAGE_HTML.split(KEY_SLOT).join(key) : null;
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isAgentText = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.length > 0 &&
  value.length < MAX_AGENT_TEXT;

const inRange = (latitude: number, longitude: number): boolean =>
  Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

/** The route line message, or null when a point is bad or there are over 50,000 points. */
export function buildRouteLine(points: LatLng[]): AppToPage | null {
  if (points.length > MAX_ROUTE_POINTS) {
    return null;
  }
  const pairs: [number, number][] = [];
  for (const point of points) {
    if (
      !isFiniteNumber(point.latitude) ||
      !isFiniteNumber(point.longitude) ||
      !inRange(point.latitude, point.longitude)
    ) {
      return null;
    }
    pairs.push([point.latitude, point.longitude]);
  }
  return { type: 'routeLine', points: pairs };
}

/** The numbered pins message, or null when a pin is bad or there are over 200. */
export function buildNumberedPins(pins: RoutePin[]): AppToPage | null {
  if (pins.length > MAX_NUMBERED_PINS) {
    return null;
  }
  const out: NumberedPinMessage[] = [];
  for (const pin of pins) {
    if (
      !Number.isInteger(pin.number) ||
      pin.number < 1 ||
      pin.number > MAX_NUMBERED_PINS ||
      !isAgentText(pin.agentNumber) ||
      !isFiniteNumber(pin.latitude) ||
      !isFiniteNumber(pin.longitude) ||
      !inRange(pin.latitude, pin.longitude) ||
      (pin.status !== 'A' && pin.status !== 'S' && pin.status !== 'C')
    ) {
      return null;
    }
    out.push({
      n: pin.number,
      a: pin.agentNumber,
      lat: pin.latitude,
      lng: pin.longitude,
      s: pin.status,
    });
  }
  return { type: 'numberedPins', pins: out };
}

/** Accepts only `mapReady`, `centreMoved` and `pinTapped` of the right shape; anything else is null. */
export function parsePageMessage(data: unknown): PageToApp | null {
  if (typeof data !== 'string' || data.length > MAX_PAGE_MESSAGE) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return null;
  }
  const message = parsed as Record<string, unknown>;
  if (message.type === 'mapReady') {
    return { type: 'mapReady' };
  }
  if (message.type === 'pinTapped') {
    return isAgentText(message.agent)
      ? { type: 'pinTapped', agent: message.agent }
      : null;
  }
  if (
    message.type === 'centreMoved' &&
    isFiniteNumber(message.lat) &&
    isFiniteNumber(message.lng) &&
    message.lat >= -90 &&
    message.lat <= 90 &&
    message.lng >= -180 &&
    message.lng <= 180
  ) {
    return { type: 'centreMoved', lat: message.lat, lng: message.lng };
  }
  return null;
}

/** Only agents with valid coordinates get a pin. */
export function pinsOf(
  agents: AgentSummary[],
): { n: string; lat: number; lng: number; s: 'A' | 'S' | 'C' }[] {
  return agents.flatMap(agent =>
    agent.latitude !== null &&
    agent.longitude !== null &&
    isFiniteNumber(agent.latitude) &&
    isFiniteNumber(agent.longitude) &&
    Math.abs(agent.latitude) <= 90 &&
    Math.abs(agent.longitude) <= 180 &&
    // 0,0 is a missing position, not a place: it would stretch the map to the whole world.
    !(agent.latitude === 0 && agent.longitude === 0)
      ? [
          {
            n: agent.agentNumber,
            lat: agent.latitude,
            lng: agent.longitude,
            s: agent.status,
          },
        ]
      : [],
  );
}

export interface MapChannel {
  setCentre(lat: number, lng: number, zoom: number): void;
  setAgents(agents: AgentSummary[], scheduled: string[]): void;
  setScheduled(scheduled: string[]): void;
  show(): void;
  /** Route mode on or off (sent after `mapReady`, and again on every `mapReady`). */
  setMode(mode: MapMode): void;
  /** The selected day's line, or an empty list to clear. A bad or over-long line is refused. */
  setRouteLine(points: LatLng[]): boolean;
  /** The selected day's numbered pins. Over 200 pins or a bad number is refused. */
  setNumberedPins(pins: RoutePin[]): boolean;
  /** One visit ticked or unticked: one message. */
  setTick(agentNumber: string, ticked: boolean): void;
  /** One pin selected, or null to clear: one message. */
  selectPin(agentNumber: string | null): void;
  /** The page said `mapReady`: the current state is sent again, in order. */
  ready(): void;
  /** The page is gone (reload after a lost WebView process). */
  reset(): void;
  isReady(): boolean;
}

/**
 * Holds what the page should show and sends it. Before `mapReady` nothing is
 * sent; on every `mapReady` the current centre, agents and scheduled numbers
 * are sent again, so only the latest `setAgents` ever goes out.
 */
export function createMapChannel(send: (text: string) => void): MapChannel {
  let ready = false;
  let centre: { lat: number; lng: number; zoom: number } | null = null;
  let agents: AgentSummary[] | null = null;
  let scheduled: string[] = [];
  let mode: MapMode | null = null;
  let line: AppToPage | null = null;
  let pins: AppToPage | null = null;
  let selected: string | null = null;
  const ticks = new Set<string>();

  const post = (message: AppToPage): void => send(JSON.stringify(message));
  const agentsMessage = (): AppToPage => ({
    type: 'setAgents',
    agents: pinsOf(agents ?? []),
    scheduled,
  });

  return {
    setCentre(lat, lng, zoom) {
      centre = { lat, lng, zoom };
      if (ready) {
        post({ type: 'setCentre', ...centre });
      }
    },
    setAgents(next, nextScheduled) {
      agents = next;
      scheduled = nextScheduled;
      if (ready) {
        post(agentsMessage());
      }
    },
    setScheduled(next) {
      scheduled = next;
      if (ready) {
        post({ type: 'setScheduled', scheduled });
      }
    },
    show() {
      if (ready) {
        post({ type: 'show' });
      }
    },
    setMode(next) {
      mode = next;
      if (ready) {
        post({ type: 'setMode', mode: next });
      }
    },
    setRouteLine(points) {
      const message = buildRouteLine(points);
      if (message === null) {
        return false;
      }
      line = message;
      if (ready) {
        post(message);
      }
      return true;
    },
    setNumberedPins(next) {
      const message = buildNumberedPins(next);
      if (message === null) {
        return false;
      }
      pins = message;
      if (ready) {
        post(message);
      }
      return true;
    },
    setTick(agentNumber, ticked) {
      if (!isAgentText(agentNumber)) {
        return;
      }
      if (ticked) {
        ticks.add(agentNumber);
      } else {
        ticks.delete(agentNumber);
      }
      if (ready) {
        post({ type: 'tickColour', agent: agentNumber, ticked });
      }
    },
    selectPin(agentNumber) {
      if (agentNumber !== null && !isAgentText(agentNumber)) {
        return;
      }
      selected = agentNumber;
      if (ready) {
        post({ type: 'selectPin', agent: agentNumber });
      }
    },
    ready() {
      ready = true;
      if (mode !== null) {
        post({ type: 'setMode', mode });
      }
      if (centre) {
        post({ type: 'setCentre', ...centre });
      }
      if (agents) {
        post(agentsMessage());
      }
      if (line) {
        post(line);
      }
      if (pins) {
        post(pins);
      }
      ticks.forEach(agent => post({ type: 'tickColour', agent, ticked: true }));
      if (selected !== null) {
        post({ type: 'selectPin', agent: selected });
      }
    },
    reset() {
      ready = false;
    },
    isReady: () => ready,
  };
}
