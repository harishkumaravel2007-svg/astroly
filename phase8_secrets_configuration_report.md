# VAKYA ASTRO – Phase 8 Secrets Configuration Report

**Date:** 2026-12-02  
**Status:** `BLOCKED` (Remote VPS Access & External Credentials Required)

---

## 1. Credential & Environment Status

| Secret / Integration | Classification | Notes |
|---|---|---|
| **VPS `server/.env` (`JWT_SECRET`, `BACKUP_ENCRYPTION_KEY`)** | `BLOCKED` (Remote VPS) | Template [.env.example](file:///e:/Vakya%20Panchangam/.env.example) ready; `chmod 600` enforced in [vps_provision_and_harden.sh](file:///e:/Vakya%20Panchangam/deploy/vps_provision_and_harden.sh). |
| **Prokerala Credential Rotation** | `BLOCKED` | Must be rotated in Prokerala Developer Console and entered directly into `/opt/vakya-astro/server/.env` on the VPS. |
| **Gemini AI (`GEMINI_API_KEY`)** | `BLOCKED` | Last live check returned `HTTP 404`; active-quota key required on VPS. |
| **OpenAI (`OPENAI_API_KEY`)** | `BLOCKED` | Last live check returned `HTTP 429` (quota exhausted); active-quota key required on VPS. |
| **Resend Email (`RESEND_API_KEY`)** | `BLOCKED` | Not configured; OTP & invitation email delivery remains `BLOCKED`. |
| **Secret Exposure Check** | `VERIFIED` | Zero secrets exposed in `client/dist`, Git, logs, or reports. |
