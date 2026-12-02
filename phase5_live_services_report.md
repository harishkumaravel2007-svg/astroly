# VAKYA ASTRO – Phase 5 Live Services Report

**Date:** 2026-12-02  
**Test Endpoint Base:** `https://localhost:8443` (Caddy HTTPS → Express `NODE_ENV=production`)

---

## 1. Live Service Connectivity Summary

| Service | Classification | Observed Live Result |
|---|---|---|
| **Native Vakya Panchangam & Drik Ganitha** | `COMPLETED_AND_VERIFIED` | Preserved as primary engine; `engines.test.ts` (`6` tests) and `app.test.ts` (`5` tests) passed `100%`. |
| **Prokerala v2 Live OAuth & API** | `COMPLETED_AND_VERIFIED` | `POST /api/admin/integrations/prokerala/test` returned HTTP `200`: `{"connected":true,"provider":"PROKERALA_V2","creditUsage":null,"testedAt":"2026-12-02T04:10:16.921Z"}`. |
| **Gemini AI (`GEMINI_API_KEY`)** | `BLOCKED` | `POST /api/admin/integrations/gemini/test` returned HTTP `200` with `{"connected":false,"status":"ERROR","error":"Gemini API error (HTTP 404)"}`. Requires valid active model/API key. |
| **OpenAI (`OPENAI_API_KEY`)** | `BLOCKED` | `POST /api/admin/integrations/openai/test` returned HTTP `200` with `{"connected":false,"status":"ERROR","error":"OpenAI API error (HTTP 429)"}` (quota exhausted). |
| **AI Chat Deterministic Fallback** | `COMPLETED_AND_VERIFIED` | `POST /api/ai/chat` returned HTTP `200` with `providerUsed: "LOCAL_DETERMINISTIC"` and transparent `fallbackReason`. |
| **Email OTP & Invitation Delivery** | `BLOCKED` | `POST /api/auth/forgot-password` returned HTTP `200` with `"emailDelivery":"BLOCKED","emailNote":"Email provider not configured (RESEND_API_KEY / EMAIL_WEBHOOK_URL absent)"`. |

---

## 2. Credential Hygiene
- No API keys, OAuth client secrets, or tokens are exposed in `client/` code, API responses, or logs.
