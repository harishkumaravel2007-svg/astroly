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
  });
});
