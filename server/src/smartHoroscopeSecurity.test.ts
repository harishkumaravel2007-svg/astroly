import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { app } from './app.js';
import { seedDatabase } from './prisma/seed.js';
import { generateJathagam } from './engines/jathagamService.js';
import { parseBirthDetailsFromText } from './services/horoscopeInputService.js';
import { generateJathagamPdfKit } from './services/pdfKitFallback.js';

describe('Smart Horoscope Input, Voice/OCR & Secure Sharing', () => {
  let ownerToken = '';
  let chartId = '';

  beforeAll(async () => {
    await seedDatabase();
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' });
    ownerToken = login.body.token;

    const gen = await request(app)
      .post('/api/jathagam/generate')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'அருண் குமார்',
        gender: 'Male',
        birthDate: '1995-05-15',
        birthTime: '06:30:00',
        birthPlace: 'Madurai, India',
        latitude: 9.9252,
        longitude: 78.1198,
        timezone: 'Asia/Kolkata',
        ayanamsa: 'VAKYA_TRADITIONAL',
        calculationMethod: 'VAKYA',
        saveToDatabase: true,
      });
    chartId = gen.body.savedChartId;
  });

  it('creates a read-only share link without exposing credentials or private user fields, and supports revocation', async () => {
    const shareRes = await request(app)
      .post('/api/jathagam/share')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ chartId, expiresInHours: 24 });
    expect(shareRes.status).toBe(201);
    expect(shareRes.body.sharePath).toMatch(/^\/share\//);
    expect(shareRes.body.jti).toBeTruthy();

    const token = shareRes.body.sharePath.replace('/share/', '');

    // Public unauthenticated access succeeds with sanitized chart only
    const pubRes = await request(app).get(`/api/public/share/${encodeURIComponent(token)}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.chart.readOnly).toBe(true);
    expect(pubRes.body.chart.input.name).toBe('அருண் குமார்');
    const serialized = JSON.stringify(pubRes.body);
    expect(serialized).not.toContain('owner@vakyaastro.com');
    expect(serialized).not.toContain('Vakya@2026');
    expect(serialized).not.toContain('passwordHash');
    expect(serialized).not.toContain('createdById');

    // Tampered token rejected
    const badRes = await request(app).get(`/api/public/share/${encodeURIComponent(token + 'x')}`);
    expect(badRes.status).toBe(401);

    // Revoke link -> public access immediately returns 401
    const revRes = await request(app)
      .post('/api/jathagam/share/revoke')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ jti: shareRes.body.jti });
    expect(revRes.status).toBe(200);

    const afterRevRes = await request(app).get(`/api/public/share/${encodeURIComponent(token)}`);
    expect(afterRevRes.status).toBe(401);
  });

  it('parses Tamil voice birth details accurately and flags uncertain fields instead of guessing', async () => {
    const full = parseBirthDetailsFromText('பெயர்: கார்த்திக், பிறந்த தேதி 15-05-1995, மாலை 5:45, பிறந்த ஊர் மதுரை, ஆண்');
    expect(full.parsed.name).toContain('கார்த்திக்');
    expect(full.parsed.birthDate).toBe('1995-05-15');
    expect(full.parsed.birthTime).toBe('17:45');
    expect(full.parsed.birthPlace).toBe('Madurai, India');
    expect(full.parsed.gender).toBe('Male');
    expect(full.uncertainFields).toEqual([]);

    const partial = parseBirthDetailsFromText('பெயர்: பிரியா');
    expect(partial.uncertainFields).toContain('birthDate');
    expect(partial.uncertainFields).toContain('birthTime');
    expect(partial.uncertainFields).toContain('birthPlace');

    const apiRes = await request(app)
      .post('/api/jathagam/voice-transcribe')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ transcriptText: 'பெயர்: சரண்யா, பிறந்த தேதி 20-08-1998, காலை 8:15, பிறந்த ஊர் கோயம்புத்தூர்' });
    expect(apiRes.status).toBe(200);
    expect(apiRes.body.needsReview).toBe(true);
    expect(apiRes.body.parsed.birthDate).toBe('1998-08-20');
    expect(apiRes.body.parsed.birthTime).toBe('08:15');
    expect(apiRes.body.parsed.birthPlace).toBe('Coimbatore, India');
  });

  it('enforces authentication and file-type validation on private horoscope attachments', async () => {
    const unauth = await request(app)
      .post('/api/jathagam/attachments/upload')
      .send({ fileName: 'note.jpg', mimeType: 'image/jpeg', contentBase64: Buffer.from('test-img').toString('base64') });
    expect(unauth.status).toBe(401);

    const badMime = await request(app)
      .post('/api/jathagam/attachments/upload')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ fileName: 'script.exe', mimeType: 'application/x-msdownload', contentBase64: Buffer.from('bad').toString('base64') });
    expect(badMime.status).toBe(400);

    const validUpload = await request(app)
      .post('/api/jathagam/attachments/upload')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        fileName: 'birth-note.png',
        mimeType: 'image/png',
        contentBase64: Buffer.from('fake-png-content-12345').toString('base64'),
      });
    expect(validUpload.status).toBe(201);
    expect(validUpload.body.objectPath).toBeTruthy();

    const dl = await request(app)
      .get(`/api/jathagam/attachments/download?objectPath=${encodeURIComponent(validUpload.body.objectPath)}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(dl.status).toBe(200);
  });

  it('generates a detailed pure Tamil traditional Vakya Jathagam PDF with more than 40 pages', async () => {
    const chart = generateJathagam({
      name: 'R. சக்திதரன்',
      gender: 'Male',
      birthDate: '2022-09-11',
      birthTime: '11:42:00',
      birthPlace: 'Chennai, India',
      latitude: 13.0827,
      longitude: 80.2707,
      timezone: 'Asia/Kolkata',
      ayanamsa: 'VAKYA_TRADITIONAL',
      calculationMethod: 'VAKYA',
    });
    const pdfBuf = await generateJathagamPdfKit(chart, 'ta');
    expect(pdfBuf.subarray(0, 4).toString('utf8')).toBe('%PDF');
    const pageMatches = pdfBuf.toString('latin1').match(/\/Type\s*\/Page\b/g) || [];
    expect(pageMatches.length).toBeGreaterThanOrEqual(40);
  });

  it('supports login with harish/2007, Sitting 2257 verification, searchable village/city location, and unknown birth time', async () => {
    const harishLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'harish', password: '2007' });
    expect(harishLogin.status).toBe(200);
    expect(harishLogin.body.token).toBeTruthy();
    expect(harishLogin.body.user.passwordHash).toBeUndefined();

    // Sitting password wrong -> 401
    const badSitting = await request(app)
      .post('/api/sitting/verify')
      .set('Authorization', `Bearer ${harishLogin.body.token}`)
      .send({ password: '9999' });
    expect(badSitting.status).toBe(401);

    // Sitting password 2257 -> 200
    const goodSitting = await request(app)
      .post('/api/sitting/verify')
      .set('Authorization', `Bearer ${harishLogin.body.token}`)
      .send({ password: '2257' });
    expect(goodSitting.status).toBe(200);
    expect(goodSitting.body.unlocked).toBe(true);

    // Settings API never leaks sitting_password_hash
    const settingsRes = await request(app)
      .get('/api/settings')
      .set('Authorization', `Bearer ${harishLogin.body.token}`);
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.settings.sitting_password_hash).toBeUndefined();

    // Searchable location endpoint resolves Tamil Nadu village/town
    const locRes = await request(app).get('/api/locations/search?q=தேனி');
    expect(locRes.status).toBe(200);
    expect(locRes.body.found).toBe(true);

    // Unknown birth time & manual village without lat/lng works
    const noTimeChart = await request(app)
      .post('/api/jathagam/generate')
      .set('Authorization', `Bearer ${harishLogin.body.token}`)
      .send({
        name: 'லத்திகா சரண்',
        gender: 'Female',
        birthDate: '2018-05-27',
        birthTimeUnknown: true,
        birthPlace: 'ஆரைச்சாமிபுரம், கரூர்',
        calculationMethod: 'VAKYA',
        saveToDatabase: false,
      });
    expect(noTimeChart.status).toBe(200);
    expect(noTimeChart.body.chart.birthTimeUnknown).toBe(true);
    expect(noTimeChart.body.chart.limitationsNote).toBeTruthy();
  });
});
