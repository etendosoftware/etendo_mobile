import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { useStore } from 'react-redux';
import { RootState, useAppDispatch, useAppSelector } from '../redux';
import {
  selectSelectedServer,
  selectServers,
  setContextPathUrl,
  setSelectedEnvironmentUrl,
  setSelectedServerId,
  setSelectedUrl,
  setServers,
} from '../redux/user';
import { setUrl } from '../src/ob-api/ob';
import { References } from '../src/constants/References';
import { Server, ServerType } from '../src/servers/types';
import {
  DEMO_SERVER_ID,
  demoServer,
  LEGACY_SERVER_KEYS,
  legacyServerEntries,
  loadStoredServers,
  newServerId,
  saveStoredServers,
} from '../src/servers/storage';
import {
  isValidServerUrl,
  needsHttpsOnIos,
  normalizeServerUrl,
  serverContextPath,
  serverHost,
  serverOrigin,
} from '../src/servers/url';
import { fetchServerInfo, probeServer } from '../src/servers/connection';
import { internetIsAvailable } from '../src/utils';

type Dispatch = ReturnType<typeof useAppDispatch>;

type AddressError = 'empty' | 'invalid' | 'httpsRequired' | 'offline' | 'unreachable' | 'notEtendo';

// iOS only allows plain http to the local network (Info.plist).
const blockedOnThisPlatform = (url: string) => Platform.OS === 'ios' && needsHttpsOnIos(url);

export type ConnectResult =
  | { status: AddressError }
  | { status: 'existing' | 'added'; server: Server }
  | { status: 'needsType'; url: string; name: string };

// Makes `server` the one in use: Redux, the keys the rest of the app reads,
// and the REST client.
export const applySelectedServer = async (
  dispatch: Dispatch,
  server: Server | null | undefined,
): Promise<void> => {
  if (!server) {
    dispatch(setSelectedServerId(null));
    dispatch(setSelectedUrl(null));
    dispatch(setSelectedEnvironmentUrl(null));
    dispatch(setContextPathUrl(References.EtendoContextPath));
    await AsyncStorage.multiRemove(LEGACY_SERVER_KEYS);
    return;
  }
  dispatch(setSelectedServerId(server.id));
  dispatch(setSelectedUrl(server.url));
  dispatch(setSelectedEnvironmentUrl(serverOrigin(server.url)));
  dispatch(setContextPathUrl(serverContextPath(server.url)));
  await AsyncStorage.multiSet(legacyServerEntries(server));
  await setUrl(server.url);
};

// Loads the saved servers into Redux (called at app start).
export const loadServersIntoStore = async (dispatch: Dispatch) => {
  const stored = await loadStoredServers();
  dispatch(setServers(stored.servers));
  const selected =
    stored.servers.find(s => s.id === stored.selectedId) ||
    (stored.servers.length ? stored.servers[0] : null);
  await applySelectedServer(dispatch, selected);
  if (selected && selected.id !== stored.selectedId) {
    await saveStoredServers({ servers: stored.servers, selectedId: selected.id });
  }
  return stored.servers;
};

export const useServers = () => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const servers = useAppSelector(selectServers);
  const selected = useAppSelector(selectSelectedServer);
  // Actions read the store at call time, so two actions in a row do not work
  // on a stale list.
  const currentServers = () => selectServers(store.getState());
  const currentSelected = () => selectSelectedServer(store.getState());

  const persist = async (list: Server[], selectedServer: Server | null) => {
    dispatch(setServers(list));
    await saveStoredServers({ servers: list, selectedId: selectedServer?.id ?? null });
    await applySelectedServer(dispatch, selectedServer);
  };

  const select = async (id: string) => {
    const list = currentServers();
    const server = list.find(s => s.id === id);
    if (server) {
      await persist(list, server);
    }
  };

  const add = async (data: { url: string; name: string; type: ServerType }) => {
    const url = normalizeServerUrl(data.url);
    const list = currentServers();
    const existing = list.find(s => s.url === url);
    if (existing) {
      await persist(list, existing);
      return existing;
    }
    const server: Server = {
      id: newServerId(),
      url,
      name: data.name.trim() || serverHost(url),
      type: data.type,
    };
    await persist([...list, server], server);
    return server;
  };

  const update = async (
    id: string,
    changes: { name?: string; type?: ServerType; url?: string },
  ) => {
    const list = currentServers().map(s =>
      s.id === id
        ? {
            ...s,
            name: changes.name?.trim() ? changes.name.trim() : s.name,
            type: changes.type ?? s.type,
            url: changes.url ?? s.url,
          }
        : s,
    );
    const selectedId = currentSelected()?.id;
    const current = list.find(s => s.id === selectedId) || null;
    await persist(list, current);
  };

  const remove = async (id: string) => {
    const list = currentServers().filter(s => s.id !== id);
    const selectedId = currentSelected()?.id;
    const current =
      selectedId && selectedId !== id ? list.find(s => s.id === selectedId) || null : list[0] || null;
    await persist(list, current);
    return list;
  };

  // "Connect" with only an address: normalizes it, avoids duplicates,
  // checks the server answers and asks it for its name and type.
  const connect = async (address: string): Promise<ConnectResult> => {
    if (!address || !address.trim()) {
      return { status: 'empty' };
    }
    const url = normalizeServerUrl(address);
    if (!isValidServerUrl(url)) {
      return { status: 'invalid' };
    }
    const list = currentServers();
    const existing = list.find(s => s.url === url);
    if (existing) {
      await persist(list, existing);
      return { status: 'existing', server: existing };
    }
    if (blockedOnThisPlatform(url)) {
      return { status: 'httpsRequired' };
    }
    if (!(await internetIsAvailable())) {
      return { status: 'offline' };
    }
    const probe = await probeServer(url);
    if (probe !== 'ok') {
      return { status: probe };
    }
    const info = await fetchServerInfo(url);
    const name = info.name?.trim() || serverHost(url);
    if (!info.type) {
      return { status: 'needsType', url, name };
    }
    const server = await add({ url, name, type: info.type });
    return { status: 'added', server };
  };

  // New address for a saved server: same checks as "Connect". `unchanged`
  // when it normalizes to the current URL, `inUse` when another saved server
  // already has it.
  const checkNewAddress = async (
    id: string,
    address: string,
  ): Promise<
    { status: AddressError | 'inUse' } | { status: 'unchanged' | 'ok'; url: string }
  > => {
    if (!address || !address.trim()) {
      return { status: 'empty' };
    }
    const url = normalizeServerUrl(address);
    if (!isValidServerUrl(url)) {
      return { status: 'invalid' };
    }
    const list = currentServers();
    if (list.find(s => s.id === id)?.url === url) {
      return { status: 'unchanged', url };
    }
    if (list.some(s => s.id !== id && s.url === url)) {
      return { status: 'inUse' };
    }
    if (blockedOnThisPlatform(url)) {
      return { status: 'httpsRequired' };
    }
    if (!(await internetIsAvailable())) {
      return { status: 'offline' };
    }
    const probe = await probeServer(url);
    return probe === 'ok' ? { status: 'ok', url } : { status: probe };
  };

  return { servers, selected, select, add, update, remove, connect, checkNewAddress };
};

// Adds the Etendo demo server (if missing) and selects it.
export const addDemoServer = async (dispatch: Dispatch): Promise<Server> => {
  const stored = await loadStoredServers();
  const demo = demoServer();
  const servers = stored.servers.some(s => s.id === demo.id)
    ? stored.servers
    : [...stored.servers, demo];
  dispatch(setServers(servers));
  await saveStoredServers({ servers, selectedId: demo.id });
  await applySelectedServer(dispatch, demo);
  return demo;
};

// Removes the demo server when leaving the demo, keeping the user's servers.
export const removeDemoServer = async (dispatch: Dispatch): Promise<void> => {
  const stored = await loadStoredServers();
  const servers = stored.servers.filter(s => s.id !== DEMO_SERVER_ID);
  const selected =
    servers.find(s => s.id === stored.selectedId) || servers[0] || null;
  dispatch(setServers(servers));
  await saveStoredServers({ servers, selectedId: selected?.id ?? null });
  await applySelectedServer(dispatch, selected);
};
