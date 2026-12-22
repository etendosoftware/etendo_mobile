import { ServerInfo } from './types';

export const CONNECT_TIMEOUT_MS = 15000;

// Public login logo every Etendo server serves without a session (company logo).
export const LOGO_PATH = 'utility/ShowImageLogo?logo=yourcompanylogin';

export const serverLogoUrl = (url: string): string => `${url}/${LOGO_PATH}`;

export type ProbeResult = 'ok' | 'unreachable' | 'notEtendo';

// fetch with a time limit, so a bad network does not leave the app loading.
export const fetchWithTimeout = async (
  input: string,
  init: RequestInit = {},
  timeoutMs: number = CONNECT_TIMEOUT_MS,
): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

// Path that every Etendo server answers at once and without a session:
// the DAL web services reply 401 with a Basic "Openbravo" challenge. It does
// not touch the database, so it stays fast even when the server is busy.
export const PROBE_PATH = 'ws/dal/';

// Checks that the URL answers and is an Etendo server.
export const probeServer = async (
  url: string,
  timeoutMs: number = CONNECT_TIMEOUT_MS,
): Promise<ProbeResult> => {
  try {
    const response = await fetchWithTimeout(
      `${url}/${PROBE_PATH}`,
      { method: 'GET', headers: { 'Cache-Control': 'no-store' } },
      timeoutMs,
    );
    const challenge = response.headers?.get?.('www-authenticate') || '';
    if (response.status === 401 && /openbravo|etendo/i.test(challenge)) {
      return 'ok';
    }
    return 'notEtendo';
  } catch {
    return 'unreachable';
  }
};

/**
 * Name and type the server reports about itself.
 * The ERP does not offer this service yet, so it reports nothing and the app
 * asks the user for the type. When the service exists, call it here: the rest
 * of the flow already uses whatever it returns.
 */
export const fetchServerInfo = async (_url: string): Promise<ServerInfo> => {
  return {};
};
