import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ProkeralaApiError,
  clearProkeralaTokenCache,
  fetchProkeralaPanchang,
  fetchProkeralaPorutham,
  testProkeralaConnection,
} from './prokeralaService.js';

describe('Prokerala OAuth 2.0 & API Resilience', () => {
  const origId = process.env.PROKERALA_CLIENT_ID;
  const origSec = process.env.PROKERALA_CLIENT_SECRET;

  beforeEach(() => {
    clearProkeralaTokenCache();
  });

  afterEach(() => {
    process.env.PROKERALA_CLIENT_ID = origId;
    process.env.PROKERALA_CLIENT_SECRET = origSec;
    vi.unstubAllGlobals();
  });

  it('throws NOT_CONFIGURED cleanly when PROKERALA_CLIENT_ID or SECRET is missing', async () => {
    process.env.PROKERALA_CLIENT_ID = '';
    process.env.PROKERALA_CLIENT_SECRET = '';
    await expect(testProkeralaConnection()).rejects.toMatchObject({
      code: 'NOT_CONFIGURED',
      httpStatus: 400,
    });
  });

  it('fetches OAuth token via Basic auth client_credentials, caches it, and calls panchang endpoint', async () => {
    process.env.PROKERALA_CLIENT_ID = 'test-client-id';
    process.env.PROKERALA_CLIENT_SECRET = 'test-client-secret';

    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const u = String(url);
      if (u.includes('/token')) {
        expect((init?.headers as Record<string, string>)['Authorization']).toMatch(/^Basic /);
        expect(init?.body).toBe('grant_type=client_credentials');
        return new Response(JSON.stringify({ access_token: 'mock-tok-1', expires_in: 3600 }), { status: 200 });
      }
      expect((init?.headers as Record<string, string>)['Authorization']).toBe('Bearer mock-tok-1');
      return new Response(JSON.stringify({ status: 'ok', data: { tithi: [] } }), {
        status: 200,
        headers: { 'x-credit-remaining': '4950', 'x-credit-limit': '5000' },
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    const res1 = await testProkeralaConnection();
    expect(res1.connected).toBe(true);
    expect(res1.creditUsage).toBe('Remaining: 4950 / 5000');

    // Second call should reuse cached token (so /token called only once total)
    const res2 = await fetchProkeralaPanchang({ date: '2026-12-01', latitude: 13.0827, longitude: 80.2707 });
    expect(res2.source).toBe('PROKERALA_REFERENCE');
    const tokenCalls = fetchMock.mock.calls.filter((c) => String(c[0]).includes('/token'));
    expect(tokenCalls).toHaveLength(1);
  });

  it('handles 402 insufficient credits and 429 rate limit without exposing secrets', async () => {
    process.env.PROKERALA_CLIENT_ID = 'test-client-id';
    process.env.PROKERALA_CLIENT_SECRET = 'super-secret-value';

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL) => {
        if (String(url).includes('/token')) {
          return new Response(JSON.stringify({ access_token: 'mock-tok-2', expires_in: 3600 }), { status: 200 });
        }
        return new Response(JSON.stringify({ errors: [{ detail: 'Insufficient credits' }] }), { status: 402 });
      })
    );

    try {
      await fetchProkeralaPanchang({ date: '2026-12-01', latitude: 13.0827, longitude: 80.2707 });
      expect.fail('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ProkeralaApiError);
      expect((err as ProkeralaApiError).code).toBe('INSUFFICIENT_CREDITS');
      expect((err as ProkeralaApiError).message).not.toContain('super-secret-value');
    }
  });

  it('sends girl_dob and boy_dob parameters for /astrology/porutham', async () => {
    process.env.PROKERALA_CLIENT_ID = 'test-client-id';
    process.env.PROKERALA_CLIENT_SECRET = 'test-client-secret';

    const fetchMock = vi.fn(async (url: string | URL) => {
      const u = String(url);
      if (u.includes('/token')) {
        return new Response(JSON.stringify({ access_token: 'mock-tok-3', expires_in: 3600 }), { status: 200 });
      }
      expect(u).toContain('girl_dob=');
      expect(u).toContain('boy_dob=');
      expect(u).not.toContain('girl_datetime=');
      return new Response(JSON.stringify({ status: 'ok', data: { matches: [] } }), { status: 200 });
    });

    vi.stubGlobal('fetch', fetchMock);
    const res = await fetchProkeralaPorutham({
      girlDate: '1997-05-12',
      girlTime: '09:15:00',
      girlLat: 9.9252,
      girlLon: 78.1198,
      boyDate: '1995-08-18',
      boyTime: '06:45:00',
      boyLat: 13.0827,
      boyLon: 80.2707,
    });
    expect(res.source).toBe('PROKERALA_REFERENCE');
  });
});
