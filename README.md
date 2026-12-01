# VAKYA ASTRO – Professional Edition
**"Ancient Wisdom. Intelligent Astrology."**

Production-ready Vedic Astrology & Tamil Vakya Panchangam software featuring separate **Vakya Panchangam** and **Drik Ganitha** calculation engines, full Jathagam (D1–D60, Vimshottari Dasha/Bhukti/Antara, Ashtakavarga, Shadbala, Yogas & Doshas), 10-Porutham Marriage Matching, 12-Category Predictions, Tamil/English/Tanglish AI Assistant, Voice Control, Server-side Tamil/English/Bilingual A4 PDF Generation, Customer Management, and RBAC (Owner / Administrator / Operator).

---

## Architecture

- **Frontend (`client/`)**: React 19 + TypeScript + Vite + Tailwind CSS v4
- **Backend (`server/`)**: Node.js + Express + TypeScript + Zod + Prisma ORM + OpenAPI (`/api/docs`)
- **Database**: SQLite (`file:./dev.db`) for zero-config local execution; PostgreSQL 16 (`docker-compose.yml` + `server/prisma/schema.prisma`) for production
- **Astrology Engines (`server/src/engines/`)**:
  - `vakyaEngine.ts` — Surya Siddhanta / Vakyakarana mean-motion, Manda/Sighra equations, 248-day Chandravakya anomaly, 54"/yr Vakya Ayanamsa
  - `drikEngine.ts` — Modern astronomical ephemeris (`astronomy-engine`) + Lahiri/Chitra Paksha Ayanamsa + exact sunrise/sunset/moonrise/moonset
  - `panchangamService.ts` — Daily, Monthly, Annual Panchangam + transparent Vakya vs Drik Discrepancy Report
  - `jathagamService.ts`, `marriageService.ts`, `predictionService.ts`, `specializedService.ts`
- **PDF Engine (`server/src/services/pdfService.ts`)**: Server-side A4 PDF rendering via `puppeteer-core` with Tamil Unicode support, Thiruvalluvar emblem & watermark, South Indian SVG charts, and page numbering.

---

## Quick Start (Local Development)

1. **Configure Environment**
   ```bash
   cp .env.example .env
   cp .env.example server/.env
   ```

2. **Install Dependencies & Initialize Database**
   ```bash
   npm install
   cd server && npx prisma generate && npx prisma db push && npm run db:seed
   ```

3. **Run Development Servers**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:4000`
   - OpenAPI Spec: `http://localhost:4000/api/docs`

4. **Demo Credentials** (Default Password: `Vakya@2026`)
   - **Owner**: `owner@vakyaastro.com`
   - **Administrator**: `admin@vakyaastro.com`
   - **Operator**: `operator@vakyaastro.com`

---

## Running Automated Tests

```bash
npm test
```

---

## Production Deployment (PostgreSQL + S3/MinIO)

1. Start PostgreSQL & MinIO S3:
   ```bash
   docker compose up -d
   ```
2. Update `server/prisma/schema.prisma` datasource provider to `"postgresql"` and set `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL="postgresql://vakya_user:vakya_strong_password@localhost:5432/vakya_astro?schema=public"
   ```
3. Push schema, build frontend & backend, and start:
   ```bash
   cd server && npx prisma db push && npm run db:seed
   cd .. && npm run build
   npm start
   ```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend HTTP port | `4000` |
| `DATABASE_URL` | Prisma connection string (SQLite or PostgreSQL) | `file:./dev.db` |
| `JWT_SECRET` | Secret key for signing JWT tokens (change in prod) | dev fallback |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `GEMINI_API_KEY` | Optional Gemini API key for AI chat enhancement | empty (built-in engine active) |
| `CHROME_PATH` | Path to Chrome/Edge for server-side PDF rendering | auto-detected |
| `LOCAL_STORAGE_DIR` | Directory for generated PDFs & backups | `./storage` |
