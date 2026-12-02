import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from './app.js';
import { prisma } from './prisma/client.js';
import { seedDatabase } from './prisma/seed.js';
import { generateNumericOtp, sha256Hex, validateStrongPassword } from './services/securityService.js';
import { generateTotpCode } from './services/totpService.js';

let testUserId = '';
const testEmail = `sec_audit_${Date.now()}@vakyaastro.com`;
const strongPass1 = 'VakyaAstro#2026!A1';
const strongPass2 = 'VakyaAstro#2026!B2';

beforeAll(async () => {
  await seedDatabase();
  const role = await prisma.role.findUnique({ where: { name: 'OPERATOR' } });
  const hash = await bcrypt.hash(strongPass1, 10);
  const u = await prisma.user.create({
    data: {
      email: testEmail,
      name: 'Security Audit User',
      passwordHash: hash,
      roleId: role!.id,
    },
  });
  testUserId = u.id;
});

afterAll(async () => {
  await prisma.user.delete({ where: { id: testUserId } }).catch(() => {});
});

describe('Phase 4 Step B – Authentication, Sessions, Lockout, OTP, 2FA & PDF Security', () => {
  it('validates strong password policy (>=12 chars, upper, lower, digit, special)', () => {
    expect(validateStrongPassword('Short1!').valid).toBe(false);
    expect(validateStrongPassword('alllowercase123!').valid).toBe(false);
    expect(validateStrongPassword('NoSpecialChar123').valid).toBe(false);
    expect(validateStrongPassword(strongPass1).valid).toBe(true);
  });

  it('tracks UserSession on login, lists sessions, revokes individual session, and rejects revoked token', async () => {
    const l1 = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass1, deviceInfo: 'Device-1' });
    expect(l1.status).toBe(200);
    const t1 = l1.body.token;

    const l2 = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass1, deviceInfo: 'Device-2' });
    expect(l2.status).toBe(200);
    const t2 = l2.body.token;

    const list = await request(app).get('/api/auth/sessions').set('Authorization', `Bearer ${t1}`);
    expect(list.status).toBe(200);
    expect(list.body.sessions.length).toBeGreaterThanOrEqual(2);

    const otherSession = list.body.sessions.find((s: any) => !s.isCurrent);
    const rev = await request(app).delete(`/api/auth/sessions/${otherSession.id}`).set('Authorization', `Bearer ${t1}`);
    expect(rev.status).toBe(200);

    // Revoked session token t2 must be rejected with 401
    const me2 = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${t2}`);
    expect(me2.status).toBe(401);

    // Logout current session t1
    const lo = await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${t1}`);
    expect(lo.status).toBe(200);
    const me1 = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${t1}`);
    expect(me1.status).toBe(401);
  });

  it('supports logout-all across all active sessions and rejects expired sessions', async () => {
    const l1 = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass1 });
    const l2 = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass1 });
    expect(l1.status).toBe(200);
    expect(l2.status).toBe(200);

    const loAll = await request(app).post('/api/auth/logout-all').set('Authorization', `Bearer ${l1.body.token}`);
    expect(loAll.status).toBe(200);
    expect(loAll.body.revokedCount).toBeGreaterThanOrEqual(2);

    const check2 = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${l2.body.token}`);
    expect(check2.status).toBe(401);

    // Expired session in DB rejected
    const l3 = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass1 });
    const me3 = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${l3.body.token}`);
    await prisma.userSession.update({
      where: { id: me3.body.user.sessionId },
      data: { expiresAt: new Date(Date.now() - 10_000) },
    });
    const expiredCheck = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${l3.body.token}`);
    expect(expiredCheck.status).toBe(401);
  });

  it('locks account after 5 failed login attempts (423) and resets on valid unlock', async () => {
    for (let i = 0; i < 4; i++) {
      const bad = await request(app).post('/api/auth/login').send({ email: testEmail, password: 'WrongPassword!1' });
      expect(bad.status).toBe(401);
    }
    const fifth = await request(app).post('/api/auth/login').send({ email: testEmail, password: 'WrongPassword!1' });
    expect(fifth.status).toBe(423);

    const lockedLogin = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass1 });
    expect(lockedLogin.status).toBe(423);

    // Unlock for subsequent tests
    await prisma.user.update({ where: { id: testUserId }, data: { failedLoginAttempts: 0, lockedUntil: null } });
  });

  it('returns generic forgot-password response, enforces OTP resend/attempt limits, single-use reset token, and password history', async () => {
    const nonExistent = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody_here@example.com' });
    expect(nonExistent.status).toBe(200);

    const fp1 = await request(app).post('/api/auth/forgot-password').send({ email: testEmail });
    expect(fp1.status).toBe(200);
    expect(fp1.body.message).toBe(nonExistent.body.message);
    expect(fp1.body.emailDelivery).toBe('BLOCKED'); // No SMTP/Resend key configured

    // 2 more allowed, 4th blocked with 429
    await request(app).post('/api/auth/forgot-password').send({ email: testEmail });
    await request(app).post('/api/auth/forgot-password').send({ email: testEmail });
    const fp4 = await request(app).post('/api/auth/forgot-password').send({ email: testEmail });
    expect(fp4.status).toBe(429);

    // Create a known hashed OTP directly in DB to test wrong attempts, expiry, and single-use reset
    const knownOtp = generateNumericOtp(6);
    await prisma.otpVerification.create({
      data: {
        userId: testUserId,
        email: testEmail,
        purpose: 'PASSWORD_RESET',
        otpHash: sha256Hex(knownOtp),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const wrongOtp = await request(app).post('/api/auth/verify-otp').send({ email: testEmail, otp: '000000' });
    expect(wrongOtp.status).toBe(400);

    const verifyOk = await request(app).post('/api/auth/verify-otp').send({ email: testEmail, otp: knownOtp });
    expect(verifyOk.status).toBe(200);
    const resetToken = verifyOk.body.resetToken;

    // Reusing old password blocked by PasswordHistory
    const reuse = await request(app).post('/api/auth/reset-password').send({ resetToken, newPassword: strongPass1 });
    expect(reuse.status).toBe(400);

    // Valid new password succeeds
    const resetOk = await request(app).post('/api/auth/reset-password').send({ resetToken, newPassword: strongPass2 });
    expect(resetOk.status).toBe(200);

    // Single-use reset token rejected on second use
    const reuseToken = await request(app).post('/api/auth/reset-password').send({ resetToken, newPassword: 'AnotherStrong#2026!' });
    expect(reuseToken.status).toBe(400);
  });

  it('supports optional TOTP 2FA setup, enable, login with TOTP, and disable', async () => {
    const l1 = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass2 });
    expect(l1.status).toBe(200);
    const tok = l1.body.token;

    const setup = await request(app).post('/api/auth/2fa/setup').set('Authorization', `Bearer ${tok}`);
    expect(setup.status).toBe(200);
    const secret = setup.body.secret;

    const code = generateTotpCode(secret);
    const enable = await request(app).post('/api/auth/2fa/enable').set('Authorization', `Bearer ${tok}`).send({ code });
    expect(enable.status).toBe(200);
    expect(enable.body.recoveryCodes).toHaveLength(8);

    // Login without TOTP rejected
    const no2fa = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass2 });
    expect(no2fa.status).toBe(401);
    expect(no2fa.body.twoFactorRequired).toBe(true);

    // Login with valid TOTP succeeds
    const with2fa = await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: strongPass2, totpCode: generateTotpCode(secret) });
    expect(with2fa.status).toBe(200);

    // Disable 2FA
    const dis = await request(app)
      .post('/api/auth/2fa/disable')
      .set('Authorization', `Bearer ${with2fa.body.token}`)
      .send({ password: strongPass2 });
    expect(dis.status).toBe(200);
  });

  it('protects /storage/pdfs/:fileName with Authorization Bearer or short-lived single-use ?ticket= (never long-lived JWT in URL)', async () => {
    const unauth = await request(app).get('/storage/pdfs/nonexistent.pdf');
    expect(unauth.status).toBe(401);

    const l = await request(app).post('/api/auth/login').send({ email: testEmail, password: strongPass2 });

    // Long-lived JWT in ?token= URL MUST be rejected (401)
    const jwtInUrl = await request(app).get(`/storage/pdfs/nonexistent.pdf?token=${encodeURIComponent(l.body.token)}`);
    expect(jwtInUrl.status).toBe(401);

    // Bearer header passes auth (reaches 404 file check)
    const bearerAuth = await request(app)
      .get('/storage/pdfs/nonexistent.pdf')
      .set('Authorization', `Bearer ${l.body.token}`);
    expect(bearerAuth.status).toBe(404);

    // Short-lived single-use ticket passes once, then rejected on reuse
    const ticketRes = await request(app)
      .post('/api/reports/pdf-ticket')
      .set('Authorization', `Bearer ${l.body.token}`)
      .send({ fileName: 'nonexistent.pdf' });
    expect(ticketRes.status).toBe(200);
    const ticket = ticketRes.body.ticket;

    const firstUse = await request(app).get(`/storage/pdfs/nonexistent.pdf?ticket=${encodeURIComponent(ticket)}`);
    expect(firstUse.status).toBe(404); // Auth succeeded
    const secondUse = await request(app).get(`/storage/pdfs/nonexistent.pdf?ticket=${encodeURIComponent(ticket)}`);
    expect(secondUse.status).toBe(401); // Single-use ticket rejected on reuse
  });
});
