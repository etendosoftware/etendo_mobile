import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEMO_SERVER_ID,
  DEMO_SERVER_URL,
  LEGACY_SERVERS_KEY,
  SELECTED_SERVER_KEY,
  SERVERS_KEY,
  guessServerType,
  legacyServerEntries,
  loadStoredServers,
  migrateLegacyServers,
  saveStoredServers,
} from '../../src/servers/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
describe('guessServerType', () => {
  it.each([
    ['https://demo.etendo.cloud/etendo', 'demo'],
    ['http://10.0.2.2:8080/etendo', 'dev'],
    ['http://localhost:8080/etendo', 'dev'],
    ['http://192.168.1.20/etendo', 'dev'],
    ['https://erp-test.example.com/etendo', 'test'],
    ['https://qa.example.com/etendo', 'test'],
    ['https://staging.example.com/etendo', 'test'],
    ['https://erp.example.com/etendo', 'pro'],
    ['https://contest.example.com/etendo', 'pro'],
  ])('%s is %s', (url, type) => {
    expect(guessServerType(url)).toBe(type);
  });
});

describe('migrateLegacyServers', () => {
  it('keeps every server and the selected one', () => {
    const result = migrateLegacyServers(
      ['https://erp.example.com/etendo', 'https://erp-test.example.com/etendo/'],
      'https://erp-test.example.com/etendo/',
    );
    expect(result.servers.map(s => s.url)).toEqual([
      'https://erp.example.com/etendo',
      'https://erp-test.example.com/etendo',
    ]);
    expect(result.servers.map(s => s.type)).toEqual(['pro', 'test']);
    expect(result.servers[0].name).toBe('erp.example.com');
    expect(result.selectedId).toBe(result.servers[1].id);
  });

  it('drops duplicates written differently and empty entries', () => {
    const result = migrateLegacyServers(
      ['erp.example.com', 'https://erp.example.com/', '', 'https://erp.example.com/etendo'],
      null,
    );
    expect(result.servers).toHaveLength(1);
    expect(result.selectedId).toBeNull();
  });

  it('turns the demo URL into the demo server', () => {
    const result = migrateLegacyServers(['https://demo.etendo.cloud/etendo/'], null);
    expect(result.servers[0]).toMatchObject({ id: DEMO_SERVER_ID, type: 'demo', url: DEMO_SERVER_URL });
  });

  it('handles a missing list', () => {
    expect(migrateLegacyServers(undefined as any, null)).toEqual({ servers: [], selectedId: null });
  });
});

describe('loadStoredServers / saveStoredServers', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('migrates the old list the first time and saves it in the new format', async () => {
    await AsyncStorage.setItem(
      LEGACY_SERVERS_KEY,
      JSON.stringify(['http://10.0.2.2:8080/etendo', 'https://erp.example.com/etendo']),
    );
    await AsyncStorage.setItem('selectedUrl', 'https://erp.example.com/etendo');

    const result = await loadStoredServers();

    expect(result.servers).toHaveLength(2);
    expect(result.servers.find(s => s.id === result.selectedId)?.url).toBe(
      'https://erp.example.com/etendo',
    );
    expect(JSON.parse((await AsyncStorage.getItem(SERVERS_KEY)) as string)).toHaveLength(2);
    expect(await AsyncStorage.getItem(SELECTED_SERVER_KEY)).toBe(result.selectedId);
  });

  it('reads the new format and ignores an unknown selection', async () => {
    const servers = [{ id: 'a', name: 'A', type: 'pro', url: 'https://a.example.com/etendo' }];
    await AsyncStorage.setItem(SERVERS_KEY, JSON.stringify(servers));
    await AsyncStorage.setItem(SELECTED_SERVER_KEY, 'missing');

    expect(await loadStoredServers()).toEqual({ servers, selectedId: null });
  });

  it('survives corrupted data', async () => {
    await AsyncStorage.setItem(SERVERS_KEY, '{not json');
    expect(await loadStoredServers()).toEqual({ servers: [], selectedId: null });
  });

  it('keeps the plain URL list for older app versions', async () => {
    await saveStoredServers({
      servers: [{ id: 'a', name: 'A', type: 'pro', url: 'https://a.example.com/etendo' }],
      selectedId: null,
    });
    expect(JSON.parse((await AsyncStorage.getItem(LEGACY_SERVERS_KEY)) as string)).toEqual([
      'https://a.example.com/etendo',
    ]);
    expect(await AsyncStorage.getItem(SELECTED_SERVER_KEY)).toBeNull();
  });
});

describe('legacyServerEntries', () => {
  it('writes the keys the sub-app loader reads', () => {
    expect(
      legacyServerEntries({ id: 'a', name: 'A', type: 'pro', url: 'https://a.example.com/etendo' }),
    ).toEqual([
      ['selectedUrl', 'https://a.example.com/etendo'],
      ['baseUrl', 'https://a.example.com/etendo'],
      ['selectedEnvironmentUrl', 'https://a.example.com'],
      ['contextPathUrl', '/etendo'],
    ]);
  });
});

describe('newServerId', () => {
  it('gives a different id on every call, even in the same millisecond', () => {
    const { newServerId } = require('../../src/servers/storage');
    const ids = new Set(Array.from({ length: 50 }, () => newServerId()));
    expect(ids.size).toBe(50);
  });
});
