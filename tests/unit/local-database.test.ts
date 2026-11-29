import { afterEach, expect, it, vi } from 'vitest';
import { requestApi } from '../../apps/web/src/lib/transport';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each(['development', 'production'])(
  'uses the server database API in %s, including on localhost',
  async (mode) => {
    vi.stubEnv('NODE_ENV', mode);
    vi.stubGlobal('window', { location: { hostname: '127.0.0.1' } });
    const fetch = vi.fn(async () => Response.json({ status: 200, data: { source: 'database' } }));
    vi.stubGlobal('fetch', fetch);
    expect(await requestApi('/api/party', '/auth/invite', null, { family: '123456' })).toEqual({
      source: 'database',
    });
    expect(fetch).toHaveBeenCalledOnce();
    const [url, options] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/party');
    expect(options.credentials).toBe('same-origin');
  },
);

it('surfaces database failures instead of substituting empty preview data', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ status: 503, data: { error: 'Database unavailable' } })),
  );
  await expect(requestApi('/api/party', '/invitation', '123456')).rejects.toThrow(
    'Database unavailable',
  );
});
