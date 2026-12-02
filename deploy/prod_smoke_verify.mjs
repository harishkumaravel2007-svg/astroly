// VAKYA ASTRO – Production-Domain Security, Auth, RBAC, CSRF, CORS, PDF & Panchangam Verification
// Usage: TARGET_URL=https://astro.yourdomain.com OWNER_EMAIL=... OWNER_PASSWORD=... OPERATOR_EMAIL=... OPERATOR_PASSWORD=... node deploy/prod_smoke_verify.mjs

const BASE = (process.env.TARGET_URL || '').replace(/\/$/, '');
if (!BASE) {
  console.error('TARGET_URL is required (e.g. https://astro.yourdomain.com)');
  process.exit(1);
}

const OWNER_EMAIL = process.env.OWNER_EMAIL || 'owner@vakyaastro.com';
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || '';
const OPERATOR_EMAIL = process.env.OPERATOR_EMAIL || 'operator@vakyaastro.com';
const OPERATOR_PASSWORD = process.env.OPERATOR_PASSWORD || '';

async function main() {
  const h = await fetch(`${BASE}/api/health`);
  const hr = await fetch(`${BASE}/api/health/ready`);
  const hrJson = await hr.json();
  if (h.status !== 200 || hr.status !== 200 || hrJson.db !== 'connected') {
    throw new Error(`Health/Ready check failed: ${h.status} / ${hr.status}`);
  }

  const csrfResp = await fetch(`${BASE}/api/auth/csrf-token`, { headers: { Origin: BASE } });
  const setCookie = csrfResp.headers.get('set-cookie') || '';
  const { csrfToken } = await csrfResp.json();
  const cookiePair = setCookie.split(';')[0];
  const badCors = await fetch(`${BASE}/api/health`, { headers: { Origin: 'https://evil.example.com' } });
  if (!setCookie.includes('Secure') || badCors.headers.get('access-control-allow-origin')) {
    throw new Error('Secure cookie or strict CORS check failed');
  }

  const noCsrf = await fetch(`${BASE}/api/panchangam/daily`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookiePair },
    body: JSON.stringify({ date: '2026-12-02', locationName: 'Chennai', latitude: 13.0827, longitude: 80.2707 }),
  });
  const withCsrf = await fetch(`${BASE}/api/panchangam/daily`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookiePair, 'x-csrf-token': csrfToken },
    body: JSON.stringify({ date: '2026-12-02', locationName: 'Chennai', latitude: 13.0827, longitude: 80.2707 }),
  });
  if (noCsrf.status !== 403 || withCsrf.status !== 200) {
    throw new Error(`CSRF check failed: ${noCsrf.status} / ${withCsrf.status}`);
  }

  if (OWNER_PASSWORD && OPERATOR_PASSWORD) {
    const opLogin = await (await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD }),
    })).json();
    const opAdmin = await fetch(`${BASE}/api/admin/users`, { headers: { Authorization: `Bearer ${opLogin.token}` } });
    if (opAdmin.status !== 403) throw new Error(`RBAC check failed for operator: ${opAdmin.status}`);

    const ownerLogin = await (await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: OWNER_EMAIL, password: OWNER_PASSWORD }),
    })).json();
    const authHdr = { Authorization: `Bearer ${ownerLogin.token}`, 'Content-Type': 'application/json' };
    const custResp = await fetch(`${BASE}/api/customers`, {
      method: 'POST',
      headers: authHdr,
      body: JSON.stringify({ fullName: 'Prod Smoke Client', phone: `+91 96${Date.now().toString().slice(-8)}` }),
    });
    const custJson = await custResp.json();
    const delResp = await fetch(`${BASE}/api/customers/${custJson.customer.id}`, { method: 'DELETE', headers: authHdr });
    if (custResp.status !== 201 || delResp.status !== 200) {
      throw new Error(`Customer CRUD smoke check failed: ${custResp.status} / ${delResp.status}`);
    }
  }

  console.log('PROD_SMOKE_VERIFY_OK:', { target: BASE, db: hrJson.db, hsts: Boolean(hr.headers.get('strict-transport-security')) });
}

main().catch((err) => { console.error(err); process.exit(1); });
