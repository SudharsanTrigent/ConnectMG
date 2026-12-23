/**
 * Network fakes for the Prospects tests. Prospects code makes no network call
 * (NFR6.1), so any call to fetch, XMLHttpRequest or WebSocket is recorded and
 * throws. `networkCalls` is empty after a test that kept the rule.
 */
export const networkCalls: string[] = [];

function recorder(name: string): () => never {
  return () => {
    networkCalls.push(name);
    throw new Error(`Prospects must not call ${name}`);
  };
}

const originals: Record<string, unknown> = {};
const NAMES = ['fetch', 'XMLHttpRequest', 'WebSocket'] as const;

export function installNetworkFakes(): void {
  const target = globalThis as unknown as Record<string, unknown>;
  networkCalls.length = 0;
  NAMES.forEach(name => {
    originals[name] = target[name];
    target[name] = recorder(name);
  });
}

export function removeNetworkFakes(): void {
  const target = globalThis as unknown as Record<string, unknown>;
  NAMES.forEach(name => {
    target[name] = originals[name];
  });
}
