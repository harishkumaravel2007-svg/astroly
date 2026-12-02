import { getIntegrationsState, updateProviderState } from './integrationConfigService.js';

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

let tokenCache: CachedToken | null = null;

export class ProkeralaApiError extends Error {
  constructor(
    public readonly code:
      | 'NOT_CONFIGURED'
      | 'DISABLED'
      | 'AUTH_FAILED'
      | 'INSUFFICIENT_CREDITS'
      | 'RATE_LIMITED'
      | 'TIMEOUT'
      | 'UPSTREAM_ERROR',
    message: string,
    public readonly httpStatus = 502
  ) {
    super(message);
  }
}

function getConfig() {
  return {
    clientId: process.env.PROKERALA_CLIENT_ID?.trim() || '',
    clientSecret: process.env.PROKERALA_CLIENT_SECRET?.trim() || '',
    tokenUrl: process.env.PROKERALA_TOKEN_URL?.trim() || 'https://api.prokerala.com/token',
    baseUrl: (process.env.PROKERALA_BASE_URL?.trim() || 'https://api.prokerala.com/v2').replace(/\/+$/, ''),
  };
}

export function clearProkeralaTokenCache() {
  tokenCache = null;
}

async function getAccessToken(forceRefresh = false): Promise<string> {
  const { clientId, clientSecret, tokenUrl } = getConfig();
  if (!clientId || !clientSecret) {
    await updateProviderState('prokerala', {
      status: 'NOT_CONFIGURED',
      lastError: 'PROKERALA_CLIENT_ID or PROKERALA_CLIENT_SECRET is not configured.',
    });
    throw new ProkeralaApiError('NOT_CONFIGURED', 'Prokerala API credentials are not configured.', 400);
  }

  const state = await getIntegrationsState();
  if (!state.prokerala.enabled) {
    throw new ProkeralaApiError('DISABLED', 'Prokerala integration is disabled by Owner.', 403);
  }

  if (!forceRefresh && tokenCache && Date.now() < tokenCache.expiresAtMs - 60_000) {
    return tokenCache.accessToken;
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  let resp: Response;
  try {
    resp = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err: any) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    const msg = isTimeout ? 'Prokerala OAuth token request timed out.' : 'Network error connecting to Prokerala OAuth.';
    await updateProviderState('prokerala', { status: 'ERROR', lastError: msg });
    throw new ProkeralaApiError(isTimeout ? 'TIMEOUT' : 'UPSTREAM_ERROR', msg, 504);
  }

  if (!resp.ok) {
    const isAuth = resp.status === 401 || resp.status === 400;
    const msg = isAuth
      ? 'Prokerala OAuth authentication failed (invalid Client ID or Client Secret).'
      : `Prokerala OAuth error (HTTP ${resp.status}).`;
    await updateProviderState('prokerala', { status: isAuth ? 'AUTH_FAILED' : 'ERROR', lastError: msg });
    throw new ProkeralaApiError('AUTH_FAILED', msg, resp.status === 401 ? 401 : 502);
  }

  const data = (await resp.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    await updateProviderState('prokerala', { status: 'ERROR', lastError: 'Prokerala OAuth response missing access_token.' });
    throw new ProkeralaApiError('AUTH_FAILED', 'Prokerala OAuth response did not include an access token.', 502);
  }

  const ttlSec = Number(data.expires_in || 3600);
  tokenCache = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + ttlSec * 1000,
  };
  return tokenCache.accessToken;
}

async function callProkeralaEndpoint<T = any>(
  endpointPath: string,
  query: Record<string, string | number>,
  retryOn401 = true
): Promise<{ data: T; creditUsage: string | null }> {
  const { baseUrl } = getConfig();
  const token = await getAccessToken(false);

  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    qs.set(k, String(v));
  }

  const url = `${baseUrl}${endpointPath}?${qs.toString()}`;
  let resp: Response;
  try {
    resp = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(12_000),
    });
  } catch (err: any) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    const msg = isTimeout ? `Prokerala API request timed out (${endpointPath}).` : `Network error calling Prokerala (${endpointPath}).`;
    await updateProviderState('prokerala', { status: 'ERROR', lastError: msg });
    throw new ProkeralaApiError(isTimeout ? 'TIMEOUT' : 'UPSTREAM_ERROR', msg, 504);
  }

  if (resp.status === 401 && retryOn401) {
    clearProkeralaTokenCache();
    await getAccessToken(true);
    return callProkeralaEndpoint<T>(endpointPath, query, false);
  }

  const creditRemaining =
    resp.headers.get('x-credit-remaining') ||
    resp.headers.get('x-ratelimit-remaining') ||
    resp.headers.get('ratelimit-remaining');
  const creditLimit = resp.headers.get('x-credit-limit') || resp.headers.get('x-ratelimit-limit');
  const creditUsage = creditRemaining ? `Remaining: ${creditRemaining}${creditLimit ? ` / ${creditLimit}` : ''}` : null;

  if (!resp.ok) {
    let safeMsg = `Prokerala API error (HTTP ${resp.status})`;
    let code: ProkeralaApiError['code'] = 'UPSTREAM_ERROR';
    let stateStatus: 'AUTH_FAILED' | 'INSUFFICIENT_CREDITS' | 'ERROR' = 'ERROR';
    if (resp.status === 401) {
      code = 'AUTH_FAILED';
      stateStatus = 'AUTH_FAILED';
    }
    if (resp.status === 402 || resp.status === 403) {
      code = 'INSUFFICIENT_CREDITS';
      stateStatus = 'INSUFFICIENT_CREDITS';
      safeMsg = 'Insufficient Prokerala API credits or endpoint not included in current plan.';
    }
    if (resp.status === 429) {
      code = 'RATE_LIMITED';
      safeMsg = 'Prokerala API rate limit exceeded. Please retry shortly.';
    }
    await updateProviderState('prokerala', { status: stateStatus, lastError: safeMsg, creditUsage });
    throw new ProkeralaApiError(code, safeMsg, resp.status);
  }

  const json = (await resp.json()) as T;
  await updateProviderState('prokerala', {
    status: 'CONNECTED',
    lastSuccessfulTestAt: new Date().toISOString(),
    lastError: null,
    creditUsage,
  });

  return { data: json, creditUsage };
}

function toProkeralaIso(dateStr: string, timeStr = '06:00:00', timezone = 'Asia/Kolkata'): string {
  const offset = timezone === 'Asia/Kolkata' ? '+05:30' : timezone === 'Asia/Colombo' ? '+05:30' : '+00:00';
  const cleanTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr.slice(0, 8);
  return `${dateStr}T${cleanTime}${offset}`;
}

export async function testProkeralaConnection() {
  const result = await callProkeralaEndpoint('/astrology/panchang', {
    ayanamsa: 1,
    coordinates: '13.0827,80.2707',
    datetime: toProkeralaIso(new Date().toISOString().slice(0, 10), '06:00:00', 'Asia/Kolkata'),
    la: 'en',
  });
  return {
    connected: true,
    provider: 'PROKERALA_V2',
    creditUsage: result.creditUsage,
    testedAt: new Date().toISOString(),
  };
}

export async function fetchProkeralaPanchang(params: {
  date: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  ayanamsa?: number;
  la?: string;
}) {
  const datetime = toProkeralaIso(params.date, '06:00:00', params.timezone);
  const coordinates = `${params.latitude},${params.longitude}`;
  const res = await callProkeralaEndpoint('/astrology/panchang', {
    ayanamsa: params.ayanamsa ?? 1,
    coordinates,
    datetime,
    la: params.la ?? 'en',
  });
  return {
    source: 'PROKERALA_REFERENCE' as const,
    ayanamsa: 'Lahiri (1)',
    disclaimer: 'External Drik-based reference from Prokerala API v2. Native Vakya Panchangam remains the primary system.',
    creditUsage: res.creditUsage,
    raw: res.data,
  };
}

export async function fetchProkeralaKundliPackage(params: {
  birthDate: string;
  birthTime: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  ayanamsa?: number;
  la?: string;
}) {
  const datetime = toProkeralaIso(params.birthDate, params.birthTime, params.timezone);
  const coordinates = `${params.latitude},${params.longitude}`;
  const query = { ayanamsa: params.ayanamsa ?? 1, coordinates, datetime, la: params.la ?? 'en' };

  const [birthDetails, planetPositions, kundli, dashaPeriods] = await Promise.all([
    callProkeralaEndpoint('/astrology/birth-details', query).catch((e) => ({ data: { error: e.message }, creditUsage: null })),
    callProkeralaEndpoint('/astrology/planet-position', query).catch((e) => ({ data: { error: e.message }, creditUsage: null })),
    callProkeralaEndpoint('/astrology/kundli', query).catch((e) => ({ data: { error: e.message }, creditUsage: null })),
    callProkeralaEndpoint('/astrology/dasha-periods', query).catch((e) => ({ data: { error: e.message }, creditUsage: null })),
  ]);

  return {
    source: 'PROKERALA_REFERENCE' as const,
    ayanamsa: 'Lahiri (1)',
    disclaimer: 'External reference data from Prokerala API v2. Native Vakya Jathagam remains primary.',
    birthDetails: birthDetails.data,
    planetPositions: planetPositions.data,
    kundli: kundli.data,
    dashaPeriods: dashaPeriods.data,
  };
}

export async function fetchProkeralaPorutham(params: {
  girlDate: string;
  girlTime: string;
  girlLat: number;
  girlLon: number;
  boyDate: string;
  boyTime: string;
  boyLat: number;
  boyLon: number;
  timezone?: string;
  la?: string;
}) {
  const res = await callProkeralaEndpoint('/astrology/porutham', {
    ayanamsa: 1,
    girl_coordinates: `${params.girlLat},${params.girlLon}`,
    girl_dob: toProkeralaIso(params.girlDate, params.girlTime, params.timezone),
    boy_coordinates: `${params.boyLat},${params.boyLon}`,
    boy_dob: toProkeralaIso(params.boyDate, params.boyTime, params.timezone),
    system: 'tamil',
    la: params.la ?? 'en',
  });
  return {
    source: 'PROKERALA_REFERENCE' as const,
    creditUsage: res.creditUsage,
    raw: res.data,
  };
}
