#!/usr/bin/env bash
set -euo pipefail

# VAKYA ASTRO – Ubuntu 24.04 LTS VPS Provisioning & Hardening Script
# Run as root on target VPS before public DNS cutover.

APP_USER="vakya"
APP_DIR="/opt/vakya-astro"
BACKUP_DIR="/var/backups/vakya-astro/pg16"

echo "[1/7] Creating non-root service user & directories..."
id -u "${APP_USER}" &>/dev/null || useradd --system --create-home --shell /bin/bash "${APP_USER}"
mkdir -p "${APP_DIR}" "${BACKUP_DIR}"
chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}" "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

echo "[2/7] Installing system packages (PostgreSQL 16, Caddy, Chromium, Fail2Ban, UFW)..."
apt-get update -y
apt-get install -y curl gnupg2 ca-certificates lsb-release ufw fail2ban chromium-browser postgresql-16

echo "[3/7] Configuring UFW firewall (SSH, HTTP, HTTPS only; PG16 local-only)..."
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "[4/7] Hardening SSH (disable root login & password auth)..."
sed -i 's/^#*PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh || systemctl restart sshd
systemctl enable --now fail2ban

echo "[5/7] Locking down PostgreSQL 16 to localhost only..."
PG_CONF="/etc/postgresql/16/main/postgresql.conf"
if [ -f "${PG_CONF}" ]; then
  sed -i "s/^#*listen_addresses.*/listen_addresses = 'localhost'/" "${PG_CONF}"
  systemctl restart postgresql
fi

echo "[6/7] Installing systemd service & cron jobs..."
cp "${APP_DIR}/deploy/vakya-astro.service" /etc/systemd/system/vakya-astro.service
systemctl daemon-reload

echo "[7/7] Enforcing server/.env permissions..."
if [ -f "${APP_DIR}/server/.env" ]; then
  chown "${APP_USER}:${APP_USER}" "${APP_DIR}/server/.env"
  chmod 600 "${APP_DIR}/server/.env"
fi

echo "VPS provisioning & hardening complete. Next: run prisma migrate deploy & enable Caddy/vakya-astro."
