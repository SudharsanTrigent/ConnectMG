import { log } from '../../../src/core/logger';
import { failureMessage, isServerCode } from '../../../src/core/result';

describe('logger', () => {
  const dev = (globalThis as { __DEV__?: boolean }).__DEV__;
  afterEach(() => {
    (globalThis as { __DEV__?: boolean }).__DEV__ = dev;
  });

  it('writes the event, failure kind and server code only', () => {
    log('warn', 'gateway.failure', 'network', 'TX');
    expect(console.warn).toHaveBeenCalledWith(
      '[connectmg] gateway.failure kind=network server=TX',
    );
  });

  it('writes errors and info lines to their own channels in a development build', () => {
    log('error', 'config.missing');
    log('info', 'session.signIn', 'rejected', 'FL');
    expect(console.error).toHaveBeenCalledWith('[connectmg] config.missing');
    expect(console.log).toHaveBeenCalledTimes(1);
  });

  it('keeps warnings and errors only in a release build', () => {
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    log('info', 'session.signIn', 'rejected', 'FL');
    log('warn', 'store.failure');
    log('error', 'config.missing');
    expect(console.log).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledTimes(1);
  });
});

describe('result helpers', () => {
  it('gives a plain message for every failure kind', () => {
    expect(failureMessage({ kind: 'network' })).toMatch(/connection/i);
    expect(failureMessage({ kind: 'rejected', message: 'No.' })).toBe('No.');
    expect(
      failureMessage({ kind: 'server', status: 500, message: 'Down' }),
    ).toBe('Down');
    expect(failureMessage({ kind: 'blocked' })).toMatch(/development/);
    expect(failureMessage({ kind: 'blockedByGuard', actionKey: 'x' })).toMatch(
      /development/,
    );
    expect(failureMessage({ kind: 'config', missing: ['A', 'B'] })).toBe(
      'Missing setting: A, B',
    );
    expect(failureMessage({ kind: 'notAllowed', reason: 'Because' })).toBe(
      'Because',
    );
    expect(failureMessage({ kind: 'invalid', message: 'Bad' })).toBe('Bad');
  });

  it('knows the two server codes', () => {
    expect(isServerCode('TX')).toBe(true);
    expect(isServerCode('FL')).toBe(true);
    expect(isServerCode('tx')).toBe(false);
  });
});
