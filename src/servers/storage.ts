import AsyncStorage from '@react-native-async-storage/async-storage';
import { References } from '../constants/References';
import { Server, ServerType } from './types';
import {
  normalizeServerUrl,
  serverContextPath,
  serverHost,
  serverOrigin,
} from './url';

export const SERVERS_KEY = 'servers';
export const SELECTED_SERVER_KEY = 'selectedServerId';
// Pre-2027 storage: a plain list of URLs plus the selected URL.
export const LEGACY_SERVERS_KEY = 'storedEnviromentsUrl';
export const LEGACY_SELECTED_KEY = 'selectedUrl';

export const DEMO_SERVER_ID = 'demo';
export const DEMO_SERVER_URL = normalizeServerUrl(References.DemoUrl);

export interface StoredServers {
  servers: Server[];
  selectedId: string | null;
}

// Local id of a saved server. It only has to be unique on this device, so the
// time plus a counter is enough (no randomness needed).
let idCounter = 0;
export const newServerId = (): string => {
  idCounter += 1;
  return `srv_${Date.now().toString(36)}_${idCounter.toString(36)}`;
};

// Best guess of the type of a server we only know the URL of
// (used for servers saved by older versions of the app).
export const guessServerType = (url: string): ServerType => {
  if (url === DEMO_SERVER_URL) {
    return 'demo';
  }
  const host = serverHost(url);
  if (
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
  ) {
    return 'dev';
  }
  if (/(^|[.\-_])(test|testing|qa|uat|pre|preprod|staging|stage|prueba|pruebas)([.\-_]|\d|$)/i.test(host)) {
    return 'test';
  }
  return 'pro';
};

export const demoServer = (): Server => ({
  id: DEMO_SERVER_ID,
  name: 'Etendo Demo',
  type: 'demo',
  url: DEMO_SERVER_URL,
});

// Converts the old list of URLs into servers, keeping order and selection.
export const migrateLegacyServers = (
  legacyUrls: string[],
  legacySelectedUrl: string | null,
): StoredServers => {
  const servers: Server[] = [];
  (legacyUrls || []).forEach(raw => {
    const url = normalizeServerUrl(raw);
    if (!url || servers.some(s => s.url === url)) {
      return;
    }
    servers.push(
      url === DEMO_SERVER_URL
        ? demoServer()
        : { id: newServerId(), name: serverHost(url), type: guessServerType(url), url },
    );
  });
  const selectedUrl = legacySelectedUrl ? normalizeServerUrl(legacySelectedUrl) : '';
  const selected = servers.find(s => s.url === selectedUrl);
  return { servers, selectedId: selected ? selected.id : null };
};

const parseJson = <T>(value: string | null, fallback: T): T => {
  if (!value) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

// Reads the saved servers. The first time, converts the old URL list.
export const loadStoredServers = async (): Promise<StoredServers> => {
  const [[, rawServers], [, rawSelected], [, rawLegacy], [, rawLegacySelected]] =
    await AsyncStorage.multiGet([
      SERVERS_KEY,
      SELECTED_SERVER_KEY,
      LEGACY_SERVERS_KEY,
      LEGACY_SELECTED_KEY,
    ]);

  if (rawServers) {
    const servers = parseJson<Server[]>(rawServers, []).filter(
      s => s && s.id && s.url,
    );
    const selectedId = servers.some(s => s.id === rawSelected) ? rawSelected : null;
    return { servers, selectedId };
  }

  const migrated = migrateLegacyServers(
    parseJson<string[]>(rawLegacy, []),
    rawLegacySelected,
  );
  await saveStoredServers(migrated);
  return migrated;
};

// Saves the servers. The plain URL list is kept too, so an older app version
// installed over this one still finds its servers.
export const saveStoredServers = async ({
  servers,
  selectedId,
}: StoredServers): Promise<void> => {
  await AsyncStorage.multiSet([
    [SERVERS_KEY, JSON.stringify(servers)],
    [LEGACY_SERVERS_KEY, JSON.stringify(servers.map(s => s.url))],
  ]);
  if (selectedId) {
    await AsyncStorage.setItem(SELECTED_SERVER_KEY, selectedId);
  } else {
    await AsyncStorage.removeItem(SELECTED_SERVER_KEY);
  }
};

// Keys the rest of the app (login, sub-app loader, sub-apps) reads to know
// which server is in use.
export const legacyServerEntries = (server: Server): [string, string][] => [
  ['selectedUrl', server.url],
  ['baseUrl', server.url],
  ['selectedEnvironmentUrl', serverOrigin(server.url)],
  ['contextPathUrl', serverContextPath(server.url)],
];

export const LEGACY_SERVER_KEYS = [
  'selectedUrl',
  'baseUrl',
  'selectedEnvironmentUrl',
  'contextPathUrl',
];
