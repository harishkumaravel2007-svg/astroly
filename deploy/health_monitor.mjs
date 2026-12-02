import fs from 'node:fs';
import path from 'node:path';

const HEALTH_URL = process.env.VAKYA_HEALTH_URL || 'http://127.0.0.1:4000/api/health/ready';
const STORAGE_DIR = path.resolve(process.cwd(), process.env.LOCAL_STORAGE_DIR || './server/storage');

async function main() {
  const report = {
    checkedAt: new Date().toISOString(),
    healthReady: null,
    disk: null,
    status: 'OK',
  };

  try {
    const resp = await fetch(HEALTH_URL, { signal: AbortSignal.timeout(5000) });
    const body = await resp.json();
    report.healthReady = { httpStatus: resp.status, ...body };
    if (!resp.ok) report.status = 'DEGRADED';
  } catch (err) {
    report.healthReady = { error: err?.message || String(err) };
    report.status = 'DOWN';
  }

  try {
    if (fs.existsSync(STORAGE_DIR) && typeof fs.statfsSync === 'function') {
      const st = fs.statfsSync(STORAGE_DIR);
      const freeBytes = Number(st.bavail) * Number(st.bsize);
      const totalBytes = Number(st.blocks) * Number(st.bsize);
      const freePct = totalBytes > 0 ? Number(((freeBytes / totalBytes) * 100).toFixed(2)) : 0;
      report.disk = {
        path: STORAGE_DIR,
        freeGB: Number((freeBytes / 1024 ** 3).toFixed(2)),
        totalGB: Number((totalBytes / 1024 ** 3).toFixed(2)),
        freePct,
      };
      if (freePct < 10 && report.status === 'OK') report.status = 'LOW_DISK';
    }
  } catch (err) {
    report.disk = { error: err?.message || String(err) };
  }

  console.log(JSON.stringify(report, null, 2));
  if (report.status !== 'OK') process.exit(1);
}

main();
