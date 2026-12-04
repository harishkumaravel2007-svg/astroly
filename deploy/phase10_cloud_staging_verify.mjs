// VAKYA ASTRO – Phase 10D Cloud Staging End-to-End Verification Script
// Usage: PAGES_URL=https://<project>.pages.dev OWNER_EMAIL=owner@vakyaastro.com OWNER_PASSWORD=... OPERATOR_EMAIL=operator@vakyaastro.com OPERATOR_PASSWORD=... node deploy/phase10_cloud_staging_verify.mjs

const PAGES_URL = (process.env.PAGES_URL || '').replace(/\/$/, '');
if (!PAGES_URL) {
  console.error('PAGES_URL is required (e.g. https://astroly.pages.dev)');
  process.exit(1);
}

const OWNER_EMAIL = process.env.OWNER_EMAIL || 'owner@vakyaastro.com';
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || '';
const OPERATOR_EMAIL = process.env.OPERATOR_EMAIL || 'operator@vakyaastro.com';
const OPERATOR_PASSWORD = process.env.OPERATOR_PASSWORD || '';

async function main() {
  // 1. Frontend & Backend Health via Cloudflare Pages Functions proxy
  const home = await fetch(PAGES_URL);
  const health = await fetch(`${PAGES_URL}/api/health`);
  const ready = await fetch(`${PAGES_URL}/api/health/ready`);
  const readyJson = await ready.json();
  if (home.status !== 200 || health.status !== 200 || ready.status !== 200 || readyJson.db !== 'connected') {
    throw new Error(`Staging health check failed: home=${home.status}, health=${health.status}, ready=${ready.status}`);
  }

  // 2. CSRF & Same-Origin Cookie Check
  const csrfRes = await fetch(`${PAGES_URL}/api/auth/csrf-token`);
  const { csrfToken } = await csrfRes.json();
  const setCookie = csrfRes.headers.get('set-cookie') || '';
  const cookiePair = setCookie.split(';')[0];
  if (!csrfToken) throw new Error('CSRF token missing');

  // 3. Native Vakya Panchangam (and CSRF enforcement if cookie present)
  const pan = await fetch(`${PAGES_URL}/api/panchangam/daily`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookiePair ? { Cookie: cookiePair, 'x-csrf-token': csrfToken } : {}),
    },
    body: JSON.stringify({ date: '2026-12-02', locationName: 'Chennai, India', latitude: 13.0827, longitude: 80.2707, method: 'VAKYA' }),
  });
  if (pan.status !== 200) throw new Error(`Panchangam failed: ${pan.status}`);

  if (OWNER_PASSWORD && OPERATOR_PASSWORD) {
    // 4. Operator RBAC check
    const opLogin = await (await fetch(`${PAGES_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: OPERATOR_EMAIL, password: OPERATOR_PASSWORD }),
    })).json();
    const opUsers = await fetch(`${PAGES_URL}/api/admin/users`, { headers: { Authorization: `Bearer ${opLogin.token}` } });
    if (opUsers.status !== 403) throw new Error(`Operator RBAC check failed: ${opUsers.status}`);

    // 5. Owner Login -> Customer CRUD -> Jathagam -> Tamil PDF -> Single-use Ticket -> Encrypted Backup Export -> Cleanup
    const ownerLogin = await (await fetch(`${PAGES_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: OWNER_EMAIL, password: OWNER_PASSWORD }),
    })).json();
    const authHdr = { Authorization: `Bearer ${ownerLogin.token}`, 'Content-Type': 'application/json' };

    const custRes = await fetch(`${PAGES_URL}/api/customers`, {
      method: 'POST',
      headers: authHdr,
      body: JSON.stringify({ fullName: 'Phase 10 Cloud Staging Client', phone: `+91 95${Date.now().toString().slice(-8)}` }),
    });
    const custJson = await custRes.json();
    if (custRes.status !== 201) throw new Error(`Customer create failed: ${custRes.status}`);

    const jathRes = await fetch(`${PAGES_URL}/api/jathagam/generate`, {
      method: 'POST',
      headers: authHdr,
      body: JSON.stringify({
        customerId: custJson.customer.id,
        saveToDatabase: true,
        name: 'Phase 10 Cloud Staging Client',
        birthDate: '1994-06-15',
        birthTime: '06:30:00',
        birthPlace: 'Chennai, India',
        latitude: 13.0827,
        longitude: 80.2707,
        calculationMethod: 'VAKYA',
      }),
    });
    const jathJson = await jathRes.json();
    if (jathRes.status !== 200) throw new Error(`Jathagam failed: ${jathRes.status}`);

    const pdfRes = await fetch(`${PAGES_URL}/api/reports/pdf`, {
      method: 'POST',
      headers: authHdr,
      body: JSON.stringify({
        reportType: 'JATHAGAM',
        language: 'ta',
        title: 'Phase 10 Tamil PDF',
        customerId: custJson.customer.id,
        chartId: jathJson.chartId,
        payload: jathJson.chart,
      }),
    });
    const pdfJson = await pdfRes.json();
    if (pdfRes.status !== 201) throw new Error(`PDF create failed: ${pdfRes.status}`);

    const ticketRes = await (await fetch(`${PAGES_URL}/api/reports/pdf-ticket`, {
      method: 'POST',
      headers: authHdr,
      body: JSON.stringify({ fileName: pdfJson.report.fileName }),
    })).json();
    const dl = await fetch(`${PAGES_URL}${pdfJson.report.storagePath}?ticket=${encodeURIComponent(ticketRes.ticket)}`);
    if (dl.status !== 200) throw new Error(`PDF ticket download failed: ${dl.status}`);

    const bkp = await fetch(`${PAGES_URL}/api/admin/backups/encrypted/export`, { method: 'POST', headers: authHdr });
    const bkpJson = await bkp.json();
    if (bkp.status !== 200 || bkpJson.algorithm !== 'aes-256-gcm') throw new Error(`Encrypted backup export failed: ${bkp.status}`);

    await fetch(`${PAGES_URL}/api/customers/${custJson.customer.id}`, { method: 'DELETE', headers: authHdr });
  }

  console.log('PHASE10_CLOUD_STAGING_VERIFIED:', { pagesUrl: PAGES_URL, db: readyJson.db });
}

main().catch((err) => { console.error(err); process.exit(1); });
