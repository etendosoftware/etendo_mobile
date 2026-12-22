import {
  fetchServerInfo,
  fetchWithTimeout,
  probeServer,
  serverLogoUrl,
} from '../../src/servers/connection';

const response = (status: number, challenge = '') => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: (name: string) => (name.toLowerCase() === 'www-authenticate' ? challenge : null) },
});

describe('probeServer', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
  });

  it('is ok when the DAL web services ask for Openbravo credentials', async () => {
    global.fetch = jest.fn().mockResolvedValue(response(401, 'Basic realm="Openbravo"')) as any;
    await expect(probeServer('http://10.0.2.2:8080/etendo')).resolves.toBe('ok');
    expect(global.fetch).toHaveBeenCalledWith(
      'http://10.0.2.2:8080/etendo/ws/dal/',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('is notEtendo for any other answer', async () => {
    global.fetch = jest.fn().mockResolvedValue(response(200)) as any;
    await expect(probeServer('https://example.com/etendo')).resolves.toBe('notEtendo');
    global.fetch = jest.fn().mockResolvedValue(response(401, 'Basic realm="Other"')) as any;
    await expect(probeServer('https://example.com/etendo')).resolves.toBe('notEtendo');
    global.fetch = jest.fn().mockResolvedValue(response(404)) as any;
    await expect(probeServer('https://example.com/etendo')).resolves.toBe('notEtendo');
  });

  it('is unreachable on network errors', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network request failed')) as any;
    await expect(probeServer('https://down.example.com/etendo')).resolves.toBe('unreachable');
  });

  it('gives up after the time limit', async () => {
    jest.useFakeTimers();
    global.fetch = jest.fn(
      (_url: string, init: any) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    ) as any;
    const pending = fetchWithTimeout('https://slow.example.com', {}, 1000);
    jest.advanceTimersByTime(1000);
    await expect(pending).rejects.toThrow('Aborted');
  });
});

describe('server info', () => {
  it('builds the logo URL', () => {
    expect(serverLogoUrl('https://a.example.com/etendo')).toBe(
      'https://a.example.com/etendo/utility/ShowImageLogo?logo=yourcompanylogin',
    );
  });

  it('reports nothing until the ERP offers the service', async () => {
    await expect(fetchServerInfo('https://a.example.com/etendo')).resolves.toEqual({});
  });
});
