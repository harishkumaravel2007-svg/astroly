#!/usr/bin/env bash
set -euo pipefail

# VAKYA ASTRO – Automated PostgreSQL 16 Backup + Isolated Restore Verification
BACKUP_DIR="${BACKUP_DIR:-/var/backups/vakya-astro/pg16}"
PG_URL="${DATABASE_URL:?DATABASE_URL must be set}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
DUMP_FILE="${BACKUP_DIR}/vakya_astro_${TIMESTAMP}.dump"
VERIFY_DB="vakya_astro_restore_verify_${TIMESTAMP}"

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

echo "[1/4] Checking disk space on ${BACKUP_DIR}..."
df -h "${BACKUP_DIR}"

echo "[2/4] Creating compressed PostgreSQL backup..."
pg_dump "${PG_URL}" -Fc -f "${DUMP_FILE}"

echo "[3/4] Verifying restore into isolated database ${VERIFY_DB}..."
createdb "${VERIFY_DB}"
trap 'dropdb --if-exists "${VERIFY_DB}"' EXIT
pg_restore --no-owner --no-privileges -d "${VERIFY_DB}" "${DUMP_FILE}"
psql -d "${VERIFY_DB}" -c 'SELECT count(*) AS users FROM "User"; SELECT count(*) AS customers FROM "Customer";'

echo "[4/4] Pruning backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name 'vakya_astro_*.dump' -type f -mtime +"${RETENTION_DAYS}" -delete
echo "Backup & isolated restore verification completed: ${DUMP_FILE}"
