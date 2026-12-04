import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

const mockStore = new Map<string, Buffer>();
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    storage: {
      from: (bucket: string) => ({
        upload: async (objectPath: string, buf: Buffer) => {
          mockStore.set(`${bucket}/${objectPath}`, buf);
          return { data: { path: objectPath }, error: null };
        },
        download: async (objectPath: string) => {
          const buf = mockStore.get(`${bucket}/${objectPath}`);
          if (!buf) return { data: null, error: { message: 'Not found' } };
          return { data: new Blob([new Uint8Array(buf)]), error: null };
        },
        createSignedUrl: async (objectPath: string, ttl: number) => ({
          data: { signedUrl: `https://syvpvkxgcdgbqocglqwc.supabase.co/storage/v1/object/sign/${bucket}/${objectPath}?token=mock&ttl=${ttl}` },
          error: null,
        }),
        remove: async (paths: string[]) => {
          paths.forEach((p) => mockStore.delete(`${bucket}/${p}`));
          return { data: [], error: null };
        },
        list: async () => ({ data: [], error: null }),
      }),
    },
  }),
}));

import { app } from './app.js';
import { assertCustomerObjectScope, validateUploadInput } from './services/supabaseStorageService.js';

describe('Supabase Private Storage Integration & Security', () => {
  it('validates MIME types, extensions, file size limits, and unique paths per bucket', () => {
    const valid = validateUploadInput({
      bucket: 'astro-pdf-reports',
      customerId: 'cust_123',
      fileName: '../evil/jathagam.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test'),
    });
    expect(valid.objectPath).toMatch(/^customers\/cust_123\/\d+_[a-f0-9-]+_jathagam\.pdf$/);

    expect(() =>
      validateUploadInput({
        bucket: 'astro-pdf-reports',
        customerId: 'cust_123',
        fileName: 'malware.exe',
        mimeType: 'application/pdf',
        buffer: Buffer.from('bad'),
      })
    ).toThrow(/extension/i);

    expect(() =>
      validateUploadInput({
        bucket: 'profile-images',
        customerId: 'cust_123',
        fileName: 'avatar.png',
        mimeType: 'image/svg+xml',
        buffer: Buffer.from('bad'),
      })
    ).toThrow(/MIME type/i);
  });

  it('prevents cross-customer object access and path traversal', () => {
    expect(() =>
      assertCustomerObjectScope('astro-pdf-reports', 'customers/cust_A/123_report.pdf', 'cust_B')
    ).toThrow(/Cross-customer/i);

    expect(() =>
      assertCustomerObjectScope('astro-pdf-reports', 'customers/cust_A/../cust_B/report.pdf', 'cust_A')
    ).toThrow(/Invalid storage object path/i);
  });

  it('enforces JWT authentication, RBAC, and cross-customer rejection on storage endpoints', async () => {
    const unauth = await request(app).get('/api/storage/supabase/status');
    expect(unauth.status).toBe(401);

    const opLogin = await request(app).post('/api/auth/login').send({ email: 'operator@vakyaastro.com', password: 'Vakya@2026' });
    const ownerLogin = await request(app).post('/api/auth/login').send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' });

    const opStatus = await request(app)
      .get('/api/storage/supabase/status')
      .set('Authorization', `Bearer ${opLogin.body.token}`);
    expect(opStatus.status).toBe(403);

    const ownerStatus = await request(app)
      .get('/api/storage/supabase/status')
      .set('Authorization', `Bearer ${ownerLogin.body.token}`);
    expect(ownerStatus.status).toBe(200);
    expect(ownerStatus.body.buckets).toEqual([
      'astro-pdf-reports',
      'customer-documents',
      'profile-images',
      'encrypted-backups',
    ]);

    const opBackupUpload = await request(app)
      .post('/api/storage/supabase/upload')
      .set('Authorization', `Bearer ${opLogin.body.token}`)
      .send({
        bucket: 'encrypted-backups',
        fileName: 'backup.enc.json',
        mimeType: 'application/json',
        contentBase64: Buffer.from('{}').toString('base64'),
      });
    expect(opBackupUpload.status).toBe(403);

    const crossCustDownload = await request(app)
      .get('/api/storage/supabase/download')
      .query({ bucket: 'astro-pdf-reports', customerId: 'cust_B', objectPath: 'customers/cust_A/test.pdf' })
      .set('Authorization', `Bearer ${ownerLogin.body.token}`);
    expect(crossCustDownload.status).toBe(403);
  });

  it('handles full upload -> authorized download -> signed URL -> delete lifecycle with mocked Supabase SDK', async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SUPABASE_URL = 'https://syvpvkxgcdgbqocglqwc.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-placeholder';

    try {
      const ownerLogin = await request(app).post('/api/auth/login').send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' });
      const token = ownerLogin.body.token;
      const custRes = await request(app)
        .post('/api/customers')
        .set('Authorization', `Bearer ${token}`)
        .send({ fullName: 'Supabase Storage Test Client', phone: `+91 94${Date.now().toString().slice(-8)}` });
      expect(custRes.status).toBe(201);
      const customerId = custRes.body.customer.id;

      const pdfBytes = Buffer.from('%PDF-1.4\n%Temporary test PDF\n');
      const upRes = await request(app)
        .post('/api/storage/supabase/upload')
        .set('Authorization', `Bearer ${token}`)
        .send({
          bucket: 'astro-pdf-reports',
          customerId,
          fileName: 'temp_test.pdf',
          mimeType: 'application/pdf',
          contentBase64: pdfBytes.toString('base64'),
        });
      expect(upRes.status).toBe(201);
      const { objectPath } = upRes.body;

      const dlRes = await request(app)
        .get('/api/storage/supabase/download')
        .query({ bucket: 'astro-pdf-reports', customerId, objectPath })
        .set('Authorization', `Bearer ${token}`);
      expect(dlRes.status).toBe(200);
      expect(Buffer.from(dlRes.body).toString('utf8')).toContain('%PDF-1.4');

      const signRes = await request(app)
        .post('/api/storage/supabase/signed-url')
        .set('Authorization', `Bearer ${token}`)
        .send({ bucket: 'astro-pdf-reports', customerId, objectPath, expiresInSeconds: 60 });
      expect(signRes.status).toBe(200);
      expect(signRes.body.signedUrl).toContain('createSignedUrl' in signRes.body ? '' : '/object/sign/astro-pdf-reports/');

      const delRes = await request(app)
        .delete('/api/storage/supabase/object')
        .set('Authorization', `Bearer ${token}`)
        .send({ bucket: 'astro-pdf-reports', customerId, objectPath });
      expect(delRes.status).toBe(200);
      expect(delRes.body.deleted).toBe(true);

      await request(app).delete(`/api/customers/${customerId}`).set('Authorization', `Bearer ${token}`);
    } finally {
      process.env.SUPABASE_URL = prevUrl;
      process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    }
  });
});
