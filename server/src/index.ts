import 'dotenv/config';
import { app } from './app.js';
import { prisma } from './prisma/client.js';
import { seedDatabase } from './prisma/seed.js';
import { startBackupScheduler } from './services/backupService.js';
import { validateProductionSecrets } from './services/securityService.js';

const PORT = Number(process.env.PORT || 4000);

async function bootstrap() {
  validateProductionSecrets();
  const dbUrl = process.env.DATABASE_URL || 'not-set';
  const dbKind = dbUrl.startsWith('postgres') ? 'PostgreSQL' : dbUrl.startsWith('file:') ? 'SQLite' : 'Unknown';
  console.log(`[STARTUP] Environment loaded: NODE_ENV=${process.env.NODE_ENV || 'development'}, PORT=${PORT}, DB=${dbKind}`);

  await prisma.$connect();
  console.log('[STARTUP] Database connected via Prisma.');

  await seedDatabase();
  console.log('[STARTUP] Database seed check completed.');

  startBackupScheduler();

  const server = app.listen(PORT, () => {
    const addr = server.address();
    const bindInfo = typeof addr === 'string' ? addr : `${addr?.address || '0.0.0.0'}:${addr?.port || PORT}`;
    console.log(`[STARTUP] Server listening on ${bindInfo} (http://localhost:${PORT})`);
    console.log(`[STARTUP] Health check: http://localhost:${PORT}/api/health`);
    console.log(`[STARTUP] OpenAPI docs: http://localhost:${PORT}/api/docs`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    console.error(`[STARTUP ERROR] HTTP server failed on port ${PORT}:`, err.stack || err.message);
    process.exit(1);
  });

  const shutdown = async (signal: string) => {
    console.log(`[SHUTDOWN] Received ${signal}, closing server and database...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[STARTUP ERROR] Fatal exception during server bootstrap:', err?.stack || err);
  process.exit(1);
});
