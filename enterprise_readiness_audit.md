# VAKYA ASTRO – Enterprise Readiness Audit (Phase 1)

**Audit Date:** 2026-12-01  
**Codebase Audited:** `client/` (React 19 + Vite + Tailwind v4), `server/` (Express + TypeScript + Prisma + Zod), `docker-compose.yml`  
**Classification Legend:** `EXISTS_AND_VERIFIED` | `EXISTS_BUT_INCOMPLETE` | `MISSING` | `SECURITY_RISK`

---

## 1. Architecture & Core Astrology Engines

| Feature / Module | Classification | Observed Evidence / File Path | Notes |
|---|---|---|---|
| **Frontend Application Shell & 17 Modules** | `EXISTS_AND_VERIFIED` | [App.tsx](file:///e:/Vakya%20Panchangam/client/src/App.tsx), [LayoutShell.tsx](file:///e:/Vakya%20Panchangam/client/src/components/LayoutShell.tsx) | All 17 sidebar modules, Thiruvalluvar hero & watermark, desktop/tablet/mobile responsiveness verified (`0` page errors). |
| **Native Vakya Panchangam Engine** | `EXISTS_AND_VERIFIED` | [vakyaEngine.ts](file:///e:/Vakya%20Panchangam/server/src/engines/vakyaEngine.ts) | Primary engine; Surya Siddhanta + 248-day Chandravakya + empirical `+7.4°` lunar Bija; independent of Drik & Prokerala. |
| **Native Drik Ganitha Engine** | `EXISTS_AND_VERIFIED` | [drikEngine.ts](file:///e:/Vakya%20Panchangam/server/src/engines/drikEngine.ts) | `astronomy-engine` ephemeris; verified within `0.00°–0.01°` of Prokerala across all 9 planets. |
| **Jathagam (D1–D60, D9, Bhava, Dasha/Bhukti/Antara, Ashtakavarga, Shadbala)** | `EXISTS_AND_VERIFIED` | [jathagamService.ts](file:///e:/Vakya%20Panchangam/server/src/engines/jathagamService.ts) | Unit & integration tested; interactive South Indian chart verified. |
| **10 Porutham Marriage Matching** | `EXISTS_AND_VERIFIED` | [marriageService.ts](file:///e:/Vakya%20Panchangam/server/src/engines/marriageService.ts) | Evaluates 10 Poruthams, Kuja Dosham, 7th house, Venus/Jupiter, Dasha compatibility; 9/10 matched Prokerala live reference. |
| **Muhurtham, Prasannam, Numerology, Vastu** | `EXISTS_AND_VERIFIED` | [specializedService.ts](file:///e:/Vakya%20Panchangam/server/src/engines/specializedService.ts) | Unit & API tested. |
| **Calculation Version & Settings Metadata** | `EXISTS_BUT_INCOMPLETE` | [schema.prisma](file:///e:/Vakya%20Panchangam/server/prisma/schema.prisma) | Records `calculationMethod` and `ayanamsa`, but lacks explicit `engineVersion` field on `HoroscopeChart` and `PanchangamRecord`. |

---

## 2. Authentication & Security Audit

| Feature / Control | Classification | Observed Evidence / File Path | Remediation Needed |
|---|---|---|---|
| **Unauthenticated PDF Download Endpoint** | `SECURITY_RISK` | [app.ts#L61-L66](file:///e:/Vakya%20Panchangam/server/src/app.ts#L61-L66) | `/storage/pdfs/:fileName` serves customer PDFs without `requireAuth` or tenant check. Must require auth / signed download token. |
| **Hardcoded JWT Secret Fallback** | `SECURITY_RISK` | [auth.ts#L22](file:///e:/Vakya%20Panchangam/server/src/middleware/auth.ts#L22) | Falls back to `'vakya-astro-dev-secret-change-in-production'` if `JWT_SECRET` is unset. Must fail fast in production. |
| **Missing Rate Limiting & Login Lockout** | `SECURITY_RISK` | [app.ts#L89-L119](file:///e:/Vakya%20Panchangam/server/src/app.ts#L89-L119) | `/api/auth/login` has no brute-force attempt limit, IP rate limiter, or account lockout. |
| **Disabled Helmet CSP** | `SECURITY_RISK` | [app.ts#L55](file:///e:/Vakya%20Panchangam/server/src/app.ts#L55) | `helmet({ contentSecurityPolicy: false })` weakens XSS defense-in-depth. |
| **Stateless JWT (No Session Revocation / Device Tracking)** | `SECURITY_RISK` | [auth.ts#L24-L30](file:///e:/Vakya%20Panchangam/server/src/middleware/auth.ts#L24-L30) | Cannot revoke compromised tokens, track devices, or "logout from all devices". |
| **Password Hashing (`bcryptjs`) & Input Validation (`Zod`)** | `EXISTS_AND_VERIFIED` | [seed.ts](file:///e:/Vakya%20Panchangam/server/src/prisma/seed.ts), [app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts) | Passwords hashed with bcrypt; all endpoints validated with Zod; Prisma parameterized queries prevent SQLi. |
| **Strong Password Policy, Forgot/Reset Password, Email OTP, 2FA (TOTP), CSRF** | `MISSING` | `server/src/app.ts` | Login schema currently only checks `min(4)`; no password reset, OTP, 2FA, or CSRF token. |

---

## 3. User, Role & Organisation Management

| Feature | Classification | Observed Evidence | Notes |
|---|---|---|---|
| **Basic RBAC (`OWNER`, `ADMINISTRATOR`, `OPERATOR`)** | `EXISTS_AND_VERIFIED` | [auth.ts](file:///e:/Vakya%20Panchangam/server/src/middleware/auth.ts), [seed.ts](file:///e:/Vakya%20Panchangam/server/src/prisma/seed.ts) | Verified `403` enforcement on admin/owner routes. |
| **Extended Enterprise Roles (`SUPER_ADMIN`, `SENIOR_ASTROLOGER`, `ASTROLOGER`, `ACCOUNTANT`, `VIEWER`)** | `MISSING` | [schema.prisma](file:///e:/Vakya%20Panchangam/server/prisma/schema.prisma) | Only 3 roles currently seeded. |
| **Multi-Organisation, Branch Management & Tenant Data Isolation** | `MISSING` | `GET /api/customers` | Single-tenant; all users share one customer pool. |
| **Employee Invitations, Suspension & Reactivation** | `MISSING` | [ManagementPages.tsx](file:///e:/Vakya%20Panchangam/client/src/pages/ManagementPages.tsx) | Owner can create users, but no invite flow or suspend/reactivate toggle in UI. |
| **Audit Logs** | `EXISTS_AND_VERIFIED` | `AuditLog` model, `/api/admin/audit-logs` | Logs login, customer CRUD, chart generation, PDF export, backup/restore. |

---

## 4. Database & Data Management

| Feature | Classification | Observed Evidence | Notes |
|---|---|---|---|
| **SQLite Local Persistence & Prisma Schema** | `EXISTS_AND_VERIFIED` | [schema.prisma](file:///e:/Vakya%20Panchangam/server/prisma/schema.prisma) | 14 models; restart persistence verified. |
| **PostgreSQL 16 Production Database & Migrations** | `EXISTS_BUT_INCOMPLETE` | [docker-compose.yml](file:///e:/Vakya%20Panchangam/docker-compose.yml) | Config provided, but `schema.prisma` targets `sqlite` and PostgreSQL 16 is not installed on host. |
| **Customer CRUD & Duplicate Phone Check** | `EXISTS_AND_VERIFIED` | [app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts) | `201`, `409`, `200` verified. |
| **Soft Delete & Restore, Pagination, Import/Export** | `MISSING` | `Customer` model | Currently hard-deletes customers (`prisma.customer.delete`); no pagination (`page`/`limit`). |
| **JSON Backup & Restore** | `EXISTS_BUT_INCOMPLETE` | `/api/admin/backup`, `/api/admin/restore` | Manual JSON snapshot works; lacks automated scheduling and AES-256-GCM encryption. |

---

## 5. Business Management, Documents, AI, Licensing & DevOps

| Area | Classification | Observed Evidence | Notes |
|---|---|---|---|
| **Prokerala v2 Live OAuth & Endpoints** | `EXISTS_AND_VERIFIED` | [prokeralaService.ts](file:///e:/Vakya%20Panchangam/server/src/services/prokeralaService.ts) | Live OAuth + `/panchang` + `/porutham` verified (`CONNECTED`, HTTP `200`). |
| **AI Chat (`ta`, `en`, `tanglish`) & OpenAI Fallback** | `EXISTS_BUT_INCOMPLETE` | [aiAssistantService.ts](file:///e:/Vakya%20Panchangam/server/src/services/aiAssistantService.ts) | Architecture verified; provided Gemini key returned `404` & OpenAI returned `429`, so local deterministic fallback is active. |
| **A4 PDF Generation (`ta`, `en`, `tanglish`, `bilingual`)** | `EXISTS_AND_VERIFIED` | [pdfService.ts](file:///e:/Vakya%20Panchangam/server/src/services/pdfService.ts) | Tamil fonts, SVG charts, watermark, page numbers verified. Custom per-org branding & version history are `MISSING`. |
| **Business CRM (Appointments, Invoices, Payments, Revenue, Reminders)** | `MISSING` | — | Not yet implemented. |
| **Commercial Licensing & Subscriptions (Trial, Keys, GST, Gateway, Offline Grace)** | `MISSING` | — | Not yet implemented. |
| **Owner Admin Controls (Maintenance Mode, DB Health, Error Log Viewer, Monitoring)** | `MISSING` | — | Basic user creation, backup, and API settings exist; maintenance mode & monitoring missing. |
| **CI/CD, HTTPS Config, Rollback & Disaster Recovery** | `MISSING` | — | No `.github/workflows` or staging/prod env separation yet. |
