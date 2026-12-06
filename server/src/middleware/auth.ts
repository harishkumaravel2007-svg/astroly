import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma/client.js';

export type RoleName =
  | 'OWNER'
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'ADMINISTRATOR'
  | 'SENIOR_ASTROLOGER'
  | 'ASTROLOGER'
  | 'OPERATOR'
  | 'ACCOUNTANT'
  | 'VIEWER';

export const ALL_ROLE_NAMES: RoleName[] = [
  'OWNER',
  'SUPER_ADMIN',
  'ADMIN',
  'ADMINISTRATOR',
  'SENIOR_ASTROLOGER',
  'ASTROLOGER',
  'OPERATOR',
  'ACCOUNTANT',
  'VIEWER',
];

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: RoleName;
  languagePref: string;
  permissions: string[];
  sessionId: string;
  tokenId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

let cachedEphemeralSecret: string | null = null;

export function getJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production (min 16 chars).');
  }
  if (!cachedEphemeralSecret) {
    cachedEphemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return cachedEphemeralSecret;
}

export function signSessionToken(user: { id: string; email: string; name: string; role: string }) {
  const jti = crypto.randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  const token = jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role, jti },
    getJwtSecret(),
    { expiresIn: expiresIn as jwt.SignOptions['expiresIn'] }
  );
  const ttlMs = expiresIn.endsWith('h')
    ? parseInt(expiresIn, 10) * 3600 * 1000
    : expiresIn.endsWith('d')
    ? parseInt(expiresIn, 10) * 86400 * 1000
    : 7 * 86400 * 1000;

  return {
    token,
    jti,
    expiresAt: new Date(Date.now() + ttlMs),
  };
}

export function computeEffectivePermissions(
  rolePermissions: Array<{ permission: { code: string } }>,
  overrides: Array<{ granted: boolean; permission: { code: string } }>
): string[] {
  const set = new Set(rolePermissions.map((rp) => rp.permission.code));
  for (const ov of overrides) {
    if (ov.granted) set.add(ov.permission.code);
    else set.delete(ov.permission.code);
  }
  return Array.from(set);
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, getJwtSecret()) as { sub: string; jti?: string };
    if (!decoded.jti) {
      return res.status(401).json({ error: 'Invalid session token' });
    }

    const session = await prisma.userSession.findUnique({
      where: { tokenId: decoded.jti },
      include: {
        user: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
            permissionOverrides: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      !session.user ||
      !session.user.isActive
    ) {
      return res.status(401).json({ error: 'Session expired, revoked, or account suspended' });
    }

    await prisma.userSession
      .update({ where: { id: session.id }, data: { lastActiveAt: new Date() } })
      .catch(() => {});

    const effectivePerms = computeEffectivePermissions(
      session.user.role.permissions,
      session.user.permissionOverrides
    );

    req.user = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role.name as RoleName,
      languagePref: session.user.languagePref,
      permissions: effectivePerms,
      sessionId: session.id,
      tokenId: session.tokenId,
    };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireRole(...roles: RoleName[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Requires one of roles: ${roles.join(', ')}` });
    }
    next();
  };
}

export function requirePermission(...requiredCodes: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (req.user.role === 'OWNER') return next();
    const missing = requiredCodes.filter((code) => !req.user!.permissions.includes(code));
    if (missing.length > 0) {
      return res.status(403).json({ error: `Missing required permission(s): ${missing.join(', ')}` });
    }
    next();
  };
}

export async function logAudit(
  userId: string | undefined,
  action: string,
  entityType: string,
  entityId?: string,
  details?: string,
  ipAddress?: string
) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId ?? null,
        action,
        entityType,
        entityId: entityId ?? null,
        details: details ?? null,
        ipAddress: ipAddress ?? null,
      },
    });
  } catch {
    // Non-blocking audit log
  }
}
