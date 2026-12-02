# VAKYA ASTRO – Zero-Budget Data Persistence & PDF Storage Plan

**Date:** 2026-12-02

---

## 1. Ephemeral Filesystem Rules (Render Free)
- **Never use Render Free PostgreSQL** (expires after 30 days). All relational data lives in **Neon Free PostgreSQL** (`DATABASE_URL`).
- **Never rely on Render's local disk (`./storage/` or SQLite `dev.db`)** for persistent customer records, PDFs, or backups; Render's filesystem is wiped on every redeploy and 15-minute spin-down.

---

## 2. Durable PDF & Backup Strategy Within Free Limits

| Data Type | Storage Strategy | Persistence Guarantee |
|---|---|---|
| **Customers, BirthDetails, Charts (`chartDataJson`), MarriageReports, Users, AuditLogs** | Stored directly in **Neon Free PostgreSQL** (1 GB free limit; current full DB is < 5 MB). | **Permanent & Durable** across all Render restarts/sleeps. |
| **PDF Reports (`PDFReport`)** | Store report metadata + source `payloadJson` / `chartId` in Neon PostgreSQL. On `/storage/pdfs/:fileName?ticket=...`, serve from `/tmp` cache if present, or **regenerate the A4 PDF buffer on-demand** from Neon DB if Render spun down. | **Zero lost PDFs** even after Render ephemeral disk wipe, using **0 bytes** of paid object storage. |
| **Encrypted Backups (`.enc.json`)** | Owner downloads AES-256-GCM encrypted backup directly via API to local PC/Google Drive, or optionally uploads to cardless **Supabase Storage** (1 GB free), supplemented by **Neon Branching** snapshots. | **Durable off-site recovery** at ₹0 cost. |
