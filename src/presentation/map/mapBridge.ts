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
  | { type: 'show' };

export type PageToApp =
  | { type: 'mapReady' }
  | { type: 'centreMoved'; lat: number; lng: number };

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

/** Accepts only `mapReady` and `centreMoved` of the right shape; anything else is null. */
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
    Math.abs(agent.longitude) <= 180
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
    ready() {
      ready = true;
      if (centre) {
        post({ type: 'setCentre', ...centre });
      }
      if (agents) {
        post(agentsMessage());
      }
    },
    reset() {
      ready = false;
    },
    isReady: () => ready,
  };
}
