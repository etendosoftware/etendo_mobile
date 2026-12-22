import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('etrest', () => ({
  OBRest: { init: jest.fn(), getInstance: jest.fn(() => ({ getAxios: () => ({ defaults: {} }) })) },
}));

const mockInternet = jest.fn(() => Promise.resolve(true));
jest.mock('../../src/utils', () => ({
  internetIsAvailable: () => mockInternet(),
}));

const mockProbe = jest.fn();
const mockInfo = jest.fn();
jest.mock('../../src/servers/connection', () => ({
  probeServer: (url: string) => mockProbe(url),
  fetchServerInfo: (url: string) => mockInfo(url),
}));

import store from '../../redux/store';
import { setServers, setSelectedServerId } from '../../redux/user';
import {
  addDemoServer,
  loadServersIntoStore,
  removeDemoServer,
  useServers,
} from '../../hook/useServers';

const wrapper = ({ children }: any) => <Provider store={store}>{children}</Provider>;

const setup = () => renderHook(() => useServers(), { wrapper });

describe('useServers', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    store.dispatch(setServers([]));
    store.dispatch(setSelectedServerId(null));
    mockInternet.mockClear().mockResolvedValue(true);
    mockProbe.mockReset().mockResolvedValue('ok');
    mockInfo.mockResolvedValue({});
  });

  it('adds a server, selects it and writes the keys sub-apps read', async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.add({ url: 'erp.example.com', name: '', type: 'pro' });
    });
    expect(result.current.servers).toHaveLength(1);
    expect(result.current.selected).toMatchObject({
      name: 'erp.example.com',
      url: 'https://erp.example.com/etendo',
    });
    expect(store.getState().user.selectedUrl).toBe('https://erp.example.com/etendo');
    expect(store.getState().user.selectedEnvironmentUrl).toBe('https://erp.example.com');
    expect(await AsyncStorage.getItem('contextPathUrl')).toBe('/etendo');
  });

  it('does not duplicate the same address written differently', async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.add({ url: 'erp.example.com', name: 'ERP', type: 'pro' });
    });
    let outcome: any;
    await act(async () => {
      outcome = await result.current.connect('https://erp.example.com/');
    });
    expect(outcome.status).toBe('existing');
    expect(result.current.servers).toHaveLength(1);
    expect(mockProbe).not.toHaveBeenCalled();
  });

  it('asks for the type when the server does not report it', async () => {
    const { result } = setup();
    let outcome: any;
    await act(async () => {
      outcome = await result.current.connect('erp-test.example.com');
    });
    expect(outcome).toEqual({
      status: 'needsType',
      url: 'https://erp-test.example.com/etendo',
      name: 'erp-test.example.com',
    });
    expect(result.current.servers).toHaveLength(0);
  });

  it('saves directly when the server reports name and type', async () => {
    mockInfo.mockResolvedValue({ name: 'Company · TEST', type: 'test' });
    const { result } = setup();
    let outcome: any;
    await act(async () => {
      outcome = await result.current.connect('erp-test.example.com');
    });
    expect(outcome.status).toBe('added');
    expect(result.current.selected).toMatchObject({ name: 'Company · TEST', type: 'test' });
  });

  it.each([
    ['', 'empty', undefined],
    ['https://erp!.example.com', 'invalid', undefined],
    ['erp.example.com', 'unreachable', 'unreachable'],
    ['erp.example.com', 'notEtendo', 'notEtendo'],
  ])('connect("%s") reports %s', async (address, status, probe) => {
    if (probe) {
      mockProbe.mockResolvedValue(probe);
    }
    const { result } = setup();
    let outcome: any;
    await act(async () => {
      outcome = await result.current.connect(address);
    });
    expect(outcome.status).toBe(status);
  });

  it('reports offline without calling the server', async () => {
    mockInternet.mockResolvedValue(false);
    const { result } = setup();
    let outcome: any;
    await act(async () => {
      outcome = await result.current.connect('erp.example.com');
    });
    expect(outcome.status).toBe('offline');
    expect(mockProbe).not.toHaveBeenCalled();
  });

  it('edits name and type and deletes, selecting another server', async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.add({ url: 'a.example.com', name: 'A', type: 'pro' });
    });
    await act(async () => {
      await result.current.add({ url: 'b.example.com', name: 'B', type: 'pro' });
    });
    const b = result.current.selected!;
    await act(async () => {
      await result.current.update(b.id, { name: '  B test ', type: 'test' });
    });
    expect(result.current.selected).toMatchObject({ name: 'B test', type: 'test' });

    await act(async () => {
      await result.current.remove(b.id);
    });
    expect(result.current.servers.map(s => s.name)).toEqual(['A']);
    expect(result.current.selected?.name).toBe('A');

    await act(async () => {
      await result.current.remove(result.current.selected!.id);
    });
    expect(result.current.selected).toBeUndefined();
    expect(store.getState().user.selectedUrl).toBeNull();
    expect(await AsyncStorage.getItem('selectedUrl')).toBeNull();
  });

  it('checks a new address before it replaces the saved one', async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.add({ url: 'a.example.com', name: 'A', type: 'pro' });
    });
    await act(async () => {
      await result.current.add({ url: 'http://10.0.2.2', name: 'Local', type: 'dev' });
    });
    const local = result.current.selected!;
    mockProbe.mockClear();

    await expect(result.current.checkNewAddress(local.id, 'http://10.0.2.2/etendo')).resolves.toEqual({
      status: 'unchanged',
      url: 'http://10.0.2.2/etendo',
    });
    await expect(result.current.checkNewAddress(local.id, 'a.example.com')).resolves.toEqual({
      status: 'inUse',
    });
    await expect(result.current.checkNewAddress(local.id, ' ')).resolves.toEqual({ status: 'empty' });
    expect(mockProbe).not.toHaveBeenCalled();

    mockProbe.mockResolvedValueOnce('unreachable');
    await expect(result.current.checkNewAddress(local.id, 'http://10.0.2.2:9999')).resolves.toEqual({
      status: 'unreachable',
    });

    let check: any;
    await act(async () => {
      check = await result.current.checkNewAddress(local.id, 'http://10.0.2.2:8080');
    });
    expect(check).toEqual({ status: 'ok', url: 'http://10.0.2.2:8080/etendo' });
    await act(async () => {
      await result.current.update(local.id, { url: check.url });
    });
    expect(result.current.selected).toMatchObject({ id: local.id, url: 'http://10.0.2.2:8080/etendo' });
    expect(store.getState().user.selectedEnvironmentUrl).toBe('http://10.0.2.2:8080');
  });

  it('on iOS refuses plain http outside the local network without calling it', async () => {
    const { Platform } = require('react-native');
    const original = Platform.OS;
    Platform.OS = 'ios';
    try {
      const { result } = setup();
      let res: any;
      await act(async () => {
        res = await result.current.connect('http://erp.example.com');
      });
      expect(res).toEqual({ status: 'httpsRequired' });
      expect(mockProbe).not.toHaveBeenCalled();

      await act(async () => {
        res = await result.current.connect('http://192.168.0.10:8080');
      });
      expect(res.status).toBe('needsType');
      expect(mockProbe).toHaveBeenCalledWith('http://192.168.0.10:8080/etendo');
    } finally {
      Platform.OS = original;
    }
  });

  it('selects a saved server', async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.add({ url: 'a.example.com', name: 'A', type: 'pro' });
      await result.current.add({ url: 'b.example.com', name: 'B', type: 'pro' });
    });
    const a = result.current.servers.find(s => s.name === 'A')!;
    await act(async () => {
      await result.current.select(a.id);
    });
    expect(result.current.selected?.id).toBe(a.id);
  });
});

describe('store helpers', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    store.dispatch(setServers([]));
    store.dispatch(setSelectedServerId(null));
  });

  it('loads the old list at start and selects the saved server', async () => {
    await AsyncStorage.setItem(
      'storedEnviromentsUrl',
      JSON.stringify(['https://a.example.com/etendo', 'https://b.example.com/etendo']),
    );
    await AsyncStorage.setItem('selectedUrl', 'https://b.example.com/etendo');
    await loadServersIntoStore(store.dispatch);
    expect(store.getState().user.servers).toHaveLength(2);
    expect(store.getState().user.selectedUrl).toBe('https://b.example.com/etendo');
  });

  it('selects the first server when none was selected', async () => {
    await AsyncStorage.setItem('storedEnviromentsUrl', JSON.stringify(['https://a.example.com/etendo']));
    await loadServersIntoStore(store.dispatch);
    expect(store.getState().user.selectedUrl).toBe('https://a.example.com/etendo');
    expect(await AsyncStorage.getItem('selectedServerId')).toBe(store.getState().user.selectedServerId);
  });

  it('adds the demo server and removes it when leaving the demo', async () => {
    await AsyncStorage.setItem('storedEnviromentsUrl', JSON.stringify(['https://a.example.com/etendo']));
    await loadServersIntoStore(store.dispatch);
    await addDemoServer(store.dispatch);
    expect(store.getState().user.servers.map(s => s.id)).toContain('demo');
    expect(store.getState().user.selectedServerId).toBe('demo');

    await removeDemoServer(store.dispatch);
    expect(store.getState().user.servers.map(s => s.id)).not.toContain('demo');
    expect(store.getState().user.selectedUrl).toBe('https://a.example.com/etendo');
  });
});
