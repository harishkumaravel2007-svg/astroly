# Phase 4 – Step C: Granular RBAC & Employee Management Report

**Date:** 2026-12-01  
**Scope:** Phase 4 Step C ONLY (PDF URL Token Hardening, 8-Role Granular RBAC, Permission Overrides, and Employee Management). Step D and Step E held pending approval.

---

## 1. Pre-Check: PDF Token Security Fix
- **Finding:** Passing long-lived session JWTs in `?token=` URLs risks leakage through browser history, access logs, and `Referer` headers.
- **Fix Applied:**
  - Removed `?token=` JWT support from `requireAuth` ([auth.ts](file:///e:/Vakya%20Panchangam/server/src/middleware/auth.ts)).
  - Added `PdfDownloadTicket` model and `POST /api/reports/pdf-ticket` ([app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts)) issuing a **60-second, single-use, file-scoped** random ticket (`sha256Hex` stored in DB).
  - `/storage/pdfs/:fileName` now accepts **only** `Authorization: Bearer` or a valid single-use `?ticket=`.
  - Updated frontend PDF callers ([api.ts](file:///e:/Vakya%20Panchangam/client/src/services/api.ts), `App.tsx`, `PanchangamPage.tsx`, `JathagamPage.tsx`, `MarriagePage.tsx`, `ManagementPages.tsx`) to use `openProtectedPdf()`.

---

## 2. Role-Permission Matrix (8 Roles + `ADMINISTRATOR` Compatibility)

| Permission Code | OWNER | SUPER_ADMIN | ADMIN / ADMINISTRATOR | SENIOR_ASTROLOGER | ASTROLOGER | OPERATOR | ACCOUNTANT | VIEWER |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `dashboard:access` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `customers:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `customers:write` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |
| `customers:delete` | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| `horoscopes:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ |
| `horoscopes:write` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |
| `horoscopes:delete` | ✓ | ✓ | ✓ | — | — | — | — | — |
| `astrology:calculate` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |
| `marriage:match` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |
| `predictions:generate` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |
| `reports:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `reports:export` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| `employees:manage` | ✓ | ✓ | ✓ | — | — | — | — | — |
| `roles:manage` | ✓ | ✓ | — | — | — | — | — | — |
| `finance:read` | ✓ | ✓ | ✓ | — | — | — | ✓ | — |
| `invoices:manage` | ✓ | ✓ | ✓ | — | — | — | ✓ | — |
| `settings:manage` | ✓ | ✓ | ✓ | — | — | — | — | — |
| `integrations:manage` | ✓ | — | — | — | — | — | — | — |
| `audit:read` | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| `backup:manage` | ✓ | ✓ | — | — | — | — | — | — |

---

## 3. Database / Schema Changes
- Added `UserPermissionOverride`, `UserInvitation`, and `PdfDownloadTicket` models to [schema.prisma](file:///e:/Vakya%20Panchangam/server/prisma/schema.prisma).
- Non-destructive `prisma db push` verified: `{ users: 3, customers: 3, charts: 17, pdfs: 16 }` preserved.

---

## 4. API Endpoints Added / Updated ([app.ts](file:///e:/Vakya%20Panchangam/server/src/app.ts))
- `POST /api/reports/pdf-ticket` — issues 60s single-use PDF download ticket.
- `GET /api/admin/users`, `POST /api/admin/users`, `PUT /api/admin/users/:id` — employee CRUD, suspend/reactivate (auto-revokes sessions), last-OWNER protection.
- `PUT /api/admin/users/:id/permissions` — individual permission overrides with anti-escalation check.
- `POST /api/admin/users/:id/revoke-sessions`, `GET /api/admin/users/:id/activity` — session revocation & activity history.
- `POST /api/admin/invitations`, `POST /api/auth/accept-invitation` — hashed, 48h, single-use employee invitations.
- Enforced `requirePermission(...)` across Customer, Jathagam, Marriage, Predictions, AI, PDF, Settings, Audit, and Backup routes.

---

## 5. Build & Automated Test Results
- **`npm run build`:** **PASSED** (`server` `tsc` + `client` `tsc -b && vite build`).
- **`npm test`:** **PASSED** (`5` test files, `26` tests passed: `rbacEmployee.test.ts` [4], `authSecurity.test.ts` [7], `prokeralaService.test.ts` [4], `engines.test.ts` [6], `app.test.ts` [5]).

---

## 6. Completed, Pending & Blocked Items
- **Completed:** PDF URL token hardening (`?ticket=`), 8-role RBAC + `ADMINISTRATOR` compatibility, 20 granular permissions + overrides, employee management + invitations + suspend/reactivate + last-OWNER protection, all 26 tests passing.
- **Pending (Waiting for Approval):** Step D (encrypted automated backup/restore, CSP/CSRF hardening, commercial licensing) & Step E (final Phase 4 reports).
- **Blocked:** Live email delivery for employee invitations (`RESEND_API_KEY` / `EMAIL_WEBHOOK_URL` not configured; returns `emailDelivery: 'BLOCKED'`).
- **Remaining Security Risks (for Step D):** Helmet CSP & explicit CSRF protection, encrypted automated backups, and multi-organisation tenant isolation.
