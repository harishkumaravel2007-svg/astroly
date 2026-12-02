# VAKYA ASTRO – Phase 7 Live Integrations & Credential Hygiene Report

**Date:** 2026-12-02

---

## 1. Calculation Engines & External Integrations

| Integration / Engine | Classification | Status & Action Required |
|---|---|---|
| **Native Vakya Panchangam** | `VERIFIED` | Preserved as primary calculation engine (`engines.test.ts` passed). |
| **Drik Ganitha Reference Engine** | `VERIFIED` | Preserved as separate reference engine (`engines.test.ts` passed). |
| **Prokerala v2 Reference Engine** | `VERIFIED` (Code & OAuth) / `PENDING` (Secret Rotation) | Live OAuth 2.0 verified (`HTTP 200`, `connected: true`). **Mandatory before public cutover:** rotate `PROKERALA_CLIENT_ID` / `PROKERALA_CLIENT_SECRET` in Prokerala Console and set new values directly in `/opt/vakya-astro/server/.env`. |
| **Gemini AI (`GEMINI_API_KEY`)** | `BLOCKED` | Live test returned `HTTP 404`; requires valid active-quota key on production VPS. `LOCAL_DETERMINISTIC` fallback remains active. |
| **OpenAI (`OPENAI_API_KEY`)** | `BLOCKED` | Live test returned `HTTP 429` (quota exhausted); requires active-quota key on production VPS. |
| **Transactional Email (`RESEND_API_KEY`)** | `BLOCKED` | Not configured; OTP & employee invite emails return `emailDelivery: "BLOCKED"`. Configure `RESEND_API_KEY` + verified `EMAIL_FROM` domain on production VPS. |
| **Secret Hygiene** | `VERIFIED` | Zero secrets in `client/dist`, Git-tracked files, logs, or Phase 7 reports. |
