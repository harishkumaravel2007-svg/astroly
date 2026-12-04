import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

let dbUrl = (process.env.DATABASE_URL || '').trim();
if (!dbUrl) {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, 'utf8');
    const m = raw.match(/^DATABASE_URL=(.+)$/m);
    if (m) dbUrl = m[1].trim().replace(/^["']|["']$/g, '');
  }
}

const usePostgres =
  Boolean(process.env.PRISMA_SCHEMA?.includes('postgres')) ||
  dbUrl.startsWith('postgres://') ||
  dbUrl.startsWith('postgresql://') ||
  Boolean(process.env.RENDER);

const schema = process.env.PRISMA_SCHEMA || (usePostgres ? 'prisma/postgres/schema.prisma' : 'prisma/schema.prisma');
console.log(`[prisma-generate] Generating Prisma Client from ${schema}`);
execSync(`npx prisma generate --schema=${schema}`, { stdio: 'inherit' });
