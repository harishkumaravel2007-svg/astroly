# VAKYA ASTRO – Zero-Budget Deployment Architecture (₹0 / No Payment Card)

**Date:** 2026-12-02  
**Status:** Architecture Plan Only (No code modified, not deployed)

---

## 1. Cardless Free-Tier Stack

| Layer | Provider | Free Subdomain | Payment Card Required? | Role |
|---|---|---|---|---|
| **Frontend** | **Cloudflare Pages** | `https://<project>.pages.dev` | **No** | Hosts static Vite/React bundle (`client/dist`) with global CDN & automatic HTTPS. |
| **Backend API** | **Render Free Web Service** | `https://<service>.onrender.com` | **No** | Runs Express + TypeScript (`server/dist/index.js`) with Native Vakya, Drik, Prokerala v2, Auth, RBAC, and PDF generation. |
| **Database** | **Neon Free PostgreSQL 16** | Neon serverless endpoint (`*.neon.tech`) | **No** | Durable PostgreSQL 16 storage (does **not** expire after 30 days, unlike Render Free Postgres). |
| **Optional Off-Site File/Backup Storage** | **Supabase Storage** *(if needed beyond Neon/browser download)* | `*.supabase.co` | **No** | 1 GB free object storage without card (unlike Cloudflare R2, which **requires** a credit card). |

---

## 2. Preserved Core Architecture
- **Native Vakya Panchangam:** Remains primary calculation engine.
- **Drik Ganitha & Prokerala v2:** Remain separate reference/validation engines.
- **Database Schema & Migrations:** Uses reviewed PostgreSQL migrations ([migration.sql](file:///e:/Vakya%20Panchangam/server/prisma/postgres/migrations/20261202000000_init/migration.sql)) via `prisma migrate deploy`.
- **AI & Email Integrations:** Gemini (`HTTP 404`), OpenAI (`HTTP 429`), and Resend (unconfigured) remain accurately marked `BLOCKED` until valid cardless/free-tier credentials are supplied; `LOCAL_DETERMINISTIC` AI fallback remains active.
