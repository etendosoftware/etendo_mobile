import {
  displayServerUrl,
  isLocalServerUrl,
  needsHttpsOnIos,
  isValidServerUrl,
  normalizeServerUrl,
  serverContextPath,
  serverHost,
  serverOrigin,
} from '../../src/servers/url';

describe('normalizeServerUrl', () => {
  it.each([
    ['erp.example.com', 'https://erp.example.com/etendo'],
    ['  erp.example.com  ', 'https://erp.example.com/etendo'],
    ['https://erp.example.com', 'https://erp.example.com/etendo'],
    ['https://erp.example.com/', 'https://erp.example.com/etendo'],
    ['https://erp.example.com/etendo', 'https://erp.example.com/etendo'],
    ['https://erp.example.com/etendo/', 'https://erp.example.com/etendo'],
    ['HTTPS://ERP.Example.com/etendo', 'https://erp.example.com/etendo'],
    ['erp.example.com/etendo?x=1#top', 'https://erp.example.com/etendo'],
    ['http://10.0.2.2:8080', 'http://10.0.2.2:8080/etendo'],
    ['http://localhost:8080/openbravo/', 'http://localhost:8080/openbravo'],
    ['https://demo.etendo.cloud/etendo/', 'https://demo.etendo.cloud/etendo'],
  ])('%s -> %s', (input, expected) => {
    expect(normalizeServerUrl(input)).toBe(expected);
  });

  it('writes the same server the same way, so it is not duplicated', () => {
    const variants = [
      'erp.example.com',
      'https://erp.example.com',
      'https://erp.example.com/',
      'erp.example.com/etendo/',
    ];
    expect(new Set(variants.map(normalizeServerUrl)).size).toBe(1);
  });

  it('returns an empty string for empty input', () => {
    expect(normalizeServerUrl('')).toBe('');
    expect(normalizeServerUrl('   ')).toBe('');
    expect(normalizeServerUrl(undefined as any)).toBe('');
  });
});

describe('isValidServerUrl', () => {
  it('accepts hosts, IPs and ports', () => {
    expect(isValidServerUrl('https://erp.example.com/etendo')).toBe(true);
    expect(isValidServerUrl('http://10.0.2.2:8080/etendo')).toBe(true);
  });

  it('rejects anything without a usable host', () => {
    expect(isValidServerUrl('')).toBe(false);
    expect(isValidServerUrl('https://erp example/etendo')).toBe(false);
    expect(isValidServerUrl('https://.example.com/etendo')).toBe(false);
  });
});

describe('server URL parts', () => {
  const url = 'https://erp.example.com:8443/etendo';

  it('splits origin and context path', () => {
    expect(serverOrigin(url)).toBe('https://erp.example.com:8443');
    expect(serverContextPath(url)).toBe('/etendo');
  });

  it('gives the bare host and a display URL', () => {
    expect(serverHost(url)).toBe('erp.example.com');
    expect(displayServerUrl(url)).toBe('erp.example.com:8443/etendo');
  });

  it('keeps http:// in the display URL so it round-trips when edited', () => {
    const local = normalizeServerUrl('http://10.0.2.2:8080');
    expect(displayServerUrl(local)).toBe('http://10.0.2.2:8080/etendo');
    expect(normalizeServerUrl(displayServerUrl(local))).toBe(local);
    expect(normalizeServerUrl(displayServerUrl(url))).toBe(url);
  });

  it('handles empty values', () => {
    expect(serverOrigin('')).toBe('');
    expect(serverContextPath('')).toBe('');
    expect(displayServerUrl(undefined as any)).toBe('');
  });
});

describe('isLocalServerUrl / needsHttpsOnIos', () => {
  it.each([
    'http://localhost:8080/etendo',
    'http://127.0.0.1:8080/etendo',
    'http://10.0.2.2:8080/etendo',
    'http://172.16.0.5/etendo',
    'http://172.31.255.1/etendo',
    'http://192.168.0.10:8080/etendo',
    'http://erp.local/etendo',
    'http://erpserver:8080/etendo',
  ])('treats %s as local network', url => {
    expect(isLocalServerUrl(url)).toBe(true);
    expect(needsHttpsOnIos(url)).toBe(false);
  });

  it.each([
    'http://erp.example.com/etendo',
    'http://172.32.0.1/etendo',
    'http://190.15.148.133/etendo',
    'http://192.169.0.1/etendo',
  ])('requires https on iOS for %s', url => {
    expect(isLocalServerUrl(url)).toBe(false);
    expect(needsHttpsOnIos(url)).toBe(true);
  });

  it('never blocks https', () => {
    expect(needsHttpsOnIos('https://erp.example.com/etendo')).toBe(false);
    expect(needsHttpsOnIos('')).toBe(false);
  });
});

describe('normalizeServerUrl trailing slashes', () => {
  it('drops any number of trailing slashes quickly', () => {
    expect(normalizeServerUrl('erp.example.com/etendo///')).toBe('https://erp.example.com/etendo');
    const started = Date.now();
    expect(normalizeServerUrl(`erp.example.com${'/'.repeat(50000)}x`)).toMatch(/x$/);
    expect(normalizeServerUrl(`erp.example.com/etendo${'/'.repeat(50000)}`)).toBe(
      'https://erp.example.com/etendo',
    );
    expect(Date.now() - started).toBeLessThan(1000);
  });
});
