import { fail, ok } from '../../../src/core/result';
import type { Result, ServerCode } from '../../../src/core/result';
import { buildAgentUpdateCall } from '../../../src/data/agentsSource';
import { createGateway } from '../../../src/data/gateway';
import type { ServerCall } from '../../../src/data/gateway';
import { createAgentDirectory } from '../../../src/domain/agentDirectory';
import type { BuildKind } from '../../../src/config/config';
import { createRecentStore } from '../../../src/data/recentStore';
import { MSG_DEV_BUILD } from '../../../src/domain/editGuard';
import { EDIT_SUCCESS, NORMAL_REP, R7_FULL, TEST_ACCOUNT } from '../fixtures';
import { scriptedTransport } from '../../u2-home-and-agents/fixtures';

const CHANGE = { comparativeRater: 'FSC' };

/** A session that can switch server and sign-out by hand. */
function fakeSession(username: string | null = NORMAL_REP) {
  const state = { serverCode: 'TX' as ServerCode, epoch: 0 };
  const changed: Array<(next: ServerCode) => void> = [];
  return {
    state,
    session: {
      serverCode: () => state.serverCode,
      epoch: () => state.epoch,
      currentUser: () =>
        username === null ? null : { username, fullName: '', email: '' },
      onServerChanged: (listener: (next: ServerCode) => void) => {
        changed.push(listener);
        return () => undefined;
      },
      onSignedOut: () => () => undefined,
    },
  };
}

/** A gateway that records each call and answers from its body, parsed like the real one. */
function fakeGateway(onSend?: () => void) {
  const calls: ServerCall[] = [];
  return {
    calls,
    gateway: {
      send: jest.fn(
        async <T>(
          call: ServerCall,
          parse: (body: unknown) => T,
        ): Promise<Result<T>> => {
          calls.push(call);
          onSend?.();
          const body = call.action === 'agentUpdate' ? EDIT_SUCCESS : R7_FULL;
          return ok(parse(body));
        },
      ),
    },
  };
}

function directoryFor(
  kind: BuildKind,
  testAccount: string | null,
  username: string | null = NORMAL_REP,
  onSend?: () => void,
) {
  const { session, state } = fakeSession(username);
  const { gateway, calls } = fakeGateway(onSend);
  const directory = createAgentDirectory({
    gateway: gateway as never,
    session,
    recent: createRecentStore(),
    buildKind: () => kind,
    testAccount: () => testAccount,
  });
  return { directory, calls, state };
}

describe('Edit safety: the gateway second safeguard', () => {
  it('refuses agentUpdate in the test build kind before any transport call', async () => {
    const scripted = scriptedTransport({ agentUpdate: EDIT_SUCCESS });
    const gateway = createGateway({
      buildKind: () => 'test',
      httpTransport: scripted.transport,
    });
    const result = await gateway.send(
      buildAgentUpdateCall('TX', '900101', CHANGE),
      () => true,
    );
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'blockedByGuard', actionKey: 'agentUpdate' },
    });
    expect(scripted.requests).toHaveLength(0);
  });
});

describe('C5 update', () => {
  it('sends nothing for a refused edit in development, test and release-test-account cases', async () => {
    const cases: Array<[BuildKind, string | null, string | null]> = [
      ['development', TEST_ACCOUNT, NORMAL_REP],
      ['test', TEST_ACCOUNT, NORMAL_REP],
      ['release', TEST_ACCOUNT, TEST_ACCOUNT.toUpperCase()],
      ['release', null, NORMAL_REP],
      ['release', TEST_ACCOUNT, null],
    ];
    for (const [kind, account, user] of cases) {
      const { directory, calls } = directoryFor(kind, account, user);
      const result = await directory.update('900101', CHANGE);
      expect(result.ok).toBe(false);
      expect(calls).toHaveLength(0);
    }
  });

  it('returns notAllowed with the development notice', async () => {
    const { directory } = directoryFor('development', TEST_ACCOUNT);
    expect(await directory.update('900101', CHANGE)).toEqual(
      fail({ kind: 'notAllowed', reason: MSG_DEV_BUILD }),
    );
  });

  it('sends only the changed fields, then one forced record read', async () => {
    const { directory, calls } = directoryFor('release', TEST_ACCOUNT);
    const result = await directory.update('900101', CHANGE);
    expect(result).toEqual(ok(undefined));
    expect(calls.map(call => call.action)).toEqual([
      'agentUpdate',
      'agentAccess',
    ]);
    expect(calls[0].form).toEqual({
      action: 'agentUpdate',
      agent_number: '900101',
      agent_comparative_rater: 'FSC',
    });
    expect(calls[0].serverCode).toBe('TX');
  });

  it('returns the failure and reads no record when the edit fails', async () => {
    const { session } = fakeSession();
    const calls: ServerCall[] = [];
    const directory = createAgentDirectory({
      gateway: {
        send: jest.fn(async (call: ServerCall) => {
          calls.push(call);
          return fail({ kind: 'network' as const });
        }) as never,
      },
      session,
      recent: createRecentStore(),
      buildKind: () => 'release',
      testAccount: () => TEST_ACCOUNT,
    });
    const result = await directory.update('900101', CHANGE);
    expect(result).toEqual(fail({ kind: 'network' }));
    expect(calls).toHaveLength(1);
  });

  it('drops a late answer after a server switch: no record read', async () => {
    const holder: { state?: { serverCode: ServerCode } } = {};
    const { directory, calls, state } = directoryFor(
      'release',
      TEST_ACCOUNT,
      NORMAL_REP,
      () => {
        if (holder.state) {
          holder.state.serverCode = 'FL';
        }
      },
    );
    holder.state = state;
    const result = await directory.update('900101', CHANGE);
    expect(result).toEqual(ok(undefined));
    expect(calls.map(call => call.action)).toEqual(['agentUpdate']);
  });
});
