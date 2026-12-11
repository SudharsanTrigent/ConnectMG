import axios from 'axios';
import { mockTransport } from '../../../src/data/mockTransport';
import { encodeForm, httpTransport } from '../../../src/data/transport';
import type { TransportRequest } from '../../../src/data/transport';

jest.mock('axios', () => {
  const post = jest.fn();
  return {
    __esModule: true,
    default: { create: jest.fn(() => ({ post })), __post: post },
  };
});

const request = (
  key: string,
  form: Record<string, string> = {},
): TransportRequest => ({
  serverCode: 'TX',
  key,
  url: 'https://tx.example.invalid/webapp/callPlan/',
  headers: { Authorization: 'Basic fake' },
  form,
  timeoutMs: 30000,
});

describe('transport', () => {
  it('encodes a form body', () => {
    expect(encodeForm({ a: 'x y', 'b&c': '1=2' })).toBe('a=x%20y&b%26c=1%3D2');
  });

  it('posts the form through axios with the 30-second timeout and returns any status', async () => {
    const post = (axios as unknown as { __post: jest.Mock }).__post;
    post.mockResolvedValue({ status: 418, data: { message: 'teapot' } });
    const response = await httpTransport(request('getCallPlan', { a: '1' }));
    expect(response).toEqual({ status: 418, body: { message: 'teapot' } });
    const options = post.mock.calls[0][2];
    expect(options.timeout).toBe(30000);
    expect(options.headers['Content-Type']).toBe(
      'application/x-www-form-urlencoded',
    );
    expect(options.validateStatus(500)).toBe(true);
    expect(post.mock.calls[0][1]).toBe('a=1');
  });

  it('answers each kind of call from memory in the mock', async () => {
    const keys = [
      'getCallPlan',
      'visitStats',
      'locationSearch',
      'agentAccess',
      'mobile_mktg_rep',
      'checkIn',
    ];
    for (const key of keys) {
      const response = await mockTransport(request(key));
      expect(response.status).toBe(200);
    }
    expect((await mockTransport(request('getCallPlan'))).body).toEqual([]);
  });
});
