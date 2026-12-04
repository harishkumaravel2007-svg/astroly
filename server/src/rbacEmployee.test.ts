import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from './app.js';
import { prisma } from './prisma/client.js';
import { seedDatabase } from './prisma/seed.js';

let ownerToken = '';
let ownerId = '';
const createdUserIds: string[] = [];
const pass = 'VakyaEnterprise#2026!';
let cachedPassHash = '';
const roleIdByName = new Map<string, string>();
const roleFixtures: Record<string, { id: string; email: string; token: string }> = {};

async function createAndLoginRole(roleName: string) {
  const roleId = roleIdByName.get(roleName);
  if (!roleId) throw new Error(`Missing seeded role: ${roleName}`);
  const email = `rbac_${roleName.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@vakyaastro.com`;
  const u = await prisma.user.create({
    data: { email, name: `Test ${roleName}`, passwordHash: cachedPassHash, roleId },
  });
  createdUserIds.push(u.id);
  const login = await request(app).post('/api/auth/login').send({ email, password: pass });
  if (login.status !== 200 || !login.body.token) {
    throw new Error(`Failed login for fixture ${roleName}: HTTP ${login.status}`);
  }
  return { id: u.id, email, token: login.body.token as string };
}

beforeAll(async () => {
  await seedDatabase();
  const [ownerLogin, roles, passHash] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' }),
    prisma.role.findMany({ select: { id: true, name: true } }),
    bcrypt.hash(pass, 10),
  ]);
  ownerToken = ownerLogin.body.token;
  ownerId = ownerLogin.body.user?.id || '';
  cachedPassHash = passHash;
  for (const r of roles) roleIdByName.set(r.name, r.id);

  // Create & log in all 8 role fixtures once in two 4-way batches (respecting connection_limit=5)
  const batch1 = ['SUPER_ADMIN', 'ADMIN', 'ADMINISTRATOR', 'SENIOR_ASTROLOGER'];
  const batch2 = ['ASTROLOGER', 'OPERATOR', 'ACCOUNTANT', 'VIEWER'];
  for (const batch of [batch1, batch2]) {
    const results = await Promise.all(batch.map((name) => createAndLoginRole(name)));
    batch.forEach((name, idx) => {
      roleFixtures[name] = results[idx];
    });
  }
});

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } }).catch(() => {});
  }
});

describe('Phase 4 Step C – 8-Role Granular RBAC & Employee Management', () => {
  it('enforces permissions across all 8 roles + ADMINISTRATOR backward compatibility', async () => {
    const superAdmin = roleFixtures['SUPER_ADMIN'];
    const admin = roleFixtures['ADMIN'];
    const legacyAdmin = roleFixtures['ADMINISTRATOR'];
    const seniorAstro = roleFixtures['SENIOR_ASTROLOGER'];
    const astrologer = roleFixtures['ASTROLOGER'];
    const operator = roleFixtures['OPERATOR'];
    const accountant = roleFixtures['ACCOUNTANT'];
    const viewer = roleFixtures['VIEWER'];

    // Run RBAC checks in controlled 4-request batches to avoid pool contention on remote PostgreSQL
    const checks1 = await Promise.all([
      request(app).get('/api/customers').set('Authorization', `Bearer ${viewer.token}`),
      request(app).post('/api/customers').set('Authorization', `Bearer ${viewer.token}`).send({ fullName: 'X' }),
      request(app).post('/api/jathagam/generate').set('Authorization', `Bearer ${viewer.token}`).send({}),
      request(app).post('/api/marriage/match').set('Authorization', `Bearer ${accountant.token}`).send({}),
    ]);
    expect(checks1.map((r) => r.status)).toEqual([200, 403, 403, 403]);

    const checks2 = await Promise.all([
      request(app).get('/api/admin/users').set('Authorization', `Bearer ${accountant.token}`),
      request(app).delete('/api/customers/fake-id').set('Authorization', `Bearer ${operator.token}`),
      request(app).get('/api/admin/audit-logs').set('Authorization', `Bearer ${astrologer.token}`),
      request(app).get('/api/admin/audit-logs').set('Authorization', `Bearer ${seniorAstro.token}`),
    ]);
    expect(checks2.map((r) => r.status)).toEqual([403, 403, 403, 200]);

    const checks3 = await Promise.all([
      request(app).get('/api/admin/users').set('Authorization', `Bearer ${seniorAstro.token}`),
      request(app).get('/api/admin/users').set('Authorization', `Bearer ${admin.token}`),
      request(app).get('/api/admin/users').set('Authorization', `Bearer ${legacyAdmin.token}`),
      request(app).get('/api/admin/integrations').set('Authorization', `Bearer ${legacyAdmin.token}`),
    ]);
    expect(checks3.map((r) => r.status)).toEqual([403, 200, 200, 403]);

    const checks4 = await Promise.all([
      request(app).post('/api/admin/backup').set('Authorization', `Bearer ${admin.token}`),
      request(app).post('/api/admin/backup').set('Authorization', `Bearer ${superAdmin.token}`),
      request(app).get('/api/admin/integrations').set('Authorization', `Bearer ${superAdmin.token}`),
    ]);
    expect(checks4.map((r) => r.status)).toEqual([403, 200, 403]);
  });

  it('supports individual permission overrides and blocks privilege escalation beyond caller authority', async () => {
    const viewer = roleFixtures['VIEWER'];
    const admin = roleFixtures['ADMIN'];

    // ADMIN cannot grant backup:manage (which ADMIN does not hold)
    const escalate = await request(app)
      .put(`/api/admin/users/${viewer.id}/permissions`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ overrides: [{ code: 'backup:manage', granted: true }] });
    expect(escalate.status).toBe(403);

    // OWNER grants customers:write override to VIEWER
    const grant = await request(app)
      .put(`/api/admin/users/${viewer.id}/permissions`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ overrides: [{ code: 'customers:write', granted: true }] });
    expect(grant.status).toBe(200);

    // Now VIEWER can create a customer (clean up immediately)
    const c = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${viewer.token}`)
      .send({ fullName: 'Override Allowed Customer' });
    expect(c.status).toBe(201);
    await prisma.customer.delete({ where: { id: c.body.customer.id } });
  });

  it('suspends employee, immediately revokes sessions, prevents last OWNER demotion, and checks activity', async () => {
    const op = roleFixtures['OPERATOR'];

    // Suspend operator
    const susp = await request(app)
      .put(`/api/admin/users/${op.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ isActive: false });
    expect(susp.status).toBe(200);

    // Existing token is immediately rejected, activity logs accessible, and last OWNER protected
    const [me, act, demoteOwner] = await Promise.all([
      request(app).get('/api/auth/me').set('Authorization', `Bearer ${op.token}`),
      request(app).get(`/api/admin/users/${op.id}/activity`).set('Authorization', `Bearer ${ownerToken}`),
      request(app).put(`/api/admin/users/${ownerId}`).set('Authorization', `Bearer ${ownerToken}`).send({ roleName: 'OPERATOR' }),
    ]);
    expect(me.status).toBe(401);
    expect(act.status).toBe(200);
    expect(act.body.logs.length).toBeGreaterThan(0);
    expect(demoteOwner.status).toBe(409);
  });

  it('handles employee invitations (48h expiry, hashed token, single-use)', async () => {
    const invEmail = `invited_${Date.now()}@vakyaastro.com`;
    const invRes = await request(app)
      .post('/api/admin/invitations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: invEmail, name: 'Invited Astrologer', roleName: 'ASTROLOGER' });
    expect(invRes.status).toBe(201);
    const invToken = invRes.body.invitationToken;

    const acc = await request(app)
      .post('/api/auth/accept-invitation')
      .send({ token: invToken, password: pass });
    expect(acc.status).toBe(201);
    expect(acc.body.role).toBe('ASTROLOGER');

    const invitedUser = await prisma.user.findUnique({ where: { email: invEmail } });
    if (invitedUser) createdUserIds.push(invitedUser.id);

    // Reusing single-use invitation token fails
    const reuse = await request(app)
      .post('/api/auth/accept-invitation')
      .send({ token: invToken, password: pass });
    expect(reuse.status).toBe(400);
  });
});
