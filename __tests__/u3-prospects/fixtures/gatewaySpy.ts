/**
 * Proof that Prospects never uses the server gateway (AC5.3.2). The gateway
 * module is replaced by a spy for tests that import this file; any call to its
 * exports is counted.
 */
const mockGateway = { count: 0 };

jest.mock('../../../src/data/gateway', () => {
  const actual = jest.requireActual('../../../src/data/gateway');
  const wrapped: Record<string, unknown> = {};
  Object.keys(actual).forEach(key => {
    const value = actual[key];
    wrapped[key] =
      typeof value === 'function'
        ? (...args: unknown[]) => {
            mockGateway.count += 1;
            return value(...args);
          }
        : value;
  });
  return wrapped;
});

export function gatewayCalls(): number {
  return mockGateway.count;
}
