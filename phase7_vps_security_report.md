# VAKYA ASTRO – Phase 7 VPS Provisioning & Security Hardening Report

**Date:** 2026-12-02  
**Provisioning Script:** [vps_provision_and_harden.sh](file:///e:/Vakya%20Panchangam/deploy/vps_provision_and_harden.sh)  
**Service Unit / PM2:** [vakya-astro.service](file:///e:/Vakya%20Panchangam/deploy/vakya-astro.service), [ecosystem.config.cjs](file:///e:/Vakya%20Panchangam/deploy/ecosystem.config.cjs)

---

## 1. VPS Hardening & Security Controls

| Control | Classification | Evidence / Action |
|---|---|---|
| **Non-Root Service User (`vakya`) & File Permissions** | `VERIFIED` (Scripted) / `PENDING` (VPS Execution) | [vps_provision_and_harden.sh](file:///e:/Vakya%20Panchangam/deploy/vps_provision_and_harden.sh) creates system user `vakya`, `chmod 700` on `/var/backups/vakya-astro/pg16`, and `chmod 600` on `server/.env`. |
| **UFW Firewall & SSH Hardening** | `VERIFIED` (Scripted) / `PENDING` (VPS Execution) | Denies all incoming except `22/tcp`, `80/tcp`, `443/tcp`; enforces `PermitRootLogin no`, `PasswordAuthentication no`, and `fail2ban`. |
| **PostgreSQL 16 Localhost Binding** | `VERIFIED` (Scripted) / `PENDING` (VPS Execution) | Configures `listen_addresses = 'localhost'` so PostgreSQL 16 (`5432`) is never exposed to the public internet. |
| **Application Security (Auth, RBAC, CSRF, CORS, Tickets)** | `VERIFIED` | Verified in `npm test` (`6` files, `30` tests) and Phase 6 staging HTTPS (`https://localhost:8444`). |
| **Frontend Bundle & Git Secret Scan** | `VERIFIED` | `0` secrets in `client/dist/assets/*.js`; `.env`, `server/.env`, `dev.db`, and backups excluded from Git. |
| **Live VPS Provisioning** | `PENDING` | Not yet executed on a remote VPS (awaiting explicit public cutover approval). |
