import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { z } from 'zod';
import { openApiSpec } from './docs/openapi.js';
import { PRESET_LOCATIONS } from './engines/constants.js';
import { generateJathagam } from './engines/jathagamService.js';
import { evaluateMarriageMatching } from './engines/marriageService.js';
import {
  calculateAnnualObservances,
  calculateMonthlyPanchangam,
  calculatePanchangam,
} from './engines/panchangamService.js';
import { generatePredictions } from './engines/predictionService.js';
import {
  calculateNumerology,
  calculatePrasannam,
  evaluateVastu,
  findMuhurthamDates,
} from './engines/specializedService.js';
import {
  ALL_ROLE_NAMES,
  RoleName,
  logAudit,
  requireAuth,
  requirePermission,
  requireRole,
  signSessionToken,
} from './middleware/auth.js';
import { prisma } from './prisma/client.js';
import {
  generateNumericOtp,
  generateSecureToken,
  sendSecurityEmail,
  sha256Hex,
  validateStrongPassword,
} from './services/securityService.js';
import {
  createReadOnlyShareToken,
  revokeShareToken,
  sanitizeSharedChart,
  verifyReadOnlyShareToken,
} from './services/shareService.js';
import {
  extractBirthDetailsFromDocument,
  transcribeAndParseTamilVoice,
} from './services/horoscopeInputService.js';
import { resolveBirthPlaceCoordinates, searchLocations } from './services/locationService.js';
import {
  buildOtpAuthUri,
  generateBase32Secret,
  generateRecoveryCodes,
  verifyTotpCode,
} from './services/totpService.js';
import {
  generateAstroAiResponse,
  testGeminiConnection,
  testOpenAiConnection,
} from './services/aiAssistantService.js';
import {
  ProviderName,
  getIntegrationsState,
  updateProviderState,
} from './services/integrationConfigService.js';
import {
  ProkeralaApiError,
  fetchProkeralaKundliPackage,
  fetchProkeralaPanchang,
  fetchProkeralaPorutham,
  testProkeralaConnection,
} from './services/prokeralaService.js';
import {
  PdfLanguage,
  generateJathagamPdf,
  generateMarriagePdf,
  generatePanchangamPdf,
} from './services/pdfService.js';
import { ensureStorageDirs, getPdfAbsolutePath, savePdfFile } from './services/storageService.js';
import {
  createEncryptedBackup,
  decryptAndVerifyBackupFile,
  getRetentionCount,
  restoreFromEncryptedBackup,
  setRetentionCount,
  verifyRestoreInIsolatedDb,
} from './services/backupService.js';
import {
  activateLicenseDevice,
  issueLicense,
  verifyLicenseServerSide,
} from './services/licenseService.js';
import {
  SUPABASE_BUCKETS,
  SupabaseBucket,
  SupabaseStorageError,
  assertCustomerObjectScope,
  createPrivateSignedUrl,
  deletePrivateObject,
  downloadPrivateObject,
  ensurePrivateBuckets,
  isSupabaseStorageConfigured,
  listPrivateObjectsMetadata,
  uploadPrivateObject,
} from './services/supabaseStorageService.js';

ensureStorageDirs();

export const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);

export function resolveAllowedOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const rawParts = [
    env.CORS_ORIGIN || env.ALLOWED_ORIGINS || env.FRONTEND_URL || 'http://localhost:5173,http://localhost:4000',
    env.RENDER_EXTERNAL_URL || '',
  ];
  const raw = rawParts.filter(Boolean).join(',');
  const origins: string[] = [];
  for (const part of raw.split(',')) {
    const candidate = part.trim();
    if (!candidate || candidate === '*') continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        if (!origins.includes(parsed.origin)) {
          origins.push(parsed.origin);
        }
      }
    } catch {
      // Ignore malformed origin strings rather than crashing or falling back to wildcard
    }
  }
  return origins;
}

app.use((req, res, next) => {
  const host = req.get('host');
  const sameOrigin = host ? `${req.protocol}://${host}` : null;
  return cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (sameOrigin && origin === sameOrigin) return callback(null, true);
      const allowedOrigins = resolveAllowedOrigins(process.env);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    credentials: true,
  })(req, res, next);
});

app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

// CSRF double-submit verification for cookie-authenticated state-changing requests
app.get('/api/auth/csrf-token', (_req, res) => {
  const csrfToken = generateSecureToken(24);
  const crossSite = process.env.NODE_ENV === 'production' && process.env.CROSS_SITE_COOKIES === 'true';
  res.cookie('vakya_csrf', csrfToken, {
    httpOnly: false,
    sameSite: crossSite ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production' || crossSite,
    path: '/',
  });
  res.json({ csrfToken });
});

app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)vakya_csrf=([^;]+)/);
    const cookieVal = match ? decodeURIComponent(match[1]) : null;
    const headerVal = typeof req.headers['x-csrf-token'] === 'string' ? req.headers['x-csrf-token'] : null;
    if (!cookieVal || !headerVal || cookieVal !== headerVal) {
      return res.status(403).json({ error: 'CSRF token missing or invalid' });
    }
  }
  next();
});

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.API_RATE_LIMIT_MAX || 600),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many API requests. Please slow down.' },
});
app.use('/api', apiRateLimiter);

async function sendOrRegeneratePdf(fileName: string, res: Response) {
  const abs = getPdfAbsolutePath(fileName);
  if (fs.existsSync(abs)) {
    return res.sendFile(abs);
  }
  const pdfRec = await prisma.pDFReport.findFirst({
    where: { fileName },
    include: { chart: true, marriageReport: true },
  });
  if (!pdfRec) {
    return res.status(404).json({ error: 'PDF file not found' });
  }

  let payload: any = null;
  if (pdfRec.payloadJson) {
    payload = JSON.parse(pdfRec.payloadJson);
  } else if (pdfRec.chart?.chartDataJson) {
    payload = JSON.parse(pdfRec.chart.chartDataJson);
  } else if (pdfRec.marriageReport?.poruthamJson) {
    payload = JSON.parse(pdfRec.marriageReport.poruthamJson);
  }
  if (!payload) {
    return res.status(404).json({ error: 'PDF source payload not available for regeneration' });
  }

  const lang = (pdfRec.language || 'bilingual') as PdfLanguage;
  const regen =
    pdfRec.reportType === 'JATHAGAM'
      ? await generateJathagamPdf(payload, lang)
      : pdfRec.reportType === 'MARRIAGE'
      ? await generateMarriagePdf(payload, lang)
      : await generatePanchangamPdf(payload, lang);

  savePdfFile(fileName, regen.buffer);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${path.basename(fileName)}"`);
  return res.send(regen.buffer);
}

// Serve stored PDFs securely (Authorization: Bearer OR short-lived single-use ?ticket=)
app.get('/storage/pdfs/:fileName', async (req, res, next) => {
  const fileName = String(req.params.fileName);
  const ticket = typeof req.query.ticket === 'string' ? req.query.ticket : null;
  if (ticket) {
    const rec = await prisma.pdfDownloadTicket.findUnique({ where: { tokenHash: sha256Hex(ticket) } });
    if (!rec || rec.usedAt !== null || rec.expiresAt <= new Date() || rec.fileName !== fileName) {
      return res.status(401).json({ error: 'Invalid, expired, or already-used PDF download ticket' });
    }
    await prisma.pdfDownloadTicket.update({ where: { id: rec.id }, data: { usedAt: new Date() } });
    return sendOrRegeneratePdf(fileName, res);
  }
  return requireAuth(req, res, () => {
    sendOrRegeneratePdf(fileName, res).catch(next);
  });
});

// OpenAPI Docs & Health
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'VAKYA ASTRO – Professional Edition', timestamp: new Date().toISOString() });
});

app.get('/api/health/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ready',
      service: 'VAKYA ASTRO – Professional Edition',
      db: 'connected',
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[HEALTH READY ERROR]', err?.message || err);
    res.status(503).json({ status: 'not_ready', db: 'disconnected', timestamp: new Date().toISOString() });
  }
});

app.get('/api/docs', (_req, res) => {
  res.json(openApiSpec);
});

app.get('/api/locations', (_req, res) => {
  res.json({ locations: PRESET_LOCATIONS });
});

app.get('/api/locations/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const locations = await searchLocations(q);
  res.json({
    locations,
    found: locations.length > 0,
    message: locations.length === 0 ? 'பிறந்த இடத்தைக் கண்டறிய முடியவில்லை. இடத்தின் பெயரை உள்ளிடவும்.' : undefined,
  });
});

// ==========================================
// AUTHENTICATION, SESSIONS, LOCKOUT, OTP & 2FA
// ==========================================
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.LOGIN_RATE_LIMIT_MAX || 30),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

const recoveryRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RECOVERY_RATE_LIMIT_MAX || 15),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many recovery requests. Please try again later.' },
});

const loginSchema = z.object({
  email: z.string().min(1).optional(),
  username: z.string().min(1).optional(),
  password: z.string().min(4),
  totpCode: z.string().optional(),
  recoveryCode: z.string().optional(),
  deviceInfo: z.string().optional(),
}).refine((d) => Boolean((d.email || d.username || '').trim()), 'Username or email is required');

app.post('/api/auth/login', loginRateLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const identifier = (parsed.data.email || parsed.data.username || '').trim();
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier }, { name: identifier }],
    },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });

  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Invalid credentials or inactive account' });
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return res.status(423).json({
      error: 'Account temporarily locked due to multiple failed login attempts. Try again later.',
      lockedUntil: user.lockedUntil.toISOString(),
    });
  }

  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) {
    const attempts = user.failedLoginAttempts + 1;
    const lockUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: attempts,
        lockedUntil: lockUntil,
      },
    });
    await logAudit(user.id, 'LOGIN_FAILED', 'User', user.id, `Failed attempt ${attempts}`, req.ip);
    if (lockUntil) {
      return res.status(423).json({
        error: 'Account locked for 15 minutes due to 5 failed login attempts.',
        lockedUntil: lockUntil.toISOString(),
      });
    }
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Optional 2FA check
  if (user.twoFactorEnabled && user.twoFactorSecret) {
    const { totpCode, recoveryCode } = parsed.data;
    if (!totpCode && !recoveryCode) {
      return res.status(401).json({ error: 'Two-factor authentication code required', twoFactorRequired: true });
    }
    let twoFaOk = false;
    if (totpCode && verifyTotpCode(user.twoFactorSecret, totpCode)) {
      twoFaOk = true;
    } else if (recoveryCode && user.twoFactorRecoveryCodes) {
      const codes = JSON.parse(user.twoFactorRecoveryCodes) as string[];
      const hashed = sha256Hex(recoveryCode.trim().toUpperCase());
      const idx = codes.indexOf(hashed);
      if (idx >= 0) {
        twoFaOk = true;
        codes.splice(idx, 1);
        await prisma.user.update({
          where: { id: user.id },
          data: { twoFactorRecoveryCodes: JSON.stringify(codes) },
        });
      }
    }
    if (!twoFaOk) {
      return res.status(401).json({ error: 'Invalid two-factor authentication code', twoFactorRequired: true });
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  });

  const { token, jti, expiresAt } = signSessionToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role.name,
  });

  const userAgent = String(req.headers['user-agent'] || 'Unknown').slice(0, 200);
  await prisma.userSession.create({
    data: {
      userId: user.id,
      tokenId: jti,
      deviceInfo: parsed.data.deviceInfo || userAgent,
      ipAddress: req.ip || null,
      userAgent,
      expiresAt,
    },
  });

  await logAudit(user.id, 'LOGIN', 'User', user.id, `Logged in as ${user.role.name}`, req.ip);

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.name,
      languagePref: user.languagePref,
      twoFactorEnabled: user.twoFactorEnabled,
      permissions: user.role.permissions.map((rp) => rp.permission.code),
    },
  });
});

app.post('/api/auth/logout', requireAuth, async (req, res) => {
  await prisma.userSession.update({
    where: { id: req.user!.sessionId },
    data: { revokedAt: new Date() },
  });
  await logAudit(req.user!.id, 'LOGOUT', 'UserSession', req.user!.sessionId, 'Logged out current session', req.ip);
  res.json({ loggedOut: true });
});

app.post('/api/auth/logout-all', requireAuth, async (req, res) => {
  const result = await prisma.userSession.updateMany({
    where: { userId: req.user!.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await logAudit(req.user!.id, 'LOGOUT_ALL', 'User', req.user!.id, `Revoked ${result.count} sessions`, req.ip);
  res.json({ loggedOutAll: true, revokedCount: result.count });
});

app.get('/api/auth/sessions', requireAuth, async (req, res) => {
  const sessions = await prisma.userSession.findMany({
    where: { userId: req.user!.id, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastActiveAt: 'desc' },
    select: {
      id: true,
      deviceInfo: true,
      ipAddress: true,
      lastActiveAt: true,
      expiresAt: true,
      createdAt: true,
    },
  });
  res.json({
    currentSessionId: req.user!.sessionId,
    sessions: sessions.map((s) => ({ ...s, isCurrent: s.id === req.user!.sessionId })),
  });
});

app.delete('/api/auth/sessions/:id', requireAuth, async (req, res) => {
  const sessionId = String(req.params.id);
  const existing = await prisma.userSession.findUnique({ where: { id: sessionId } });
  if (!existing || existing.userId !== req.user!.id) {
    return res.status(404).json({ error: 'Session not found' });
  }
  await prisma.userSession.update({ where: { id: sessionId }, data: { revokedAt: new Date() } });
  await logAudit(req.user!.id, 'REVOKE_SESSION', 'UserSession', sessionId, 'Revoked individual session', req.ip);
  res.json({ revoked: true });
});

app.post('/api/auth/forgot-password', recoveryRateLimiter, async (req, res) => {
  const parsed = z.object({ email: z.string().email() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const genericMsg = 'If an account exists for that email, a verification code has been processed.';
  const email = parsed.data.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.isActive) {
    return res.json({ message: genericMsg, emailDelivery: 'PROCESSED' });
  }

  // Enforce resend limit: max 3 OTPs in last 15 minutes
  const windowStart = new Date(Date.now() - 15 * 60 * 1000);
  const recentCount = await prisma.otpVerification.count({
    where: { email, purpose: 'PASSWORD_RESET', createdAt: { gte: windowStart } },
  });
  if (recentCount >= 3) {
    return res.status(429).json({ error: 'OTP resend limit exceeded. Please wait 15 minutes.' });
  }

  const otp = generateNumericOtp(6);
  await prisma.otpVerification.create({
    data: {
      userId: user.id,
      email,
      purpose: 'PASSWORD_RESET',
      otpHash: sha256Hex(otp),
      resendCount: recentCount + 1,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  const emailRes = await sendSecurityEmail({
    to: email,
    subject: 'VAKYA ASTRO – Password Reset Verification Code',
    text: `Your VAKYA ASTRO password reset verification code is: ${otp}. It expires in 10 minutes.`,
  });

  await logAudit(user.id, 'FORGOT_PASSWORD_OTP', 'User', user.id, `Email delivery: ${emailRes.status}`, req.ip);
  res.json({
    message: genericMsg,
    emailDelivery: emailRes.status,
    ...(emailRes.reason ? { emailNote: emailRes.reason } : {}),
  });
});

app.post('/api/auth/verify-otp', recoveryRateLimiter, async (req, res) => {
  const parsed = z.object({ email: z.string().email(), otp: z.string().length(6) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const email = parsed.data.email.trim().toLowerCase();
  const latest = await prisma.otpVerification.findFirst({
    where: { email, purpose: 'PASSWORD_RESET', usedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!latest || latest.expiresAt <= new Date()) {
    return res.status(400).json({ error: 'Invalid or expired verification code' });
  }

  if (latest.attempts >= 5) {
    return res.status(429).json({ error: 'Maximum OTP verification attempts exceeded' });
  }

  if (latest.otpHash !== sha256Hex(parsed.data.otp)) {
    await prisma.otpVerification.update({
      where: { id: latest.id },
      data: { attempts: latest.attempts + 1 },
    });
    return res.status(400).json({ error: 'Invalid or expired verification code' });
  }

  await prisma.otpVerification.update({ where: { id: latest.id }, data: { usedAt: new Date() } });

  if (!latest.userId) {
    return res.status(400).json({ error: 'Invalid or expired verification code' });
  }

  const rawResetToken = generateSecureToken(32);
  await prisma.passwordResetToken.create({
    data: {
      userId: latest.userId,
      tokenHash: sha256Hex(rawResetToken),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  await logAudit(latest.userId, 'OTP_VERIFIED', 'User', latest.userId, 'Issued one-time reset token', req.ip);
  res.json({ verified: true, resetToken: rawResetToken });
});

async function updatePasswordWithHistory(userId: string, newPassword: string): Promise<{ ok: boolean; error?: string }> {
  const strength = validateStrongPassword(newPassword);
  if (!strength.valid) {
    return { ok: false, error: strength.errors.join(' ') };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { ok: false, error: 'User not found' };

  const history = await prisma.passwordHistory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 5,
  });

  const hashesToCheck = [user.passwordHash, ...history.map((h) => h.passwordHash)];
  for (const oldHash of hashesToCheck) {
    if (await bcrypt.compare(newPassword, oldHash)) {
      return { ok: false, error: 'New password cannot reuse any of your last 5 passwords.' };
    }
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction([
    prisma.passwordHistory.create({ data: { userId, passwordHash: user.passwordHash } }),
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash, passwordChangedAt: new Date(), failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.userSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);

  return { ok: true };
}

app.post('/api/auth/reset-password', recoveryRateLimiter, async (req, res) => {
  const parsed = z.object({ resetToken: z.string().min(16), newPassword: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const tokenRec = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: sha256Hex(parsed.data.resetToken) },
    include: { user: true },
  });

  if (!tokenRec || tokenRec.usedAt !== null || tokenRec.expiresAt <= new Date()) {
    return res.status(400).json({ error: 'Invalid or expired password reset token' });
  }

  const upd = await updatePasswordWithHistory(tokenRec.userId, parsed.data.newPassword);
  if (!upd.ok) return res.status(400).json({ error: upd.error });

  await prisma.passwordResetToken.update({ where: { id: tokenRec.id }, data: { usedAt: new Date() } });
  await sendSecurityEmail({
    to: tokenRec.user.email,
    subject: 'VAKYA ASTRO – Password Changed',
    text: 'Your VAKYA ASTRO password was recently changed. All active sessions have been signed out.',
  });
  await logAudit(tokenRec.userId, 'PASSWORD_RESET', 'User', tokenRec.userId, 'Password reset via single-use token', req.ip);
  res.json({ reset: true });
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  const parsed = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  const upd = await updatePasswordWithHistory(user.id, parsed.data.newPassword);
  if (!upd.ok) return res.status(400).json({ error: upd.error });

  await logAudit(user.id, 'CHANGE_PASSWORD', 'User', user.id, 'Password changed by user', req.ip);
  res.json({ changed: true });
});

app.post('/api/auth/2fa/setup', requireAuth, async (req, res) => {
  const secret = generateBase32Secret(20);
  const otpauthUri = buildOtpAuthUri(req.user!.email, secret);
  await prisma.user.update({ where: { id: req.user!.id }, data: { twoFactorSecret: secret } });
  res.json({ secret, otpauthUri });
});

app.post('/api/auth/2fa/enable', requireAuth, async (req, res) => {
  const parsed = z.object({ code: z.string().length(6) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user?.twoFactorSecret || !verifyTotpCode(user.twoFactorSecret, parsed.data.code)) {
    return res.status(400).json({ error: 'Invalid TOTP verification code' });
  }

  const recoveryCodes = generateRecoveryCodes(8);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      twoFactorEnabled: true,
      twoFactorRecoveryCodes: JSON.stringify(recoveryCodes.map(sha256Hex)),
    },
  });
  await logAudit(user.id, '2FA_ENABLED', 'User', user.id, 'Enabled TOTP 2FA', req.ip);
  res.json({ enabled: true, recoveryCodes });
});

app.post('/api/auth/2fa/disable', requireAuth, async (req, res) => {
  const parsed = z.object({ password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: false, twoFactorSecret: null, twoFactorRecoveryCodes: null },
  });
  await logAudit(user.id, '2FA_DISABLED', 'User', user.id, 'Disabled TOTP 2FA', req.ip);
  res.json({ disabled: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.put('/api/auth/language', requireAuth, async (req, res) => {
  const parsed = z.object({ languagePref: z.enum(['ta', 'en', 'tanglish']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  await prisma.user.update({
    where: { id: req.user!.id },
    data: { languagePref: parsed.data.languagePref },
  });
  res.json({ updated: true, languagePref: parsed.data.languagePref });
});

// ==========================================
// PANCHANGAM MODULE (Vakya Primary + Drik Separate)
// ==========================================
const panchangamSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().optional(),
  locationName: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().default('Asia/Kolkata'),
  method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
  ayanamsa: z.enum(['LAHIRI', 'VAKYA_TRADITIONAL', 'RAMAN', 'KP']).optional(),
});

app.post('/api/panchangam/daily', async (req, res) => {
  const parsed = panchangamSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const result = calculatePanchangam(parsed.data);

  // Persist record for audit/history
  try {
    await prisma.panchangamRecord.upsert({
      where: {
        date_locationName_calculationMethod: {
          date: result.date,
          locationName: result.locationName,
          calculationMethod: result.calculationMethod,
        },
      },
      update: { payloadJson: JSON.stringify(result) },
      create: {
        date: result.date,
        locationName: result.locationName,
        latitude: result.latitude,
        longitude: result.longitude,
        timezone: result.timezone,
        calculationMethod: result.calculationMethod,
        tamilYear: result.tamilYear.en,
        tamilMonth: result.tamilMonth.en,
        tamilDay: result.tamilDay,
        varam: result.varam.en,
        tithi: result.tithi.name,
        nakshatram: result.nakshatram.name,
        yogam: result.yogam.name,
        karanam: result.karanam.name,
        sunrise: result.sunrise,
        sunset: result.sunset,
        moonrise: result.moonrise,
        moonset: result.moonset,
        rahuKalam: result.rahuKalam,
        yamagandam: result.yamagandam,
        kuligai: result.kuligai,
        abhijitMuhurtham: result.abhijitMuhurtham,
        durmuhurtham: result.durmuhurtham,
        amritaKalam: result.amritaKalam,
        payloadJson: JSON.stringify(result),
      },
    });
  } catch {
    // Non-fatal persistence
  }

  res.json(result);
});

app.post('/api/panchangam/monthly', (req, res) => {
  const schema = z.object({
    year: z.number().int().min(1900).max(2100),
    month: z.number().int().min(1).max(12),
    locationName: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    timezone: z.string().default('Asia/Kolkata'),
    method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const days = calculateMonthlyPanchangam(
    parsed.data.year,
    parsed.data.month,
    {
      locationName: parsed.data.locationName,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      timezone: parsed.data.timezone,
    },
    parsed.data.method
  );
  res.json({ days });
});

app.post('/api/panchangam/annual', (req, res) => {
  const schema = z.object({
    year: z.number().int().min(1900).max(2100),
    locationName: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    timezone: z.string().default('Asia/Kolkata'),
    method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const observances = calculateAnnualObservances(
    parsed.data.year,
    {
      locationName: parsed.data.locationName,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      timezone: parsed.data.timezone,
    },
    parsed.data.method
  );
  res.json({ observances });
});

// ==========================================
// JATHAGAM MODULE
// ==========================================
const jathagamSchema = z.object({
  customerId: z.string().optional(),
  saveToDatabase: z.boolean().optional(),
  name: z.string().min(1),
  gender: z.string().optional(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime: z.string().optional().default(''),
  birthTimeUnknown: z.boolean().optional().default(false),
  birthPlace: z.string().min(1),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  timezone: z.string().default('Asia/Kolkata'),
  ayanamsa: z.enum(['LAHIRI', 'VAKYA_TRADITIONAL', 'RAMAN', 'KP']).optional(),
  calculationMethod: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
});

app.post('/api/jathagam/generate', requireAuth, requirePermission('horoscopes:write'), async (req, res) => {
  const parsed = jathagamSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const isTimeUnknown = Boolean(parsed.data.birthTimeUnknown) || !parsed.data.birthTime?.trim();
  let lat = parsed.data.latitude;
  let lon = parsed.data.longitude;
  let tz = parsed.data.timezone;
  if (typeof lat !== 'number' || typeof lon !== 'number' || Number.isNaN(lat) || Number.isNaN(lon)) {
    const resolvedLoc = await resolveBirthPlaceCoordinates(parsed.data.birthPlace);
    lat = resolvedLoc.latitude;
    lon = resolvedLoc.longitude;
    tz = resolvedLoc.timezone || tz;
  }

  const chart = generateJathagam({
    ...parsed.data,
    birthTime: isTimeUnknown ? '' : parsed.data.birthTime,
    birthTimeUnknown: isTimeUnknown,
    latitude: lat,
    longitude: lon,
    timezone: tz,
  });
  let savedChartId: string | null = null;
  let savedCustomerId: string | null = parsed.data.customerId ?? null;

  if (parsed.data.saveToDatabase !== false) {
    if (!savedCustomerId) {
      const existing = await prisma.customer.findFirst({
        where: { fullName: parsed.data.name },
      });
      if (existing) {
        savedCustomerId = existing.id;
      } else {
        const cust = await prisma.customer.create({
          data: {
            fullName: parsed.data.name,
            gender: parsed.data.gender ?? null,
            createdById: req.user!.id,
            tags: JSON.stringify(['Jathagam']),
          },
        });
        savedCustomerId = cust.id;
      }
    }

    const bd = await prisma.birthDetail.create({
      data: {
        customerId: savedCustomerId,
        birthDate: parsed.data.birthDate,
        birthTime: isTimeUnknown ? 'தெரியாது' : parsed.data.birthTime,
        birthPlace: parsed.data.birthPlace,
        latitude: lat,
        longitude: lon,
        timezone: tz,
        ayanamsa: chart.ayanamsa,
        calculationMethod: chart.calculationMethod,
      },
    });

    const hc = await prisma.horoscopeChart.create({
      data: {
        customerId: savedCustomerId,
        birthDetailId: bd.id,
        createdById: req.user!.id,
        calculationMethod: chart.calculationMethod,
        ayanamsa: chart.ayanamsa,
        lagnaSign: chart.lagna.signIndex,
        lagnaDegree: chart.lagna.degreeInSign,
        moonSign: chart.moonSign.index,
        sunSign: chart.sunSign.index,
        nakshatra: chart.panchangamAtBirth.nakshatra,
        nakshatraPada: chart.panchangamAtBirth.nakshatraPada,
        tithi: chart.panchangamAtBirth.tithi,
        yogam: chart.panchangamAtBirth.yogam,
        karanam: chart.panchangamAtBirth.karanam,
        tamilYear: chart.panchangamAtBirth.tamilYear,
        tamilMonth: chart.panchangamAtBirth.tamilMonth,
        tamilDate: chart.panchangamAtBirth.tamilDay,
        chartDataJson: JSON.stringify(chart),
      },
    });

    await prisma.planetaryPosition.createMany({
      data: chart.planets.map((p) => ({
        chartId: hc.id,
        planet: p.planet,
        longitude: p.longitude,
        signIndex: p.signIndex,
        signName: p.signName,
        degreeInSign: p.degreeInSign,
        houseNumber: p.houseNumber,
        nakshatra: p.nakshatra,
        pada: p.pada,
        isRetrograde: p.isRetrograde,
        isCombust: p.isCombust,
        strength: p.shadbalaRupas,
      })),
    });

    savedChartId = hc.id;
    await logAudit(req.user!.id, 'GENERATE_CHART', 'HoroscopeChart', hc.id, `Generated Jathagam for ${parsed.data.name}`, req.ip);
  }

  res.json({ chart, savedChartId, savedCustomerId });
});

app.get('/api/jathagam/recent', requireAuth, requirePermission('horoscopes:read'), async (_req, res) => {
  const charts = await prisma.horoscopeChart.findMany({
    take: 12,
    orderBy: { createdAt: 'desc' },
    include: { customer: true, birthDetail: true },
  });
  res.json({
    charts: charts.map((c) => ({
      id: c.id,
      customerId: c.customerId,
      customerName: c.customer.fullName,
      birthDate: c.birthDetail.birthDate,
      birthPlace: c.birthDetail.birthPlace,
      calculationMethod: c.calculationMethod,
      nakshatra: c.nakshatra,
      createdAt: c.createdAt,
      chartData: JSON.parse(c.chartDataJson),
    })),
  });
});

// ==========================================
// SECURE READ-ONLY HOROSCOPE SHARING
// ==========================================
app.post('/api/jathagam/share', requireAuth, requirePermission('horoscopes:read'), async (req, res) => {
  const parsed = z
    .object({
      chartId: z.string().min(1),
      expiresInHours: z.number().int().min(1).max(720).default(168),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const chart = await prisma.horoscopeChart.findUnique({ where: { id: parsed.data.chartId } });
  if (!chart) return res.status(404).json({ error: 'Horoscope chart not found.' });

  const created = createReadOnlyShareToken(chart.id, parsed.data.expiresInHours);
  await logAudit(req.user!.id, 'SHARE_CHART', 'HoroscopeChart', chart.id, `jti=${created.jti}`, req.ip);
  res.status(201).json({
    sharePath: `/share/${created.token}`,
    jti: created.jti,
    expiresAt: created.expiresAt,
  });
});

app.post('/api/jathagam/share/revoke', requireAuth, requirePermission('horoscopes:read'), async (req, res) => {
  const parsed = z.object({ jti: z.string().min(8) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  await revokeShareToken(parsed.data.jti);
  await logAudit(req.user!.id, 'REVOKE_SHARE_CHART', 'HoroscopeChart', parsed.data.jti, 'Revoked read-only share link', req.ip);
  res.json({ revoked: true, jti: parsed.data.jti });
});

app.get('/api/public/share/:token', apiRateLimiter, async (req, res) => {
  const payload = await verifyReadOnlyShareToken(String(req.params.token || ''));
  if (!payload) {
    return res.status(401).json({ error: 'இந்தப் பகிர்வு இணைப்பு செல்லுபடியாகாதது அல்லது காலாவதியானது.' });
  }

  const chart = await prisma.horoscopeChart.findUnique({ where: { id: payload.chartId } });
  if (!chart) {
    return res.status(404).json({ error: 'ஜாதகப் பதிவு கிடைக்கவில்லை.' });
  }

  const parsedChart = JSON.parse(chart.chartDataJson);
  res.json({
    chart: sanitizeSharedChart(parsedChart, {
      calculationMethod: chart.calculationMethod,
      createdAt: chart.createdAt,
    }),
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  });
});

// ==========================================
// SMART HOROSCOPE INPUT: OCR, VOICE & PRIVATE ATTACHMENTS
// ==========================================
const ALLOWED_ATTACHMENT_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024;

app.post('/api/jathagam/ocr', requireAuth, requirePermission('horoscopes:write'), async (req, res) => {
  const parsed = z
    .object({
      mimeType: z.string().refine((m) => ALLOWED_ATTACHMENT_MIMES.includes(m), 'Unsupported file type'),
      contentBase64: z.string().min(10),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const buf = Buffer.from(parsed.data.contentBase64, 'base64');
  if (buf.length > MAX_ATTACHMENT_BYTES) {
    return res.status(413).json({ error: 'கோப்பு அளவு 8 MB-ஐ விடக் குறைவாக இருக்க வேண்டும்.' });
  }

  const result = await extractBirthDetailsFromDocument(parsed.data);
  await logAudit(req.user!.id, 'JATHAGAM_OCR', 'HoroscopeInput', 'ocr', `provider=${result.providerUsed}`, req.ip);
  res.json(result);
});

app.post('/api/jathagam/voice-transcribe', requireAuth, requirePermission('horoscopes:write'), async (req, res) => {
  const parsed = z
    .object({
      mimeType: z.string().optional(),
      audioBase64: z.string().optional(),
      transcriptText: z.string().optional(),
    })
    .refine((d) => Boolean(d.audioBase64 || d.transcriptText), 'Audio or transcriptText is required')
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  if (parsed.data.audioBase64) {
    const buf = Buffer.from(parsed.data.audioBase64, 'base64');
    if (buf.length > MAX_ATTACHMENT_BYTES) {
      return res.status(413).json({ error: 'ஒலிப் பதிவு அளவு 8 MB-ஐ விடக் குறைவாக இருக்க வேண்டும்.' });
    }
  }

  const result = await transcribeAndParseTamilVoice(parsed.data);
  await logAudit(req.user!.id, 'JATHAGAM_VOICE_STT', 'HoroscopeInput', 'voice', `provider=${result.providerUsed}`, req.ip);
  res.json(result);
});

app.post('/api/jathagam/attachments/upload', requireAuth, requirePermission('horoscopes:write'), async (req, res) => {
  const parsed = z
    .object({
      customerId: z.string().optional(),
      fileName: z.string().min(1).max(160),
      mimeType: z.string().refine((m) => ALLOWED_ATTACHMENT_MIMES.includes(m), 'Unsupported attachment type'),
      contentBase64: z.string().min(10),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const buf = Buffer.from(parsed.data.contentBase64, 'base64');
  if (buf.length > MAX_ATTACHMENT_BYTES) {
    return res.status(413).json({ error: 'இணைப்பு அளவு 8 MB-ஐ விடக் குறைவாக இருக்க வேண்டும்.' });
  }

  const custId = parsed.data.customerId || req.user!.id;
  try {
    const uploaded = await uploadPrivateObject({
      bucket: 'customer-documents',
      customerId: custId,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      buffer: buf,
    });
    await logAudit(req.user!.id, 'HOROSCOPE_ATTACHMENT_UPLOAD', 'Storage', uploaded.objectPath, `${uploaded.sizeBytes} bytes`, req.ip);
    return res.status(201).json(uploaded);
  } catch (err: any) {
    if (err instanceof SupabaseStorageError && err.code === 'SUPABASE_NOT_CONFIGURED') {
      const attachDir = path.resolve(process.cwd(), 'storage', 'attachments', custId);
      fs.mkdirSync(attachDir, { recursive: true });
      const safeName = `${Date.now()}_${path.basename(parsed.data.fileName).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      fs.writeFileSync(path.join(attachDir, safeName), buf);
      const objectPath = `customers/${custId}/${safeName}`;
      await logAudit(req.user!.id, 'HOROSCOPE_ATTACHMENT_UPLOAD', 'LocalStorage', objectPath, `${buf.length} bytes`, req.ip);
      return res.status(201).json({ bucket: 'customer-documents', objectPath, sizeBytes: buf.length, mimeType: parsed.data.mimeType });
    }
    const status = err instanceof SupabaseStorageError ? err.status : 500;
    return res.status(status).json({ error: err?.message || 'Attachment upload failed' });
  }
});

app.get('/api/jathagam/attachments/download', requireAuth, requirePermission('horoscopes:read'), async (req, res) => {
  const objectPath = String(req.query.objectPath || '');
  const customerId = req.query.customerId ? String(req.query.customerId) : req.user!.id;
  if (!objectPath) return res.status(400).json({ error: 'objectPath is required' });

  try {
    assertCustomerObjectScope('customer-documents', objectPath, customerId);
    const buf = await downloadPrivateObject('customer-documents', objectPath);
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(objectPath)}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.send(buf);
  } catch (err: any) {
    if (err instanceof SupabaseStorageError && err.code === 'SUPABASE_NOT_CONFIGURED') {
      const localPath = path.resolve(process.cwd(), 'storage', 'attachments', customerId, path.basename(objectPath));
      if (fs.existsSync(localPath)) {
        res.setHeader('Content-Disposition', `attachment; filename="${path.basename(objectPath)}"`);
        res.setHeader('Content-Type', 'application/octet-stream');
        return res.send(fs.readFileSync(localPath));
      }
    }
    const status = err instanceof SupabaseStorageError ? err.status : 404;
    res.status(status).json({ error: err?.message || 'Attachment not found' });
  }
});

// ==========================================
// MARRIAGE MATCHING MODULE
// ==========================================
const marriageSchema = z.object({
  bride: jathagamSchema,
  groom: jathagamSchema,
  saveToDatabase: z.boolean().optional(),
});

app.post('/api/marriage/match', requireAuth, requirePermission('marriage:match'), async (req, res) => {
  const parsed = marriageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const resolveInput = async (inp: z.infer<typeof jathagamSchema>) => {
    let lat = inp.latitude;
    let lon = inp.longitude;
    let tz = inp.timezone;
    if (typeof lat !== 'number' || typeof lon !== 'number' || Number.isNaN(lat) || Number.isNaN(lon)) {
      const r = await resolveBirthPlaceCoordinates(inp.birthPlace);
      lat = r.latitude;
      lon = r.longitude;
      tz = r.timezone || tz;
    }
    return { ...inp, latitude: lat, longitude: lon, timezone: tz };
  };

  const [brideInput, groomInput] = await Promise.all([
    resolveInput(parsed.data.bride),
    resolveInput(parsed.data.groom),
  ]);

  const result = evaluateMarriageMatching(brideInput, groomInput);
  let reportId: string | null = null;

  if (parsed.data.saveToDatabase !== false) {
    const saved = await prisma.marriageReport.create({
      data: {
        brideName: parsed.data.bride.name,
        groomName: parsed.data.groom.name,
        brideBirthJson: JSON.stringify(parsed.data.bride),
        groomBirthJson: JSON.stringify(parsed.data.groom),
        calculationMethod: result.calculationMethod,
        overallVerdict: result.overallVerdict,
        poruthamJson: JSON.stringify(result),
        createdById: req.user!.id,
      },
    });
    reportId = saved.id;
    await logAudit(
      req.user!.id,
      'MARRIAGE_MATCH',
      'MarriageReport',
      saved.id,
      `Matched ${parsed.data.bride.name} & ${parsed.data.groom.name} (${result.overallVerdict})`,
      req.ip
    );
  }

  res.json({ result, reportId });
});

app.get('/api/marriage/history', requireAuth, requirePermission('horoscopes:read'), async (_req, res) => {
  const reports = await prisma.marriageReport.findMany({
    take: 20,
    orderBy: { createdAt: 'desc' },
  });
  res.json({ reports });
});

// ==========================================
// PREDICTIONS & SPECIALIZED MODULES
// ==========================================
app.post('/api/predictions/generate', requireAuth, requirePermission('predictions:generate'), async (req, res) => {
  const schema = z.object({
    chart: z.any(),
    referenceDate: z.string().optional(),
    chartId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const predictions = generatePredictions(parsed.data.chart, parsed.data.referenceDate);
  if (parsed.data.chartId) {
    await prisma.prediction.createMany({
      data: predictions.map((p) => ({
        chartId: parsed.data.chartId!,
        category: p.category,
        summary: p.prediction,
        factorsJson: JSON.stringify(p.supportingFactors),
        period: p.applicablePeriod,
        confidence: p.confidence,
        caveats: p.conflictingIndications.join(' | '),
      })),
    });
  }
  res.json({ predictions });
});

app.post('/api/specialized/numerology', (req, res) => {
  const parsed = z.object({ fullName: z.string().min(1), birthDate: z.string().min(8) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  res.json(calculateNumerology(parsed.data.fullName, parsed.data.birthDate));
});

app.post('/api/specialized/vastu', (req, res) => {
  const parsed = z
    .object({
      facing: z.string(),
      plotShape: z.string(),
      mainDoorDir: z.string(),
      kitchenDir: z.string(),
      masterBedDir: z.string(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;
  res.json(evaluateVastu(d.facing, d.plotShape, d.mainDoorDir, d.kitchenDir, d.masterBedDir));
});

app.post('/api/specialized/prasannam', (req, res) => {
  const parsed = z
    .object({
      question: z.string().min(1),
      arudhaNumber: z.number().int().min(1).max(108),
      latitude: z.number().default(13.0827),
      longitude: z.number().default(80.2707),
      timezone: z.string().default('Asia/Kolkata'),
      method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  res.json(calculatePrasannam(parsed.data));
});

app.post('/api/specialized/muhurtham', (req, res) => {
  const parsed = z
    .object({
      startDate: z.string(),
      daysCount: z.number().int().min(1).max(60).default(30),
      eventType: z.enum(['Marriage', 'Grihapravesam', 'Business', 'Naming']).default('Marriage'),
      locationName: z.string().default('Chennai, India'),
      latitude: z.number().default(13.0827),
      longitude: z.number().default(80.2707),
      timezone: z.string().default('Asia/Kolkata'),
      method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;
  res.json({
    muhurthams: findMuhurthamDates(
      d.startDate,
      d.daysCount,
      d.eventType,
      { locationName: d.locationName, latitude: d.latitude, longitude: d.longitude, timezone: d.timezone },
      d.method
    ),
  });
});

// ==========================================
// AI ASTROLOGY CHAT ASSISTANT
// ==========================================
app.post('/api/ai/chat', requireAuth, requirePermission('predictions:generate'), async (req, res) => {
  const parsed = z
    .object({
      message: z.string().min(1),
      module: z.string().default('general'),
      language: z.string().optional(),
      chartId: z.string().optional(),
      chart: z.any().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  let chartData = parsed.data.chart ?? null;
  if (!chartData && parsed.data.chartId) {
    const dbChart = await prisma.horoscopeChart.findUnique({ where: { id: parsed.data.chartId } });
    if (dbChart) chartData = JSON.parse(dbChart.chartDataJson);
  }

  const aiResp = await generateAstroAiResponse({
    message: parsed.data.message,
    language: parsed.data.language,
    module: parsed.data.module,
    chart: chartData,
  });

  await prisma.chatHistory.createMany({
    data: [
      {
        userId: req.user!.id,
        chartId: parsed.data.chartId ?? null,
        module: parsed.data.module,
        language: aiResp.languageDetected,
        role: 'user',
        message: parsed.data.message,
      },
      {
        userId: req.user!.id,
        chartId: parsed.data.chartId ?? null,
        module: parsed.data.module,
        language: aiResp.languageDetected,
        role: 'assistant',
        message: aiResp.reply,
        metaJson: JSON.stringify({
          providerUsed: aiResp.providerUsed,
          fallbackReason: aiResp.fallbackReason ?? null,
          calculatedFacts: aiResp.calculatedFacts,
          traditionalInterpretations: aiResp.traditionalInterpretations,
        }),
      },
    ],
  });

  res.json(aiResp);
});

app.get('/api/ai/history', requireAuth, async (req, res) => {
  const history = await prisma.chatHistory.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });
  res.json({ history: history.reverse() });
});

// ==========================================
// CUSTOMER MANAGEMENT
// ==========================================
const customerSchema = z.object({
  fullName: z.string().min(1),
  gender: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

app.get('/api/customers', requireAuth, requirePermission('customers:read'), async (req, res) => {
  const q = String(req.query.q || '').trim();
  const customers = await prisma.customer.findMany({
    where: q
      ? {
          OR: [
            { fullName: { contains: q } },
            { phone: { contains: q } },
            { email: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { updatedAt: 'desc' },
    include: {
      birthDetails: true,
      charts: { orderBy: { createdAt: 'desc' }, take: 5 },
      pdfReports: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  });
  res.json({
    customers: customers.map((c) => ({
      ...c,
      tags: JSON.parse(c.tags || '[]'),
    })),
  });
});

app.post('/api/customers', requireAuth, requirePermission('customers:write'), async (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  // Prevent duplicates by phone or exact name+email
  if (parsed.data.phone) {
    const dup = await prisma.customer.findFirst({ where: { phone: parsed.data.phone } });
    if (dup) {
      return res.status(409).json({ error: `Customer with phone ${parsed.data.phone} already exists (${dup.fullName})`, existingId: dup.id });
    }
  }

  const created = await prisma.customer.create({
    data: {
      fullName: parsed.data.fullName,
      gender: parsed.data.gender ?? null,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
      notes: parsed.data.notes ?? null,
      tags: JSON.stringify(parsed.data.tags ?? []),
      createdById: req.user!.id,
    },
  });
  await logAudit(req.user!.id, 'CREATE_CUSTOMER', 'Customer', created.id, `Created ${created.fullName}`, req.ip);
  res.status(201).json({ customer: { ...created, tags: parsed.data.tags ?? [] } });
});

app.put('/api/customers/:id', requireAuth, requirePermission('customers:write'), async (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const customerId = String(req.params.id);
  const updated = await prisma.customer.update({
    where: { id: customerId },
    data: {
      fullName: parsed.data.fullName,
      gender: parsed.data.gender ?? null,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
      notes: parsed.data.notes ?? null,
      tags: JSON.stringify(parsed.data.tags ?? []),
    },
  });
  await logAudit(req.user!.id, 'UPDATE_CUSTOMER', 'Customer', updated.id, `Updated ${updated.fullName}`, req.ip);
  res.json({ customer: { ...updated, tags: JSON.parse(updated.tags || '[]') } });
});

app.delete('/api/customers/:id', requireAuth, requirePermission('customers:delete'), async (req, res) => {
  const customerId = String(req.params.id);
  await prisma.customer.delete({ where: { id: customerId } });
  await logAudit(req.user!.id, 'DELETE_CUSTOMER', 'Customer', customerId, 'Deleted customer', req.ip);
  res.json({ deleted: true });
});

// ==========================================
// PDF GENERATION & REPORT LIBRARY
// ==========================================
app.post('/api/reports/pdf', requireAuth, requirePermission('reports:export'), async (req, res) => {
    const parsed = z
    .object({
      reportType: z.enum(['JATHAGAM', 'MARRIAGE', 'PANCHANGAM']),
      language: z.enum(['ta', 'en', 'tanglish', 'bilingual']).default('bilingual'),
      title: z.string().optional(),
      customerId: z.string().optional(),
      chartId: z.string().optional(),
      marriageReportId: z.string().optional(),
      payload: z.any(),
    })
    .safeParse(req.body);

  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { reportType, language, payload } = parsed.data;
  let generated: { buffer: Buffer; fileName: string };

  if (reportType === 'JATHAGAM') {
    generated = await generateJathagamPdf(payload, language as PdfLanguage);
  } else if (reportType === 'MARRIAGE') {
    generated = await generateMarriagePdf(payload, language as PdfLanguage);
  } else {
    generated = await generatePanchangamPdf(payload, language as PdfLanguage);
  }

  const savedFile = savePdfFile(generated.fileName, generated.buffer);
  const pdfRecord = await prisma.pDFReport.create({
    data: {
      title: parsed.data.title || `${reportType} Report (${language.toUpperCase()})`,
      reportType,
      language,
      fileName: generated.fileName,
      storagePath: savedFile.storagePath,
      fileSizeBytes: savedFile.fileSizeBytes,
      payloadJson: JSON.stringify(payload),
      customerId: parsed.data.customerId ?? null,
      chartId: parsed.data.chartId ?? null,
      marriageReportId: parsed.data.marriageReportId ?? null,
      createdById: req.user!.id,
    },
  });

  await logAudit(req.user!.id, 'EXPORT_PDF', 'PDFReport', pdfRecord.id, `Exported ${generated.fileName}`, req.ip);
  res.status(201).json({ report: pdfRecord });
});

app.post('/api/reports/pdf-ticket', requireAuth, requirePermission('reports:read'), async (req, res) => {
  const parsed = z.object({ fileName: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const rawTicket = generateSecureToken(24);
  await prisma.pdfDownloadTicket.create({
    data: {
      tokenHash: sha256Hex(rawTicket),
      userId: req.user!.id,
      fileName: parsed.data.fileName,
      expiresAt: new Date(Date.now() + 60 * 1000), // 60-second single-use ticket
    },
  });
  res.json({ ticket: rawTicket, expiresInSeconds: 60 });
});

app.get('/api/reports', requireAuth, requirePermission('reports:read'), async (req, res) => {
  const q = String(req.query.q || '').trim();
  const reports = await prisma.pDFReport.findMany({
    where: q ? { title: { contains: q } } : undefined,
    orderBy: { createdAt: 'desc' },
    include: { customer: true, createdBy: { select: { name: true, email: true } } },
  });
  res.json({ reports });
});

// ==========================================
// SETTINGS, ADMIN & OWNER CONTROLS
// ==========================================
app.get('/api/settings', requireAuth, async (_req, res) => {
  const rows = await prisma.setting.findMany();
  const settings: Record<string, unknown> = {};
  for (const r of rows) {
    if (r.key === 'sitting_password_hash' || r.key === 'revoked_share_tokens') continue;
    settings[r.key] = JSON.parse(r.valueJson);
  }
  res.json({ settings });
});

app.post('/api/sitting/verify', requireAuth, async (req, res) => {
  const parsed = z.object({ password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'சிட்டிங் கடவுச்சொல்லை உள்ளிடுக' });

  let row = await prisma.setting.findUnique({ where: { key: 'sitting_password_hash' } });
  if (!row) {
    const hash = await bcrypt.hash('2257', 10);
    row = await prisma.setting.create({
      data: { key: 'sitting_password_hash', valueJson: JSON.stringify({ hash }) },
    });
  }

  let storedHash = '';
  try {
    storedHash = JSON.parse(row.valueJson)?.hash || '';
  } catch {
    storedHash = '';
  }
  const ok = storedHash ? await bcrypt.compare(parsed.data.password, storedHash) : false;
  if (!ok) {
    await logAudit(req.user!.id, 'SITTING_UNLOCK_FAILED', 'Setting', 'sitting', 'Invalid sitting password', req.ip);
    return res.status(401).json({ error: 'கடவுச்சொல் தவறாக உள்ளது' });
  }

  const sittingToken = signSessionToken({
    id: req.user!.id,
    email: req.user!.email,
    name: req.user!.name,
    role: req.user!.role,
  });
  await logAudit(req.user!.id, 'SITTING_UNLOCKED', 'Setting', 'sitting', 'Sitting module unlocked', req.ip);
  res.json({ unlocked: true, sittingToken });
});

app.put('/api/sitting/password', requireAuth, requirePermission('settings:manage'), async (req, res) => {
  const parsed = z
    .object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(4).max(64),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'புதிய கடவுச்சொல் குறைந்தது 4 எழுத்துகள் இருக்க வேண்டும்.' });
  }

  const row = await prisma.setting.findUnique({ where: { key: 'sitting_password_hash' } });
  const storedHash = row ? JSON.parse(row.valueJson)?.hash || '' : '';
  const ok = storedHash ? await bcrypt.compare(parsed.data.currentPassword, storedHash) : false;
  if (!ok) {
    return res.status(401).json({ error: 'தற்போதைய சிட்டிங் கடவுச்சொல் தவறாக உள்ளது' });
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.setting.upsert({
    where: { key: 'sitting_password_hash' },
    update: { valueJson: JSON.stringify({ hash: newHash }) },
    create: { key: 'sitting_password_hash', valueJson: JSON.stringify({ hash: newHash }) },
  });
  await logAudit(req.user!.id, 'CHANGE_SITTING_PASSWORD', 'Setting', 'sitting', 'Sitting password updated by admin', req.ip);
  res.json({ updated: true, message: 'சிட்டிங் கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது.' });
});

app.put('/api/settings', requireAuth, requirePermission('settings:manage'), async (req, res) => {
  const parsed = z.object({ key: z.string(), value: z.any() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  await prisma.setting.upsert({
    where: { key: parsed.data.key },
    update: { valueJson: JSON.stringify(parsed.data.value) },
    create: { key: parsed.data.key, valueJson: JSON.stringify(parsed.data.value) },
  });
  await logAudit(req.user!.id, 'UPDATE_SETTINGS', 'Setting', parsed.data.key, 'Updated studio settings', req.ip);
  res.json({ updated: true });
});

app.get('/api/admin/users', requireAuth, requirePermission('employees:manage'), async (_req, res) => {
  const [users, roles, permissions] = await Promise.all([
    prisma.user.findMany({
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        permissionOverrides: { include: { permission: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.role.findMany({ orderBy: { name: 'asc' } }),
    prisma.permission.findMany({ orderBy: { code: 'asc' } }),
  ]);

  res.json({
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role.name,
      isActive: u.isActive,
      twoFactorEnabled: u.twoFactorEnabled,
      languagePref: u.languagePref,
      lastLoginAt: u.lastLoginAt,
      overrides: u.permissionOverrides.map((o) => ({ code: o.permission.code, granted: o.granted })),
    })),
    roles,
    permissions,
  });
});

app.post('/api/admin/users', requireAuth, requirePermission('employees:manage'), async (req, res) => {
  const parsed = z
    .object({
      email: z.string().email(),
      name: z.string().min(2),
      password: z.string().min(12),
      roleName: z.enum(ALL_ROLE_NAMES as [RoleName, ...RoleName[]]),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  // Prevent privilege escalation: only OWNER can create OWNER or SUPER_ADMIN
  if ((parsed.data.roleName === 'OWNER' || parsed.data.roleName === 'SUPER_ADMIN') && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only OWNER can assign OWNER or SUPER_ADMIN roles.' });
  }

  const strength = validateStrongPassword(parsed.data.password);
  if (!strength.valid) return res.status(400).json({ error: strength.errors.join(' ') });

  const role = await prisma.role.findUnique({ where: { name: parsed.data.roleName } });
  if (!role) return res.status(400).json({ error: 'Role not found' });

  const email = parsed.data.email.trim().toLowerCase();
  const dup = await prisma.user.findUnique({ where: { email } });
  if (dup) return res.status(409).json({ error: 'An employee with this email already exists' });

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const created = await prisma.user.create({
    data: {
      email,
      name: parsed.data.name,
      passwordHash,
      roleId: role.id,
    },
  });
  await logAudit(req.user!.id, 'CREATE_USER', 'User', created.id, `Created ${created.email} (${parsed.data.roleName})`, req.ip);
  res.status(201).json({ user: { id: created.id, email: created.email, name: created.name, role: parsed.data.roleName, isActive: created.isActive } });
});

app.put('/api/admin/users/:id', requireAuth, requirePermission('employees:manage'), async (req, res) => {
  const targetId = String(req.params.id);
  const parsed = z
    .object({
      name: z.string().min(2).optional(),
      roleName: z.enum(ALL_ROLE_NAMES as [RoleName, ...RoleName[]]).optional(),
      isActive: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const target = await prisma.user.findUnique({ where: { id: targetId }, include: { role: true } });
  if (!target) return res.status(404).json({ error: 'Employee not found' });

  // Only OWNER can modify an OWNER or assign OWNER/SUPER_ADMIN
  if (target.role.name === 'OWNER' && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only an OWNER can modify an OWNER account.' });
  }
  if (
    parsed.data.roleName &&
    (parsed.data.roleName === 'OWNER' || parsed.data.roleName === 'SUPER_ADMIN') &&
    req.user!.role !== 'OWNER'
  ) {
    return res.status(403).json({ error: 'Only OWNER can assign OWNER or SUPER_ADMIN roles.' });
  }

  // Last OWNER protection: prevent demoting or suspending the last active OWNER
  if (target.role.name === 'OWNER') {
    const isDemoting = parsed.data.roleName && parsed.data.roleName !== 'OWNER';
    const isSuspending = parsed.data.isActive === false;
    if (isDemoting || isSuspending) {
      const activeOwners = await prisma.user.count({
        where: { isActive: true, role: { name: 'OWNER' } },
      });
      if (activeOwners <= 1) {
        return res.status(409).json({ error: 'Cannot demote or suspend the last active OWNER account.' });
      }
    }
  }

  let nextRoleId = target.roleId;
  if (parsed.data.roleName) {
    const r = await prisma.role.findUnique({ where: { name: parsed.data.roleName } });
    if (!r) return res.status(400).json({ error: 'Role not found' });
    nextRoleId = r.id;
  }

  const updated = await prisma.user.update({
    where: { id: targetId },
    data: {
      name: parsed.data.name ?? target.name,
      roleId: nextRoleId,
      isActive: parsed.data.isActive ?? target.isActive,
    },
    include: { role: true },
  });

  // Immediately revoke all sessions if suspended
  if (parsed.data.isActive === false) {
    await prisma.userSession.updateMany({
      where: { userId: targetId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  await logAudit(
    req.user!.id,
    'UPDATE_EMPLOYEE',
    'User',
    targetId,
    `Updated role=${updated.role.name}, isActive=${updated.isActive}`,
    req.ip
  );
  res.json({
    user: {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role.name,
      isActive: updated.isActive,
    },
  });
});

app.put('/api/admin/users/:id/permissions', requireAuth, requirePermission('roles:manage'), async (req, res) => {
  const targetId = String(req.params.id);
  const parsed = z
    .object({
      overrides: z.array(z.object({ code: z.string(), granted: z.boolean() })),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const target = await prisma.user.findUnique({ where: { id: targetId }, include: { role: true } });
  if (!target) return res.status(404).json({ error: 'Employee not found' });
  if (target.role.name === 'OWNER' && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Cannot modify OWNER permissions.' });
  }

  // Prevent granting permissions beyond caller's own authority
  if (req.user!.role !== 'OWNER') {
    for (const ov of parsed.data.overrides) {
      if (ov.granted && !req.user!.permissions.includes(ov.code)) {
        return res.status(403).json({ error: `Cannot grant permission "${ov.code}" beyond your own authority.` });
      }
    }
  }

  await prisma.userPermissionOverride.deleteMany({ where: { userId: targetId } });
  for (const ov of parsed.data.overrides) {
    const perm = await prisma.permission.findUnique({ where: { code: ov.code } });
    if (perm) {
      await prisma.userPermissionOverride.create({
        data: { userId: targetId, permissionId: perm.id, granted: ov.granted },
      });
    }
  }

  await logAudit(
    req.user!.id,
    'UPDATE_USER_PERMISSIONS',
    'User',
    targetId,
    `Set ${parsed.data.overrides.length} permission overrides`,
    req.ip
  );
  res.json({ updated: true });
});

app.post('/api/admin/users/:id/revoke-sessions', requireAuth, requirePermission('employees:manage'), async (req, res) => {
  const targetId = String(req.params.id);
  const result = await prisma.userSession.updateMany({
    where: { userId: targetId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await logAudit(req.user!.id, 'REVOKE_EMPLOYEE_SESSIONS', 'User', targetId, `Revoked ${result.count} sessions`, req.ip);
  res.json({ revokedCount: result.count });
});

app.get('/api/admin/users/:id/activity', requireAuth, requirePermission('employees:manage'), async (req, res) => {
  const targetId = String(req.params.id);
  const logs = await prisma.auditLog.findMany({
    where: { userId: targetId },
    take: 50,
    orderBy: { createdAt: 'desc' },
  });
  res.json({ logs });
});

app.post('/api/admin/invitations', requireAuth, requirePermission('employees:manage'), async (req, res) => {
  const parsed = z
    .object({
      email: z.string().email(),
      name: z.string().min(2),
      roleName: z.enum(ALL_ROLE_NAMES as [RoleName, ...RoleName[]]),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  if ((parsed.data.roleName === 'OWNER' || parsed.data.roleName === 'SUPER_ADMIN') && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only OWNER can invite OWNER or SUPER_ADMIN.' });
  }

  const rawToken = generateSecureToken(24);
  const email = parsed.data.email.trim().toLowerCase();
  const inv = await prisma.userInvitation.create({
    data: {
      email,
      name: parsed.data.name,
      roleName: parsed.data.roleName,
      tokenHash: sha256Hex(rawToken),
      invitedById: req.user!.id,
      expiresAt: new Date(Date.now() + 48 * 3600 * 1000), // 48 hours
    },
  });

  const emailRes = await sendSecurityEmail({
    to: email,
    subject: 'VAKYA ASTRO – Employee Invitation',
    text: `You have been invited to VAKYA ASTRO as ${parsed.data.roleName}. Use your invitation token to activate your account within 48 hours.`,
  });

  await logAudit(req.user!.id, 'CREATE_INVITATION', 'UserInvitation', inv.id, `Invited ${email} as ${parsed.data.roleName}`, req.ip);
  res.status(201).json({
    invitationId: inv.id,
    expiresAt: inv.expiresAt,
    emailDelivery: emailRes.status,
    ...(process.env.NODE_ENV !== 'production' ? { invitationToken: rawToken } : {}),
  });
});

app.post('/api/auth/accept-invitation', recoveryRateLimiter, async (req, res) => {
  const parsed = z.object({ token: z.string().min(16), password: z.string().min(12) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const strength = validateStrongPassword(parsed.data.password);
  if (!strength.valid) return res.status(400).json({ error: strength.errors.join(' ') });

  const inv = await prisma.userInvitation.findUnique({ where: { tokenHash: sha256Hex(parsed.data.token) } });
  if (!inv || inv.acceptedAt !== null || inv.expiresAt <= new Date()) {
    return res.status(400).json({ error: 'Invalid or expired invitation token' });
  }

  const role = await prisma.role.findUnique({ where: { name: inv.roleName } });
  if (!role) return res.status(400).json({ error: 'Assigned role no longer exists' });

  const existingUser = await prisma.user.findUnique({ where: { email: inv.email } });
  if (existingUser) return res.status(409).json({ error: 'Account already exists for this email' });

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const created = await prisma.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: { email: inv.email, name: inv.name, passwordHash, roleId: role.id },
    });
    await tx.userInvitation.update({ where: { id: inv.id }, data: { acceptedAt: new Date() } });
    return u;
  });

  await logAudit(created.id, 'ACCEPT_INVITATION', 'User', created.id, `Activated account (${inv.roleName})`, req.ip);
  res.status(201).json({ activated: true, email: created.email, role: inv.roleName });
});

app.get('/api/admin/audit-logs', requireAuth, requirePermission('audit:read'), async (_req, res) => {
  const logs = await prisma.auditLog.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true, email: true } } },
  });
  res.json({ logs });
});

app.post('/api/admin/backup', requireAuth, requirePermission('backup:manage'), async (req, res) => {
  const [customers, birthDetails, charts, marriageReports, pdfReports, settings] = await Promise.all([
    prisma.customer.findMany(),
    prisma.birthDetail.findMany(),
    prisma.horoscopeChart.findMany(),
    prisma.marriageReport.findMany(),
    prisma.pDFReport.findMany(),
    prisma.setting.findMany(),
  ]);
  const backup = {
    exportedAt: new Date().toISOString(),
    version: '1.0.0',
    data: { customers, birthDetails, charts, marriageReports, pdfReports, settings },
  };
  await logAudit(req.user!.id, 'BACKUP_DB', 'System', undefined, 'Exported full JSON backup', req.ip);
  res.json(backup);
});

app.post('/api/admin/restore', requireAuth, requirePermission('backup:manage'), async (req, res) => {
  const parsed = z.object({ data: z.object({ settings: z.array(z.any()).optional(), customers: z.array(z.any()).optional() }) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid backup format' });

  let restoredCustomers = 0;
  if (parsed.data.data.settings) {
    for (const s of parsed.data.data.settings) {
      await prisma.setting.upsert({
        where: { key: s.key },
        update: { valueJson: s.valueJson },
        create: { key: s.key, valueJson: s.valueJson },
      });
    }
  }
  if (parsed.data.data.customers) {
    for (const c of parsed.data.data.customers) {
      const exists = await prisma.customer.findUnique({ where: { id: c.id } });
      if (!exists) {
        await prisma.customer.create({
          data: {
            id: c.id,
            fullName: c.fullName,
            gender: c.gender,
            phone: c.phone,
            email: c.email,
            notes: c.notes,
            tags: c.tags || '[]',
            createdById: req.user!.id,
          },
        });
        restoredCustomers++;
      }
    }
  }
  await logAudit(req.user!.id, 'RESTORE_DB', 'System', undefined, `Restored ${restoredCustomers} customers`, req.ip);
  res.json({ restored: true, restoredCustomers });
});

// ==========================================
// ENCRYPTED BACKUP & VERIFIED RESTORE (STEP D)
// ==========================================
app.get('/api/admin/backups', requireAuth, requirePermission('backup:manage'), async (_req, res) => {
  const [backups, retentionCount] = await Promise.all([
    prisma.backupRecord.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    getRetentionCount(),
  ]);
  res.json({ backups, retentionCount });
});

app.post('/api/admin/backups/encrypted', requireAuth, requirePermission('backup:manage'), async (req, res) => {
  const rec = await createEncryptedBackup({ triggerType: 'MANUAL', createdById: req.user!.id });
  await logAudit(req.user!.id, 'CREATE_ENCRYPTED_BACKUP', 'BackupRecord', rec.id, `Created ${rec.fileName}`, req.ip);
  res.status(201).json({ backup: rec });
});

app.put('/api/admin/backups/retention', requireAuth, requireRole('OWNER'), async (req, res) => {
  const parsed = z.object({ retentionCount: z.number().int().min(1).max(100) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  await setRetentionCount(parsed.data.retentionCount);
  await logAudit(req.user!.id, 'UPDATE_BACKUP_RETENTION', 'Setting', 'backup_policy', `retention=${parsed.data.retentionCount}`, req.ip);
  res.json({ retentionCount: parsed.data.retentionCount });
});

app.post('/api/admin/backups/:id/verify', requireAuth, requirePermission('backup:manage'), async (req, res) => {
  try {
    const result = await verifyRestoreInIsolatedDb(String(req.params.id));
    await logAudit(req.user!.id, 'VERIFY_BACKUP_RESTORE', 'BackupRecord', String(req.params.id), 'Verified in isolated DB', req.ip);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Backup verification failed' });
  }
});

app.post('/api/admin/backups/:id/restore', requireAuth, requireRole('OWNER'), async (req, res) => {
  try {
    const result = await restoreFromEncryptedBackup(String(req.params.id), req.user!.id);
    await logAudit(req.user!.id, 'RESTORE_ENCRYPTED_BACKUP', 'BackupRecord', String(req.params.id), `Restored ${result.restoredCustomers} customers`, req.ip);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Backup restore failed' });
  }
});

app.get('/api/admin/backups/:id/download', apiRateLimiter, requireAuth, requireRole('OWNER'), async (req, res) => {
  const rec = await prisma.backupRecord.findUnique({ where: { id: String(req.params.id) } });
  if (!rec) return res.status(404).json({ error: 'Backup record not found' });
  try {
    decryptAndVerifyBackupFile(rec.storagePath);
  } catch (err: any) {
    return res.status(404).json({ error: err?.message || 'Backup file unavailable or failed integrity verification' });
  }
  await logAudit(req.user!.id, 'DOWNLOAD_ENCRYPTED_BACKUP', 'BackupRecord', rec.id, `Downloaded ${rec.fileName}`, req.ip);
  res.download(rec.storagePath, rec.fileName);
});

app.post('/api/admin/backups/encrypted/export', apiRateLimiter, requireAuth, requireRole('OWNER'), async (req, res) => {
  const rec = await createEncryptedBackup({ triggerType: 'MANUAL', createdById: req.user!.id });
  decryptAndVerifyBackupFile(rec.storagePath);
  await logAudit(req.user!.id, 'EXPORT_ENCRYPTED_BACKUP', 'BackupRecord', rec.id, `Streamed ${rec.fileName}`, req.ip);
  res.download(rec.storagePath, rec.fileName);
});

// ==========================================
// SUPABASE PRIVATE STORAGE CONTROLLER
// ==========================================
const supabaseBucketEnum = z.enum(SUPABASE_BUCKETS);

app.get('/api/storage/supabase/status', requireAuth, requirePermission('settings:manage'), (_req, res) => {
  res.json({
    ...isSupabaseStorageConfigured(),
    buckets: SUPABASE_BUCKETS,
  });
});

app.post('/api/storage/supabase/buckets/ensure', requireAuth, requireRole('OWNER'), async (req, res) => {
  try {
    const results = await ensurePrivateBuckets();
    await logAudit(req.user!.id, 'SUPABASE_ENSURE_BUCKETS', 'Storage', undefined, 'Verified 4 private buckets', req.ip);
    res.json({ buckets: results });
  } catch (err: any) {
    const status = err instanceof SupabaseStorageError ? err.status : 500;
    res.status(status).json({ error: err?.message || 'Failed to verify Supabase buckets' });
  }
});

app.post('/api/storage/supabase/upload', requireAuth, requirePermission('customers:write'), async (req, res) => {
  const parsed = z
    .object({
      bucket: supabaseBucketEnum,
      customerId: z.string().optional(),
      fileName: z.string().min(1),
      mimeType: z.string().min(3),
      contentBase64: z.string().min(1),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { bucket, customerId, fileName, mimeType, contentBase64 } = parsed.data;
  if (bucket === 'encrypted-backups' && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only OWNER may upload encrypted backups.' });
  }
  if (customerId) {
    const cust = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!cust) return res.status(404).json({ error: 'Customer not found.' });
  }

  try {
    const buffer = Buffer.from(contentBase64, 'base64');
    const uploaded = await uploadPrivateObject({ bucket, customerId, fileName, mimeType, buffer });
    await logAudit(req.user!.id, 'SUPABASE_UPLOAD', 'Storage', uploaded.objectPath, `${bucket}: ${uploaded.sizeBytes} bytes`, req.ip);
    res.status(201).json(uploaded);
  } catch (err: any) {
    const status = err instanceof SupabaseStorageError ? err.status : 500;
    res.status(status).json({ error: err?.message || 'Supabase upload failed' });
  }
});

app.post('/api/storage/supabase/signed-url', requireAuth, requirePermission('reports:read'), async (req, res) => {
  const parsed = z
    .object({
      bucket: supabaseBucketEnum,
      customerId: z.string().optional(),
      objectPath: z.string().min(3),
      expiresInSeconds: z.number().int().min(15).max(300).default(60),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { bucket, customerId, objectPath, expiresInSeconds } = parsed.data;
  if (bucket === 'encrypted-backups' && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only OWNER may access encrypted backups.' });
  }

  try {
    assertCustomerObjectScope(bucket, objectPath, customerId);
    const signed = await createPrivateSignedUrl(bucket, objectPath, expiresInSeconds);
    await logAudit(req.user!.id, 'SUPABASE_SIGNED_URL', 'Storage', objectPath, `ttl=${signed.expiresInSeconds}s`, req.ip);
    res.json(signed);
  } catch (err: any) {
    const status = err instanceof SupabaseStorageError ? err.status : 500;
    res.status(status).json({ error: err?.message || 'Signed URL generation failed' });
  }
});

app.get('/api/storage/supabase/download', requireAuth, requirePermission('reports:read'), async (req, res) => {
  const bucket = String(req.query.bucket || '') as SupabaseBucket;
  const objectPath = String(req.query.objectPath || '');
  const customerId = req.query.customerId ? String(req.query.customerId) : undefined;
  if (!SUPABASE_BUCKETS.includes(bucket) || !objectPath) {
    return res.status(400).json({ error: 'Valid bucket and objectPath are required.' });
  }
  if (bucket === 'encrypted-backups' && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only OWNER may download encrypted backups.' });
  }

  try {
    assertCustomerObjectScope(bucket, objectPath, customerId);
    const buf = await downloadPrivateObject(bucket, objectPath);
    await logAudit(req.user!.id, 'SUPABASE_DOWNLOAD', 'Storage', objectPath, `${bucket}`, req.ip);
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(objectPath)}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.send(buf);
  } catch (err: any) {
    const status = err instanceof SupabaseStorageError ? err.status : 500;
    res.status(status).json({ error: err?.message || 'Supabase download failed' });
  }
});

app.delete('/api/storage/supabase/object', requireAuth, requirePermission('customers:delete'), async (req, res) => {
  const parsed = z
    .object({
      bucket: supabaseBucketEnum,
      customerId: z.string().optional(),
      objectPath: z.string().min(3),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { bucket, customerId, objectPath } = parsed.data;
  if (bucket === 'encrypted-backups' && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only OWNER may delete encrypted backups.' });
  }

  try {
    assertCustomerObjectScope(bucket, objectPath, customerId);
    const result = await deletePrivateObject(bucket, objectPath);
    await logAudit(req.user!.id, 'SUPABASE_DELETE', 'Storage', objectPath, `${bucket}`, req.ip);
    res.json(result);
  } catch (err: any) {
    const status = err instanceof SupabaseStorageError ? err.status : 500;
    res.status(status).json({ error: err?.message || 'Supabase delete failed' });
  }
});

app.get('/api/storage/supabase/metadata', requireAuth, requirePermission('reports:read'), async (req, res) => {
  const bucket = String(req.query.bucket || '') as SupabaseBucket;
  const customerId = req.query.customerId ? String(req.query.customerId) : undefined;
  if (!SUPABASE_BUCKETS.includes(bucket)) {
    return res.status(400).json({ error: 'Valid bucket is required.' });
  }
  if (bucket === 'encrypted-backups' && req.user!.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only OWNER may list encrypted backups.' });
  }
  if (bucket !== 'encrypted-backups' && !customerId) {
    return res.status(400).json({ error: 'customerId is required for customer-scoped metadata listing.' });
  }

  try {
    const prefix = bucket === 'encrypted-backups' ? 'backups' : `customers/${customerId}`;
    const items = await listPrivateObjectsMetadata(bucket, prefix);
    res.json({ bucket, prefix, items });
  } catch (err: any) {
    const status = err instanceof SupabaseStorageError ? err.status : 500;
    res.status(status).json({ error: err?.message || 'Supabase metadata listing failed' });
  }
});

// ==========================================
// COMMERCIAL LICENSE MANAGEMENT (STEP D)
// ==========================================
app.get('/api/admin/licenses', requireAuth, requireRole('OWNER'), async (_req, res) => {
  const licenses = await prisma.license.findMany({
    orderBy: { issuedAt: 'desc' },
    include: {
      activations: {
        select: { id: true, deviceLabel: true, lastVerifiedAt: true, revokedAt: true, createdAt: true },
      },
    },
  });
  res.json({
    licenses: licenses.map((l) => ({
      id: l.id,
      keyPrefix: l.keyPrefix,
      planType: l.planType,
      status: l.status,
      paymentStatus: l.paymentStatus,
      maxDevices: l.maxDevices,
      offlineGraceDays: l.offlineGraceDays,
      issuedAt: l.issuedAt,
      expiresAt: l.expiresAt,
      revokedAt: l.revokedAt,
      notes: l.notes,
      activations: l.activations,
    })),
  });
});

app.post('/api/admin/licenses', requireAuth, requireRole('OWNER'), async (req, res) => {
  const parsed = z
    .object({
      planType: z.enum(['TRIAL', 'MONTHLY', 'YEARLY']),
      paymentStatus: z.enum(['TRIAL', 'MANUAL_OWNER_ISSUED', 'VERIFIED_GATEWAY']).default('MANUAL_OWNER_ISSUED'),
      maxDevices: z.number().int().min(1).max(100).optional(),
      offlineGraceDays: z.number().int().min(0).max(30).optional(),
      notes: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const issued = await issueLicense({ ...parsed.data, issuedById: req.user!.id });
    await logAudit(req.user!.id, 'ISSUE_LICENSE', 'License', issued.license.id, `Issued ${parsed.data.planType} (${parsed.data.paymentStatus})`, req.ip);
    res.status(201).json({
      license: {
        id: issued.license.id,
        keyPrefix: issued.license.keyPrefix,
        planType: issued.license.planType,
        status: issued.license.status,
        paymentStatus: issued.license.paymentStatus,
        expiresAt: issued.license.expiresAt,
        maxDevices: issued.license.maxDevices,
      },
      licenseKey: issued.rawLicenseKey, // Shown once upon issuance; stored hashed
    });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to issue license' });
  }
});

app.post('/api/admin/licenses/:id/renew', requireAuth, requireRole('OWNER'), async (req, res) => {
  const parsed = z.object({ additionalDays: z.number().int().min(1).max(3650) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const lic = await prisma.license.findUnique({ where: { id: String(req.params.id) } });
  if (!lic) return res.status(404).json({ error: 'License not found' });
  const base = lic.expiresAt > new Date() ? lic.expiresAt.getTime() : Date.now();
  const nextExp = new Date(base + parsed.data.additionalDays * 86400 * 1000);

  const updated = await prisma.license.update({
    where: { id: lic.id },
    data: { expiresAt: nextExp, status: 'ACTIVE', revokedAt: null },
  });
  await logAudit(req.user!.id, 'RENEW_LICENSE', 'License', lic.id, `Extended by ${parsed.data.additionalDays} days`, req.ip);
  res.json({ license: updated });
});

app.post('/api/admin/licenses/:id/revoke', requireAuth, requireRole('OWNER'), async (req, res) => {
  const lic = await prisma.license.findUnique({ where: { id: String(req.params.id) } });
  if (!lic) return res.status(404).json({ error: 'License not found' });
  const updated = await prisma.license.update({
    where: { id: lic.id },
    data: { status: 'REVOKED', revokedAt: new Date() },
  });
  await logAudit(req.user!.id, 'REVOKE_LICENSE', 'License', lic.id, 'Revoked license', req.ip);
  res.json({ revoked: true, status: updated.status });
});

app.post('/api/licenses/activate', async (req, res) => {
  const parsed = z
    .object({
      licenseKey: z.string().min(10),
      deviceId: z.string().min(4),
      deviceLabel: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const result = await activateLicenseDevice({
    ...parsed.data,
    userAgent: String(req.headers['user-agent'] || ''),
  });
  if (!result.ok) return res.status(result.status).json({ error: result.error });
  res.json(result);
});

app.post('/api/licenses/verify', async (req, res) => {
  const parsed = z
    .object({
      licenseKey: z.string().min(10),
      deviceId: z.string().min(4),
      clientClockMs: z.number().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const result = await verifyLicenseServerSide({
    ...parsed.data,
    userAgent: String(req.headers['user-agent'] || ''),
  });
  res.status(result.valid ? 200 : 403).json(result);
});

// ==========================================
// OWNER API INTEGRATIONS & PROKERALA REFERENCE
// ==========================================
app.get('/api/admin/integrations', requireAuth, requireRole('OWNER'), async (_req, res) => {
  const integrations = await getIntegrationsState();
  res.json({ integrations });
});

app.put('/api/admin/integrations/:provider/toggle', requireAuth, requireRole('OWNER'), async (req, res) => {
  const provider = String(req.params.provider) as ProviderName;
  if (!['prokerala', 'gemini', 'openai'].includes(provider)) {
    return res.status(400).json({ error: 'Invalid provider' });
  }
  const parsed = z.object({ enabled: z.boolean() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const integrations = await updateProviderState(provider, {
    enabled: parsed.data.enabled,
    status: parsed.data.enabled ? 'DISCONNECTED' : 'DISABLED',
  });
  await logAudit(req.user!.id, 'TOGGLE_INTEGRATION', 'Integration', provider, `Set enabled=${parsed.data.enabled}`, req.ip);
  res.json({ integrations });
});

app.post('/api/admin/integrations/:provider/test', requireAuth, requireRole('OWNER'), async (req, res) => {
  const provider = String(req.params.provider) as ProviderName;
  if (!['prokerala', 'gemini', 'openai'].includes(provider)) {
    return res.status(400).json({ error: 'Invalid provider' });
  }

  let testResult: any;
  if (provider === 'prokerala') {
    try {
      testResult = await testProkeralaConnection();
    } catch (err: any) {
      testResult = {
        connected: false,
        status: err instanceof ProkeralaApiError && err.code === 'NOT_CONFIGURED' ? 'NOT_CONFIGURED' : 'ERROR',
        error: err?.message || 'Prokerala test failed',
      };
    }
  } else if (provider === 'gemini') {
    testResult = await testGeminiConnection();
  } else {
    testResult = await testOpenAiConnection();
  }

  const integrations = await getIntegrationsState();
  await logAudit(req.user!.id, 'TEST_INTEGRATION', 'Integration', provider, `connected=${Boolean(testResult.connected)}`, req.ip);
  res.json({ testResult, integrations });
});

app.post('/api/prokerala/panchang', requireAuth, async (req, res) => {
  const parsed = z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      latitude: z.number(),
      longitude: z.number(),
      timezone: z.string().default('Asia/Kolkata'),
      la: z.string().default('en'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const data = await fetchProkeralaPanchang(parsed.data);
    res.json(data);
  } catch (err: any) {
    const status = err instanceof ProkeralaApiError ? err.httpStatus : 502;
    res.status(status).json({ error: err?.message || 'Prokerala Panchang reference unavailable', code: err?.code || 'UPSTREAM_ERROR' });
  }
});

app.post('/api/prokerala/kundli', requireAuth, async (req, res) => {
  const parsed = z
    .object({
      birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      birthTime: z.string().min(4),
      latitude: z.number(),
      longitude: z.number(),
      timezone: z.string().default('Asia/Kolkata'),
      la: z.string().default('en'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const data = await fetchProkeralaKundliPackage(parsed.data);
    res.json(data);
  } catch (err: any) {
    const status = err instanceof ProkeralaApiError ? err.httpStatus : 502;
    res.status(status).json({ error: err?.message || 'Prokerala Kundli reference unavailable', code: err?.code || 'UPSTREAM_ERROR' });
  }
});

app.post('/api/prokerala/porutham', requireAuth, async (req, res) => {
  const parsed = z
    .object({
      girlDate: z.string(),
      girlTime: z.string(),
      girlLat: z.number(),
      girlLon: z.number(),
      boyDate: z.string(),
      boyTime: z.string(),
      boyLat: z.number(),
      boyLon: z.number(),
      timezone: z.string().default('Asia/Kolkata'),
      la: z.string().default('en'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const data = await fetchProkeralaPorutham(parsed.data);
    res.json(data);
  } catch (err: any) {
    const status = err instanceof ProkeralaApiError ? err.httpStatus : 502;
    res.status(status).json({ error: err?.message || 'Prokerala Porutham reference unavailable', code: err?.code || 'UPSTREAM_ERROR' });
  }
});

// Serve built client in production
const appDir = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(appDir, '..', '..', 'client', 'dist');
app.use(express.static(clientDist));

// SPA fallback for client routes (never intercept /api, /storage, /assets, or file extensions)
app.get('*', (req, res, next) => {
  if (
    req.path.startsWith('/api/') ||
    req.path === '/api' ||
    req.path.startsWith('/storage/') ||
    req.path === '/storage' ||
    req.path.startsWith('/assets/') ||
    path.extname(req.path) !== ''
  ) {
    return next();
  }
  const indexPath = path.join(clientDist, 'index.html');
  if (!fs.existsSync(indexPath)) {
    return next();
  }
  res.sendFile(indexPath);
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});
