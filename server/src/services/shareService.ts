import crypto from 'node:crypto';
import { getJwtSecret } from '../middleware/auth.js';
import { prisma } from '../prisma/client.js';

const REVOKED_KEY = 'revoked_share_tokens';

export interface ShareTokenPayload {
  chartId: string;
  jti: string;
  iat: number;
  exp: number;
}

function b64urlEncode(buf: Buffer | string): string {
  return Buffer.from(buf).toString('base64url');
}

function b64urlDecode(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf8');
}

function signPayload(encoded: string): string {
  return crypto
    .createHmac('sha256', `${getJwtSecret()}:share-v1`)
    .update(encoded)
    .digest('base64url');
}

async function getRevokedSet(): Promise<Record<string, number>> {
  const row = await prisma.setting.findUnique({ where: { key: REVOKED_KEY } }).catch(() => null);
  if (!row) return {};
  try {
    const parsed = JSON.parse(row.valueJson) as Record<string, number>;
    const now = Math.floor(Date.now() / 1000);
    // Prune expired revocations to keep setting compact
    const pruned: Record<string, number> = {};
    for (const [k, exp] of Object.entries(parsed)) {
      if (typeof exp === 'number' && exp > now) pruned[k] = exp;
    }
    return pruned;
  } catch {
    return {};
  }
}

export function createReadOnlyShareToken(chartId: string, expiresInHours = 168): {
  token: string;
  jti: string;
  expiresAt: string;
} {
  const hours = Math.min(720, Math.max(1, Math.floor(expiresInHours)));
  const now = Math.floor(Date.now() / 1000);
  const exp = now + hours * 3600;
  const jti = crypto.randomBytes(16).toString('hex');
  const payload: ShareTokenPayload = { chartId, jti, iat: now, exp };
  const encoded = b64urlEncode(JSON.stringify(payload));
  const sig = signPayload(encoded);
  return {
    token: `${encoded}.${sig}`,
    jti,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export async function verifyReadOnlyShareToken(token: string): Promise<ShareTokenPayload | null> {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  let payload: ShareTokenPayload;
  try {
    payload = JSON.parse(b64urlDecode(encoded)) as ShareTokenPayload;
  } catch {
    return null;
  }

  if (!payload?.chartId || !payload?.jti || typeof payload.exp !== 'number') {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp <= now) {
    return null;
  }

  const revoked = await getRevokedSet();
  if (revoked[payload.jti]) {
    return null;
  }

  return payload;
}

export async function revokeShareToken(jti: string, exp?: number): Promise<void> {
  const cleanJti = String(jti || '').trim();
  if (!cleanJti) return;
  const revoked = await getRevokedSet();
  revoked[cleanJti] = exp && exp > 0 ? exp : Math.floor(Date.now() / 1000) + 30 * 86400;
  await prisma.setting.upsert({
    where: { key: REVOKED_KEY },
    update: { valueJson: JSON.stringify(revoked) },
    create: { key: REVOKED_KEY, valueJson: JSON.stringify(revoked) },
  });
}

export function sanitizeSharedChart(chartData: any, meta: { calculationMethod: string; createdAt: Date | string }) {
  return {
    readOnly: true,
    calculationMethod: meta.calculationMethod,
    createdAt: meta.createdAt,
    input: {
      name: chartData?.input?.name || '',
      birthDate: chartData?.input?.birthDate || '',
      birthTime: chartData?.input?.birthTime || '',
      birthPlace: chartData?.input?.birthPlace || '',
      gender: chartData?.input?.gender || '',
      method: chartData?.input?.method || meta.calculationMethod,
    },
    ayanamsa: chartData?.ayanamsa,
    lagna: chartData?.lagna,
    moonSign: chartData?.moonSign,
    sunSign: chartData?.sunSign,
    panchangamAtBirth: chartData?.panchangamAtBirth,
    planets: chartData?.planets || [],
    rasiChart: chartData?.rasiChart || [],
    navamsaChart: chartData?.navamsaChart || [],
    vimshottariDasha: chartData?.vimshottariDasha,
  };
}
