import { References } from '../constants/References';

const SCHEME = /^https?:\/\//i;

/**
 * Turns whatever the user typed into the canonical server URL:
 * - adds https:// when there is no scheme (http:// is kept when typed),
 * - lowercases scheme and host,
 * - drops query, hash and trailing slashes,
 * - adds the /etendo context path when there is no path.
 * The same server written in different ways always gives the same result,
 * so it can be used to avoid duplicates.
 */
export const normalizeServerUrl = (input: string): string => {
  let value = (input || '').trim().replace(/\s+/g, '');
  if (!value) {
    return '';
  }
  if (!SCHEME.test(value)) {
    value = `https://${value}`;
  }
  value = value.split('#')[0].split('?')[0];
  const match = value.match(/^(https?):\/\/([^/]+)(\/.*)?$/i);
  if (!match) {
    return '';
  }
  const scheme = match[1].toLowerCase();
  const host = match[2].toLowerCase();
  let path = (match[3] || '').replace(/\/+$/, '');
  if (!path) {
    path = References.EtendoContextPath;
  }
  return `${scheme}://${host}${path}`;
};

// True when the normalized URL has a usable host.
export const isValidServerUrl = (url: string): boolean => {
  const match = (url || '').match(/^https?:\/\/([^/]+)/i);
  return !!match && /^[a-z0-9.\-[\]:]+$/i.test(match[1]) && !match[1].startsWith('.');
};

// "https://erp.example.com/etendo" -> "https://erp.example.com"
export const serverOrigin = (url: string): string => {
  const match = (url || '').match(/^(https?:\/\/[^/]+)/i);
  return match ? match[1] : '';
};

// "https://erp.example.com/etendo" -> "/etendo"
export const serverContextPath = (url: string): string => {
  const origin = serverOrigin(url);
  return origin ? url.substring(origin.length) : '';
};

// "https://erp.example.com:8443/etendo" -> "erp.example.com"
export const serverHost = (url: string): string => {
  return serverOrigin(url)
    .replace(SCHEME, '')
    .replace(/:\d+$/, '');
};

// URL for display and editing: https:// is the default, so it is hidden;
// http:// is shown, because it must be typed again when editing.
// Normalizing the result gives back the same URL.
export const displayServerUrl = (url: string): string => {
  return (url || '').replace(/^https:\/\//i, '');
};
