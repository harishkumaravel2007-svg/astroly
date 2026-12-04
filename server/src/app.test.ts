import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { app } from './app.js';
import { seedDatabase } from './prisma/seed.js';

let ownerToken = '';
let operatorToken = '';

beforeAll(async () => {
  await seedDatabase();
  const ownerLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' });
  ownerToken = ownerLogin.body.token;

  const opLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'operator@vakyaastro.com', password: 'Vakya@2026' });
  operatorToken = opLogin.body.token;
});

describe('VAKYA ASTRO API Integration Tests', () => {
  it('returns health check and OpenAPI docs', async () => {
    const h = await request(app).get('/api/health');
    expect(h.status).toBe(200);
    expect(h.body.status).toBe('ok');

    const docs = await request(app).get('/api/docs');
    expect(docs.status).toBe(200);
    expect(docs.body.openapi).toBe('3.0.3');
  });

  it('enforces authentication and RBAC roles', async () => {
    const unauth = await request(app).get('/api/customers');
    expect(unauth.status).toBe(401);

    const opBackup = await request(app)
      .post('/api/admin/backup')
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(opBackup.status).toBe(403);

    const ownerBackup = await request(app)
      .post('/api/admin/backup')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerBackup.status).toBe(200);
    expect(ownerBackup.body.data).toBeTruthy();
  });

  it('computes daily Panchangam and generates + persists Jathagam & AI Chat', async () => {
    const pan = await request(app).post('/api/panchangam/daily').send({
      date: '2026-12-01',
      locationName: 'Chennai, India',
      latitude: 13.0827,
      longitude: 80.2707,
      timezone: 'Asia/Kolkata',
      method: 'VAKYA',
    });
    expect(pan.status).toBe(200);
    expect(pan.body.calculationMethod).toBe('VAKYA');

    const jath = await request(app)
      .post('/api/jathagam/generate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Integration Test Native',
        gender: 'Female',
        birthDate: '1996-03-22',
        birthTime: '08:20:00',
        birthPlace: 'Chennai, India',
        latitude: 13.0827,
        longitude: 80.2707,
        timezone: 'Asia/Kolkata',
        calculationMethod: 'VAKYA',
      });
    expect(jath.status).toBe(200);
    expect(jath.body.savedChartId).toBeTruthy();

    const ai = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        message: 'Indha jathagathula marriage eppo nadakkum?',
        chartId: jath.body.savedChartId,
        module: 'jathagam',
      });
    expect(ai.status).toBe(200);
    expect(ai.body.languageDetected).toBe('tanglish');
    expect(ai.body.calculatedFacts.length).toBeGreaterThan(0);
  }, 180000);

  it('supports Customer CRUD, duplicate prevention, and complete Customer -> Jathagam -> Predictions -> PDF workflow', async () => {
    const uniquePhone = `+91 98${Date.now().toString().slice(-8)}`;
    const created = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        fullName: 'Phase3 Workflow Native',
        gender: 'Male',
        phone: uniquePhone,
        email: 'phase3@example.com',
        tags: ['VIP', 'Phase3'],
      });
    expect(created.status).toBe(201);
    const customerId = created.body.customer.id;

    // Duplicate phone rejected with 409
    const dup = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ fullName: 'Duplicate Native', phone: uniquePhone });
    expect(dup.status).toBe(409);

    // Search & Update
    const search = await request(app)
      .get('/api/customers?q=Phase3')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(search.status).toBe(200);
    expect(search.body.customers.some((c: any) => c.id === customerId)).toBe(true);

    const updated = await request(app)
      .put(`/api/customers/${customerId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ fullName: 'Phase3 Workflow Updated', phone: uniquePhone, tags: ['Updated'] });
    expect(updated.status).toBe(200);
    expect(updated.body.customer.fullName).toBe('Phase3 Workflow Updated');

    // Generate Jathagam -> Predictions -> PDF
    const jath = await request(app)
      .post('/api/jathagam/generate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        customerId,
        name: 'Phase3 Workflow Updated',
        birthDate: '1993-04-14',
        birthTime: '07:15:00',
        birthPlace: 'Chennai, India',
        latitude: 13.0827,
        longitude: 80.2707,
        timezone: 'Asia/Kolkata',
        calculationMethod: 'VAKYA',
      });
    expect(jath.status).toBe(200);
    expect(jath.body.chart.divisionalCharts.D1).toBeTruthy();
    expect(jath.body.chart.divisionalCharts.D9).toBeTruthy();
    expect(jath.body.chart.dashas).toHaveLength(9);

    const preds = await request(app)
      .post('/api/predictions/generate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ chart: jath.body.chart, chartId: jath.body.savedChartId });
    expect(preds.status).toBe(200);
    expect(preds.body.predictions).toHaveLength(12);

    const pdf = await request(app)
      .post('/api/reports/pdf')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        reportType: 'JATHAGAM',
        language: 'ta',
        title: 'Phase3 Jathagam TA',
        customerId,
        chartId: jath.body.savedChartId,
        payload: jath.body.chart,
      });
    expect(pdf.status).toBe(201);
    expect(pdf.body.report.fileName).toContain('_ta_');
    expect(pdf.body.report.fileSizeBytes).toBeGreaterThan(10000);

    // Cleanup customer
    const del = await request(app)
      .delete(`/api/customers/${customerId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(del.status).toBe(200);
    expect(del.body.deleted).toBe(true);
  }, 180000);

  it('persists language preference across ta, en, tanglish and rejects invalid JWTs', async () => {
    const badJwt = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badJwt.status).toBe(401);

    for (const lang of ['ta', 'tanglish', 'en']) {
      const setRes = await request(app)
        .put('/api/auth/language')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ languagePref: lang });
      expect(setRes.status).toBe(200);

      const me = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(me.body.user.languagePref).toBe(lang);
    }
  });
});
