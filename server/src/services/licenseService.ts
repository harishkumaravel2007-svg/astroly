import crypto from 'node:crypto';
import { prisma } from '../prisma/client.js';
import { sha256Hex } from './securityService.js';

export type LicensePlanType = 'TRIAL' | 'MONTHLY' | 'YEARLY';
export type PaymentVerificationMode = 'TRIAL' | 'MANUAL_OWNER_ISSUED' | 'VERIFIED_GATEWAY';

function generateLicenseKey(): string {
  const seg = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `VAKYA-${seg()}-${seg()}-${seg()}-${seg()}`;
}

export function computeDeviceHash(deviceId: string, userAgent = ''): string {
  const salt = process.env.JWT_SECRET?.trim() || 'vakya-device-bind-salt';
  return crypto.createHmac('sha256', salt).update(`${deviceId.trim()}::${userAgent.trim()}`).digest('hex');
}

export async function issueLicense(params: {
  planType: LicensePlanType;
  paymentStatus: PaymentVerificationMode;
  maxDevices?: number;
  offlineGraceDays?: number;
  issuedById: string;
  notes?: string;
  durationDaysOverride?: number;
}) {
  // Never allow fake payment confirmations
  if (params.paymentStatus === 'VERIFIED_GATEWAY') {
    const hasGateway = Boolean(process.env.STRIPE_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET);
    if (!hasGateway) {
      throw new Error('Payment gateway is not configured; cannot issue VERIFIED_GATEWAY license without real verification.');
    }
  }
  if (params.planType !== 'TRIAL' && params.paymentStatus === 'TRIAL') {
    throw new Error('Paid plans (MONTHLY/YEARLY) require MANUAL_OWNER_ISSUED or VERIFIED_GATEWAY.');
  }

  const rawKey = generateLicenseKey();
  const days =
    params.durationDaysOverride ??
    (params.planType === 'TRIAL' ? 14 : params.planType === 'MONTHLY' ? 30 : 365);

  const maxDevices = params.maxDevices ?? (params.planType === 'TRIAL' ? 1 : 3);
  const offlineGraceDays = params.offlineGraceDays ?? (params.planType === 'TRIAL' ? 2 : 7);

  const license = await prisma.license.create({
    data: {
      licenseKeyHash: sha256Hex(rawKey),
      keyPrefix: rawKey.slice(0, 10),
      planType: params.planType,
      status: 'ACTIVE',
      paymentStatus: params.paymentStatus,
      maxDevices,
      offlineGraceDays,
      issuedById: params.issuedById,
      expiresAt: new Date(Date.now() + days * 86400 * 1000),
      notes: params.notes ?? null,
    },
  });

  return { license, rawLicenseKey: rawKey };
}

export async function activateLicenseDevice(params: {
  licenseKey: string;
  deviceId: string;
  deviceLabel?: string;
  userAgent?: string;
}) {
  const keyHash = sha256Hex(params.licenseKey.trim().toUpperCase());
  const license = await prisma.license.findUnique({
    where: { licenseKeyHash: keyHash },
    include: { activations: { where: { revokedAt: null } } },
  });

  if (!license) return { ok: false as const, status: 404, error: 'Invalid license key' };
  if (license.status === 'REVOKED' || license.revokedAt) {
    return { ok: false as const, status: 403, error: 'License has been revoked' };
  }
  if (license.status === 'SUSPENDED') {
    return { ok: false as const, status: 403, error: 'License is suspended' };
  }
  if (license.expiresAt <= new Date()) {
    await prisma.license.update({ where: { id: license.id }, data: { status: 'EXPIRED' } });
    return { ok: false as const, status: 403, error: 'License has expired' };
  }

  const deviceHash = computeDeviceHash(params.deviceId, params.userAgent);
  const existing = license.activations.find((a) => a.deviceHash === deviceHash);
  const nowMs = BigInt(Date.now());

  if (existing) {
    const updated = await prisma.licenseActivation.update({
      where: { id: existing.id },
      data: { lastVerifiedAt: new Date(), lastServerClockMs: nowMs },
    });
    return {
      ok: true as const,
      duplicate: true,
      licenseId: license.id,
      planType: license.planType,
      expiresAt: license.expiresAt,
      offlineGraceDays: license.offlineGraceDays,
      activationId: updated.id,
    };
  }

  if (license.activations.length >= license.maxDevices) {
    return {
      ok: false as const,
      status: 403,
      error: `Device activation limit reached (${license.maxDevices} max devices).`,
    };
  }

  const created = await prisma.licenseActivation.create({
    data: {
      licenseId: license.id,
      deviceHash,
      deviceLabel: params.deviceLabel || 'Workstation',
      lastServerClockMs: nowMs,
    },
  });

  return {
    ok: true as const,
    duplicate: false,
    licenseId: license.id,
    planType: license.planType,
    expiresAt: license.expiresAt,
    offlineGraceDays: license.offlineGraceDays,
    activationId: created.id,
  };
}

export async function verifyLicenseServerSide(params: {
  licenseKey: string;
  deviceId: string;
  userAgent?: string;
  clientClockMs?: number;
}) {
  const keyHash = sha256Hex(params.licenseKey.trim().toUpperCase());
  const license = await prisma.license.findUnique({ where: { licenseKeyHash: keyHash } });
  if (!license) return { valid: false, reason: 'NOT_FOUND' };
  if (license.status === 'REVOKED' || license.revokedAt) return { valid: false, reason: 'REVOKED' };
  if (license.status === 'SUSPENDED') return { valid: false, reason: 'SUSPENDED' };

  const deviceHash = computeDeviceHash(params.deviceId, params.userAgent);
  const act = await prisma.licenseActivation.findUnique({
    where: { licenseId_deviceHash: { licenseId: license.id, deviceHash } },
  });
  if (!act || act.revokedAt) return { valid: false, reason: 'DEVICE_NOT_ACTIVATED' };

  // Clock rollback tampering check
  if (params.clientClockMs && BigInt(params.clientClockMs) < act.lastServerClockMs - BigInt(300_000)) {
    return { valid: false, reason: 'CLOCK_TAMPER_DETECTED' };
  }

  const now = new Date();
  if (license.expiresAt <= now) {
    const graceEnd = new Date(license.expiresAt.getTime() + license.offlineGraceDays * 86400 * 1000);
    if (now <= graceEnd) {
      return {
        valid: true,
        inGracePeriod: true,
        graceEndsAt: graceEnd.toISOString(),
        planType: license.planType,
        expiresAt: license.expiresAt.toISOString(),
      };
    }
    await prisma.license.update({ where: { id: license.id }, data: { status: 'EXPIRED' } });
    return { valid: false, reason: 'EXPIRED' };
  }

  await prisma.licenseActivation.update({
    where: { id: act.id },
    data: { lastVerifiedAt: now, lastServerClockMs: BigInt(Date.now()) },
  });

  return {
    valid: true,
    inGracePeriod: false,
    planType: license.planType,
    expiresAt: license.expiresAt.toISOString(),
    offlineGraceDays: license.offlineGraceDays,
  };
}
