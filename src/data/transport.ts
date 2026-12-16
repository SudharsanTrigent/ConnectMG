import axios from 'axios';
import type { ServerCode } from '../core/result';

export const CALL_TIMEOUT_MS = 30000;

export interface TransportRequest {
  serverCode: ServerCode;
  /** The classification key of the call (action or table value). */
  key: string;
  url: string;
  headers: Record<string, string>;
  form: Record<string, string>;
  timeoutMs: number;
  /** When it aborts, the request is cancelled (NFR7.3). */
  signal?: AbortSignal;
}

export interface TransportResponse {
  status: number;
  body: unknown;
}

/** Sends one request. May reject; the gateway catches every rejection. */
export type Transport = (
  request: TransportRequest,
) => Promise<TransportResponse>;

export function encodeForm(form: Record<string, string>): string {
  return Object.keys(form)
    .map(
      name => `${encodeURIComponent(name)}=${encodeURIComponent(form[name])}`,
    )
    .join('&');
}

// One axios instance with the 30-second timeout (NFR2.1).
const client = axios.create({ timeout: CALL_TIMEOUT_MS });

/** The real transport: a form POST through axios. Every status is answered, none thrown. */
export const httpTransport: Transport = async request => {
  const response = await client.post(request.url, encodeForm(request.form), {
    headers: {
      ...request.headers,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    timeout: request.timeoutMs,
    signal: request.signal,
    validateStatus: () => true,
  });
  return { status: response.status, body: response.data };
};
