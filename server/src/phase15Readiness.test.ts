import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, resolveAllowedOrigins } from './app.js';

describe('Phase 15 — CORS_ORIGIN & Production Readiness', () => {
  it('supports CORS_ORIGIN, multiple origins, ALLOWED_ORIGINS/FRONTEND_URL fallback, and rejects wildcard or malformed origins', () => {
    expect(resolveAllowedOrigins({} as NodeJS.ProcessEnv)).toEqual([
      'http://localhost:5173',
      'http://localhost:4000',
    ]);

    expect(
      resolveAllowedOrigins({
        CORS_ORIGIN: 'https://staging.example.com, https://admin.example.com/path, *, not-a-url, ftp://bad.example.com',
      } as NodeJS.ProcessEnv)
    ).toEqual(['https://staging.example.com', 'https://admin.example.com']);

    expect(
      resolveAllowedOrigins({
        ALLOWED_ORIGINS: 'https://legacy-a.example.com',
      } as NodeJS.ProcessEnv)
    ).toEqual(['https://legacy-a.example.com']);

    expect(
      resolveAllowedOrigins({
        FRONTEND_URL: 'https://legacy-b.example.com',
      } as NodeJS.ProcessEnv)
    ).toEqual(['https://legacy-b.example.com']);
  });

  it('enforces dynamic CORS_ORIGIN on HTTP requests and blocks unauthorized origins', async () => {
    const prev = process.env.CORS_ORIGIN;
    process.env.CORS_ORIGIN = 'https://staging.example.com';
    try {
      const okRes = await request(app).get('/api/health').set('Origin', 'https://staging.example.com');
      expect(okRes.status).toBe(200);
      expect(okRes.headers['access-control-allow-origin']).toBe('https://staging.example.com');

      const blockedRes = await request(app).get('/api/health').set('Origin', 'https://evil.example.com');
      expect(blockedRes.status).toBe(500);
    } finally {
      if (prev === undefined) delete process.env.CORS_ORIGIN;
      else process.env.CORS_ORIGIN = prev;
    }
  });
});
