import crypto from 'node:crypto';

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function generateNumericOtp(digits = 6): string {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function validateProductionSecrets() {
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
      throw new Error('FATAL: JWT_SECRET must be set (min 16 chars) in production.');
    }
    if (!process.env.BACKUP_ENCRYPTION_KEY || process.env.BACKUP_ENCRYPTION_KEY.trim().length < 16) {
      throw new Error('FATAL: BACKUP_ENCRYPTION_KEY must be set (min 16 chars) in production.');
    }
  }
}

export function deriveAes256Key(secret: string): Buffer {
  return crypto.scryptSync(secret, 'vakya-astro-salt-v1', 32);
}

export function encryptAes256Gcm(plaintext: string, secret: string): {
  ivHex: string;
  authTagHex: string;
  ciphertextHex: string;
} {
  const key = deriveAes256Key(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ivHex: iv.toString('hex'),
    authTagHex: authTag.toString('hex'),
    ciphertextHex: encrypted.toString('hex'),
  };
}

export function decryptAes256Gcm(
  payload: { ivHex: string; authTagHex: string; ciphertextHex: string },
  secret: string
): string {
  const key = deriveAes256Key(secret);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(payload.ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(payload.authTagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertextHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function validateStrongPassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (password.length < 12) errors.push('Password must be at least 12 characters long.');
  if (!/[A-Z]/.test(password)) errors.push('Password must include at least one uppercase letter.');
  if (!/[a-z]/.test(password)) errors.push('Password must include at least one lowercase letter.');
  if (!/[0-9]/.test(password)) errors.push('Password must include at least one number.');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('Password must include at least one special character.');
  return { valid: errors.length === 0, errors };
}

export async function sendSecurityEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<{ delivered: boolean; status: 'SENT' | 'BLOCKED'; reason?: string }> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim() || 'security@vakyaastro.com';
  const webhookUrl = process.env.EMAIL_WEBHOOK_URL?.trim();

  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [params.to],
          subject: params.subject,
          text: params.text,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (resp.ok) return { delivered: true, status: 'SENT' };
      return { delivered: false, status: 'BLOCKED', reason: `Email provider error (HTTP ${resp.status})` };
    } catch {
      return { delivered: false, status: 'BLOCKED', reason: 'Email provider network failure' };
    }
  }

  if (webhookUrl) {
    try {
      const resp = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
        signal: AbortSignal.timeout(8000),
      });
      if (resp.ok) return { delivered: true, status: 'SENT' };
      return { delivered: false, status: 'BLOCKED', reason: `Webhook error (HTTP ${resp.status})` };
    } catch {
      return { delivered: false, status: 'BLOCKED', reason: 'Webhook network failure' };
    }
  }

  return {
    delivered: false,
    status: 'BLOCKED',
    reason: 'Email provider not configured (RESEND_API_KEY / EMAIL_WEBHOOK_URL absent)',
  };
}
