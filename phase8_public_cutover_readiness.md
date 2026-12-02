# VAKYA ASTRO – Phase 8 Public Cutover Readiness

**Date:** 2026-12-02  
**Public Cutover Status:** **NOT READY / `BLOCKED` – Remote VPS Not Yet Accessible**

---

## 1. Summary
- **Public DNS & Cutover:** Strictly **NOT executed** (not approved, and remote VPS is not yet provisioned).
- **Application & Local Staging:** `VERIFIED` (`npm run build` exit `0`, `npm test` `6` files / `30` tests passed, local PG 16.6 + Caddy HTTPS staging verified).
- **Primary Blockers Preventing Phase 8 Completion:**
  1. **No Remote VPS Host / SSH Target:** No cloud CLI (`doctl`/`aws`/`gcloud`/`az`/`hcloud`) or SSH IP/hostname is configured on this workstation.
  2. **External Credentials (`BLOCKED`):** Rotated Prokerala credentials, active-quota Gemini/OpenAI keys, and Resend API key must be configured directly on the VPS `/opt/vakya-astro/server/.env`.

## 2. Next Action Required to Unblock
Provide the **target Ubuntu 24.04 VPS IP/hostname and SSH user** (with key-based SSH configured locally) so [vps_provision_and_harden.sh](file:///e:/Vakya%20Panchangam/deploy/vps_provision_and_harden.sh) can be uploaded and executed on the real VPS, followed by infrastructure-only verification prior to requesting separate DNS cutover approval.
