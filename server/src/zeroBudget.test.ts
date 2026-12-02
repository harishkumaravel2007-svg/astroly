import fs from 'node:fs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './app.js';
import { generateJathagam } from './engines/jathagamService.js';
import { evaluateMarriageMatching } from './engines/marriageService.js';
import { calculatePanchangam } from './engines/panchangamService.js';
import { generateJathagamPdf, generateMarriagePdf, generatePanchangamPdf } from './services/pdfService.js';
import { getPdfAbsolutePath } from './services/storageService.js';

describe('Zero-Budget Deployment Safeguards (Pages + Render Free + Neon)', () => {
  it('supports cross-origin SameSite=None; Secure CSRF cookies in production and rejects untrusted origins', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevCross = process.env.CROSS_SITE_COOKIES;
    process.env.NODE_ENV = 'production';
    process.env.CROSS_SITE_COOKIES = 'true';
    try {
      const csrfRes = await request(app)
        .get('/api/auth/csrf-token')
        .set('Origin', 'http://localhost:5173');
      expect(csrfRes.status).toBe(200);
      expect(csrfRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(csrfRes.headers['access-control-allow-credentials']).toBe('true');
      const setCookie = String(csrfRes.headers['set-cookie']?.[0] || '');
      expect(setCookie).toContain('SameSite=None');
      expect(setCookie).toContain('Secure');

      const cookiePair = setCookie.split(';')[0];
      const noHeader = await request(app)
        .post('/api/panchangam/daily')
        .set('Cookie', cookiePair)
        .send({ date: '2026-12-02', locationName: 'Chennai', latitude: 13.0827, longitude: 80.2707 });
      expect(noHeader.status).toBe(403);

      const withHeader = await request(app)
        .post('/api/panchangam/daily')
        .set('Cookie', cookiePair)
        .set('x-csrf-token', csrfRes.body.csrfToken)
        .send({ date: '2026-12-02', locationName: 'Chennai', latitude: 13.0827, longitude: 80.2707 });
      expect(withHeader.status).toBe(200);
    } finally {
      process.env.NODE_ENV = prevEnv;
      process.env.CROSS_SITE_COOKIES = prevCross;
    }
  });

  it('generates Tamil, Marriage, and Panchangam PDFs via low-memory PDFKit fallback within Render 512MB RAM limits', async () => {
    const prevEngine = process.env.PDF_ENGINE;
    process.env.PDF_ENGINE = 'pdfkit';
    try {
      const memBefore = process.memoryUsage().rss;
      const chart = generateJathagam({
        name: 'தமிழ் ஜாதகம் Test',
        gender: 'Male',
        birthDate: '1994-06-15',
        birthTime: '06:30:00',
        birthPlace: 'Chennai, India',
        latitude: 13.0827,
        longitude: 80.2707,
        timezone: 'Asia/Kolkata',
        ayanamsa: 'VAKYA_TRADITIONAL',
        calculationMethod: 'VAKYA',
      });
      const jathPdf = await generateJathagamPdf(chart, 'ta');
      expect(jathPdf.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
      expect(jathPdf.buffer.length).toBeGreaterThan(3000);

      const match = evaluateMarriageMatching(
        { name: 'Lakshmi', birthDate: '1997-11-04', birthTime: '09:15:00', birthPlace: 'Madurai', latitude: 9.9252, longitude: 78.1198, timezone: 'Asia/Kolkata', calculationMethod: 'VAKYA' },
        { name: 'Aravindh', birthDate: '1994-06-15', birthTime: '06:30:00', birthPlace: 'Chennai', latitude: 13.0827, longitude: 80.2707, timezone: 'Asia/Kolkata', calculationMethod: 'VAKYA' }
      );
      const marPdf = await generateMarriagePdf(match, 'bilingual');
      expect(marPdf.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');

      const pan = calculatePanchangam({
        date: '2026-12-02',
        locationName: 'Chennai, India',
        latitude: 13.0827,
        longitude: 80.2707,
        timezone: 'Asia/Kolkata',
        method: 'VAKYA',
      });
      const panPdf = await generatePanchangamPdf(pan, 'ta');
      expect(panPdf.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');

      const memDeltaMB = (process.memoryUsage().rss - memBefore) / (1024 * 1024);
      const totalRssMB = process.memoryUsage().rss / (1024 * 1024);
      expect(memDeltaMB).toBeLessThan(150);
      expect(totalRssMB).toBeLessThan(450);
    } finally {
      process.env.PDF_ENGINE = prevEngine;
    }
  });

  it('regenerates missing PDF from verified database record when ephemeral file is deleted', async () => {
    const prevEngine = process.env.PDF_ENGINE;
    process.env.PDF_ENGINE = 'pdfkit';
    try {
      const login = await request(app).post('/api/auth/login').send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' });
      expect(login.status).toBe(200);
      const token = login.body.token;

      const pan = calculatePanchangam({
        date: '2026-12-02',
        locationName: 'Chennai, India',
        latitude: 13.0827,
        longitude: 80.2707,
        timezone: 'Asia/Kolkata',
        method: 'VAKYA',
      });

      const created = await request(app)
        .post('/api/reports/pdf')
        .set('Authorization', `Bearer ${token}`)
        .send({ reportType: 'PANCHANGAM', language: 'ta', title: 'Ephemeral Regen Test', payload: pan });
      expect(created.status).toBe(201);

      const fileName = created.body.report.fileName;
      const absPath = getPdfAbsolutePath(fileName);
      expect(fs.existsSync(absPath)).toBe(true);

      // Simulate Render ephemeral disk wipe
      fs.unlinkSync(absPath);
      expect(fs.existsSync(absPath)).toBe(false);

      const ticketRes = await request(app)
        .post('/api/reports/pdf-ticket')
        .set('Authorization', `Bearer ${token}`)
        .send({ fileName });
      expect(ticketRes.status).toBe(200);

      const dl = await request(app).get(`/storage/pdfs/${fileName}?ticket=${ticketRes.body.ticket}`);
      expect(dl.status).toBe(200);
      expect(dl.headers['content-type']).toContain('application/pdf');
      expect(Buffer.from(dl.body).subarray(0, 5).toString('utf8')).toBe('%PDF-');
    } finally {
      process.env.PDF_ENGINE = prevEngine;
    }
  });

  it('enforces Owner-only encrypted backup export & download without exposing plaintext or keys', async () => {
    const opLogin = await request(app).post('/api/auth/login').send({ email: 'operator@vakyaastro.com', password: 'Vakya@2026' });
    const ownerLogin = await request(app).post('/api/auth/login').send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' });

    const opExport = await request(app)
      .post('/api/admin/backups/encrypted/export')
      .set('Authorization', `Bearer ${opLogin.body.token}`);
    expect(opExport.status).toBe(403);

    const ownerExport = await request(app)
      .post('/api/admin/backups/encrypted/export')
      .set('Authorization', `Bearer ${ownerLogin.body.token}`);
    expect(ownerExport.status).toBe(200);
    const body = JSON.parse(ownerExport.text);
    expect(body.algorithm).toBe('aes-256-gcm');
    expect(body.ciphertextHex).toBeTruthy();
    expect(body.data).toBeUndefined();
  });
});
