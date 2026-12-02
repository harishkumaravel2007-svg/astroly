import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PG_BIN = process.env.PG_BIN_DIR || '';
const exe = (name) => (PG_BIN ? path.join(PG_BIN, process.platform === 'win32' ? `${name}.exe` : name) : name);

const DATABASE_URL = process.env.DATABASE_URL;
const BACKUP_KEY = process.env.BACKUP_ENCRYPTION_KEY;
if (!DATABASE_URL || !BACKUP_KEY || BACKUP_KEY.length < 16) {
  console.error('FATAL: DATABASE_URL and BACKUP_ENCRYPTION_KEY (min 16 chars) are required.');
  process.exit(1);
}

const BACKUP_DIR = path.resolve(process.cwd(), process.env.PG_BACKUP_DIR || './server/storage_staging/pg_backups');
fs.mkdirSync(BACKUP_DIR, { recursive: true });

const urlObj = new URL(DATABASE_URL);
const dbName = urlObj.pathname.replace(/^\//, '');
const host = urlObj.hostname;
const port = urlObj.port || '5432';
const user = decodeURIComponent(urlObj.username || 'postgres');
const env = { ...process.env, PGPASSWORD: decodeURIComponent(urlObj.password || '') };

const ts = Date.now();
const rawDump = path.join(BACKUP_DIR, `tmp_${ts}.dump`);
const encPath = path.join(BACKUP_DIR, `pg_${dbName}_${ts}.dump.enc.json`);
const verifyDb = `${dbName}_restore_verify_${ts}`;
const verifyDump = path.join(BACKUP_DIR, `tmp_verify_${ts}.dump`);

function deriveKey(secret) {
  return crypto.scryptSync(secret, 'vakya-astro-pg-salt-v1', 32);
}

try {
  // 1. Dump PostgreSQL database
  execFileSync(exe('pg_dump'), ['-h', host, '-p', port, '-U', user, '-Fc', '-f', rawDump, dbName], { env, stdio: 'pipe' });
  const dumpBuf = fs.readFileSync(rawDump);
  fs.unlinkSync(rawDump);

  // 2. Encrypt with AES-256-GCM + SHA-256 checksum
  const checksumSha256 = crypto.createHash('sha256').update(dumpBuf).digest('hex');
  const key = deriveKey(BACKUP_KEY);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(dumpBuf), cipher.final()]);
  const authTag = cipher.getAuthTag();

  fs.writeFileSync(
    encPath,
    JSON.stringify({
      version: '1.0',
      database: dbName,
      algorithm: 'aes-256-gcm',
      checksumSha256,
      ivHex: iv.toString('hex'),
      authTagHex: authTag.toString('hex'),
      ciphertextBase64: encrypted.toString('base64'),
      createdAt: new Date().toISOString(),
    }),
    'utf8'
  );

  // 3. Decrypt, verify checksum, and restore into isolated verification DB
  const envelope = JSON.parse(fs.readFileSync(encPath, 'utf8'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(envelope.authTagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertextBase64, 'base64')),
    decipher.final(),
  ]);
  const actualSha = crypto.createHash('sha256').update(decrypted).digest('hex');
  if (actualSha !== envelope.checksumSha256) {
    throw new Error('Encrypted PostgreSQL dump checksum mismatch!');
  }
  fs.writeFileSync(verifyDump, decrypted);

  execFileSync(exe('createdb'), ['-h', host, '-p', port, '-U', user, verifyDb], { env, stdio: 'pipe' });
  execFileSync(exe('pg_restore'), ['-h', host, '-p', port, '-U', user, '-d', verifyDb, '--no-owner', '--no-privileges', verifyDump], { env, stdio: 'pipe' });
  const countsOut = execFileSync(
    exe('psql'),
    ['-h', host, '-p', port, '-U', user, '-d', verifyDb, '-t', '-A', '-c', 'SELECT (SELECT count(*) FROM "User") || \',\' || (SELECT count(*) FROM "Customer") || \',\' || (SELECT count(*) FROM "HoroscopeChart");'],
    { env, encoding: 'utf8' }
  ).trim();

  console.log('ENCRYPTED_PG_BACKUP_RESTORE:', JSON.stringify({
    encryptedFile: path.basename(encPath),
    sizeBytes: fs.statSync(encPath).size,
    checksumVerified: true,
    restoredCounts_Users_Customers_Charts: countsOut,
  }));
} finally {
  if (fs.existsSync(rawDump)) fs.unlinkSync(rawDump);
  if (fs.existsSync(verifyDump)) fs.unlinkSync(verifyDump);
  try {
    execFileSync(exe('dropdb'), ['-h', host, '-p', port, '-U', user, '--if-exists', verifyDb], { env, stdio: 'pipe' });
  } catch {}
}
