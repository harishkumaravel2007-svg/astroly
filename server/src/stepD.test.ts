import fs from 'node:fs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from './app.js';
import { prisma } from './prisma/client.js';
import { seedDatabase } from './prisma/seed.js';
import {
  createEncryptedBackup,
  decryptAndVerifyBackupFile,
  enforceBackupRetention,
  restoreFromEncryptedBackup,
  setRetentionCount,
  verifyRestoreInIsolatedDb,
} from './services/backupService.js';
import { validateProductionSecrets } from './services/securityService.js';

let ownerToken = '';
let operatorToken = '';
const createdBackupIds: string[] = [];
const createdLicenseIds: string[] = [];

beforeAll(async () => {
  await seedDatabase();
  const oLogin = await request(app).post('/api/auth/login').send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' });
  ownerToken = oLogin.body.token;
  const opLogin = await request(app).post('/api/auth/login').send({ email: 'operator@vakyaastro.com', password: 'Vakya@2026' });
  operatorToken = opLogin.body.token;
});

afterAll(async () => {
  for (const id of createdLicenseIds) {
    await prisma.license.delete({ where: { id } }).catch(() => {});
  }
  for (const id of createdBackupIds) {
    const b = await prisma.backupRecord.findUnique({ where: { id } });
    if (b && fs.existsSync(b.storagePath)) fs.unlinkSync(b.storagePath);
    await prisma.backupRecord.delete({ where: { id } }).catch(() => {});
  }
});

describe('Phase 4 Step D – Security Hardening, Encrypted Backup & Commercial Licensing', () => {
  it('sets Helmet CSP & security headers, enforces CORS allowlist, and rejects missing CSRF token when cookie is present', async () => {
    const h = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    expect(h.status).toBe(200);
    expect(h.headers['content-security-policy']).toContain("default-src 'self'");
    expect(h.headers['x-content-type-options']).toBe('nosniff');
    expect(h.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    // Disallowed CORS origin
    const badCors = await request(app).get('/api/health').set('Origin', 'https://evil-domain.example');
    expect(badCors.status).toBe(500); // CORS error middleware

    // CSRF rejection when cookie is sent without matching x-csrf-token
    const csrfTokenRes = await request(app).get('/api/auth/csrf-token');
    expect(csrfTokenRes.status).toBe(200);
    const cookieHeader = csrfTokenRes.headers['set-cookie']?.[0]?.split(';')[0] || '';
    const badCsrf = await request(app)
      .post('/api/panchangam/daily')
      .set('Cookie', cookieHeader)
      .send({ date: '2026-12-01', locationName: 'Chennai, India', latitude: 13.08, longitude: 80.27, method: 'VAKYA' });
    expect(badCsrf.status).toBe(403);

    // Matching x-csrf-token succeeds
    const goodCsrf = await request(app)
      .post('/api/panchangam/daily')
      .set('Cookie', cookieHeader)
      .set('x-csrf-token', csrfTokenRes.body.csrfToken)
      .send({ date: '2026-12-01', locationName: 'Chennai, India', latitude: 13.08, longitude: 80.27, method: 'VAKYA' });
    expect(goodCsrf.status).toBe(200);
  });

  it('validates production secrets and blocks unauthorized backup & license administration', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevBk = process.env.BACKUP_ENCRYPTION_KEY;
    process.env.NODE_ENV = 'production';
    process.env.BACKUP_ENCRYPTION_KEY = '';
    expect(() => validateProductionSecrets()).toThrow();
    process.env.NODE_ENV = prevEnv;
    process.env.BACKUP_ENCRYPTION_KEY = prevBk;

    expect((await request(app).post('/api/admin/backups/encrypted').set('Authorization', `Bearer ${operatorToken}`)).status).toBe(403);
    expect((await request(app).post('/api/admin/licenses').set('Authorization', `Bearer ${operatorToken}`).send({ planType: 'TRIAL' })).status).toBe(403);
  });

  it('creates AES-256-GCM encrypted backup, detects tampering & wrong key, verifies in isolated DB, and enforces retention', async () => {
    const bkRes = await request(app)
      .post('/api/admin/backups/encrypted')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(bkRes.status).toBe(201);
    const backup = bkRes.body.backup;
    createdBackupIds.push(backup.id);
    expect(backup.encrypted).toBe(true);
    expect(backup.status).toBe('VERIFIED');

    // Wrong key rejected
    expect(() => decryptAndVerifyBackupFile(backup.storagePath, 'wrong-key-1234567890')).toThrow();

    // Verify isolated DB restore
    const iso = await verifyRestoreInIsolatedDb(backup.id);
    expect(iso.verified).toBe(true);
    expect(iso.isolatedCustomerCount).toBeGreaterThanOrEqual(2);

    // Full restore (creates PRE_RESTORE backup + restores)
    const rest = await restoreFromEncryptedBackup(backup.id, (await prisma.user.findFirst())!.id);
    expect(rest.restored).toBe(true);
    createdBackupIds.push(rest.preRestoreBackupId);

    // Tamper detection
    const origContent = fs.readFileSync(backup.storagePath, 'utf8');
    const tampered = JSON.parse(origContent);
    tampered.checksumSha256 = '0'.repeat(64);
    fs.writeFileSync(backup.storagePath, JSON.stringify(tampered), 'utf8');
    expect(() => decryptAndVerifyBackupFile(backup.storagePath)).toThrow();
    fs.writeFileSync(backup.storagePath, origContent, 'utf8');

    // Retention policy
    await setRetentionCount(1);
    const b2 = await createEncryptedBackup({ triggerType: 'MANUAL' });
    createdBackupIds.push(b2.id);
    await enforceBackupRetention();
    const remaining = await prisma.backupRecord.count({ where: { triggerType: { not: 'PRE_RESTORE' } } });
    expect(remaining).toBeLessThanOrEqual(1);
    await setRetentionCount(10);
  }, 180000);

  it('manages Trial/Monthly/Yearly licenses, device limits, duplicate activation, offline grace, revocation, clock tamper, and rejects fake payment', async () => {
    // Reject fake VERIFIED_GATEWAY without gateway configured
    const fakePay = await request(app)
      .post('/api/admin/licenses')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ planType: 'YEARLY', paymentStatus: 'VERIFIED_GATEWAY' });
    expect(fakePay.status).toBe(400);

    // Issue Trial (maxDevices: 1)
    const trialRes = await request(app)
      .post('/api/admin/licenses')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ planType: 'TRIAL', paymentStatus: 'TRIAL', maxDevices: 1, offlineGraceDays: 3 });
    expect(trialRes.status).toBe(201);
    const licId = trialRes.body.license.id;
    const rawKey = trialRes.body.licenseKey;
    createdLicenseIds.push(licId);

    // Activate Device 1
    const act1 = await request(app).post('/api/licenses/activate').send({ licenseKey: rawKey, deviceId: 'DEV-001', deviceLabel: 'Desk-1' });
    expect(act1.status).toBe(200);
    expect(act1.body.duplicate).toBe(false);

    // Duplicate activation on same device is idempotent
    const act1Dup = await request(app).post('/api/licenses/activate').send({ licenseKey: rawKey, deviceId: 'DEV-001' });
    expect(act1Dup.status).toBe(200);
    expect(act1Dup.body.duplicate).toBe(true);

    // Device 2 exceeds limit (1)
    const act2 = await request(app).post('/api/licenses/activate').send({ licenseKey: rawKey, deviceId: 'DEV-002' });
    expect(act2.status).toBe(403);

    // Server-side verify
    const ver1 = await request(app).post('/api/licenses/verify').send({ licenseKey: rawKey, deviceId: 'DEV-001' });
    expect(ver1.status).toBe(200);
    expect(ver1.body.valid).toBe(true);

    // Clock rollback detection
    const tamperClock = await request(app)
      .post('/api/licenses/verify')
      .send({ licenseKey: rawKey, deviceId: 'DEV-001', clientClockMs: Date.now() - 3600_000 });
    expect(tamperClock.status).toBe(403);
    expect(tamperClock.body.reason).toBe('CLOCK_TAMPER_DETECTED');

    // Offline grace period when expired 1 day ago (offlineGraceDays = 3)
    await prisma.license.update({ where: { id: licId }, data: { expiresAt: new Date(Date.now() - 86400 * 1000) } });
    const grace = await request(app).post('/api/licenses/verify').send({ licenseKey: rawKey, deviceId: 'DEV-001' });
    expect(grace.status).toBe(200);
    expect(grace.body.inGracePeriod).toBe(true);

    // Revoke license
    const rev = await request(app).post(`/api/admin/licenses/${licId}/revoke`).set('Authorization', `Bearer ${ownerToken}`);
    expect(rev.status).toBe(200);
    const verRev = await request(app).post('/api/licenses/verify').send({ licenseKey: rawKey, deviceId: 'DEV-001' });
    expect(verRev.status).toBe(403);
    expect(verRev.body.reason).toBe('REVOKED');
  });
});
