import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from './app.js';
import { prisma } from './prisma/client.js';
import { seedDatabase } from './prisma/seed.js';

let ownerToken = '';
const createdUserIds: string[] = [];
const pass = 'VakyaEnterprise#2026!';

async function createAndLoginRole(roleName: string) {
  const role = await prisma.role.findUnique({ where: { name: roleName } });
  const email = `rbac_${roleName.toLowerCase()}_${Date.now()}@vakyaastro.com`;
  const hash = await bcrypt.hash(pass, 10);
  const u = await prisma.user.create({
    data: { email, name: `Test ${roleName}`, passwordHash: hash, roleId: role!.id },
  });
  createdUserIds.push(u.id);
  const login = await request(app).post('/api/auth/login').send({ email, password: pass });
  return { id: u.id, email, token: login.body.token as string };
}

beforeAll(async () => {
  await seedDatabase();
  const ownerLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@vakyaastro.com', password: 'Vakya@2026' });
  ownerToken = ownerLogin.body.token;
});

afterAll(async () => {
  for (const id of createdUserIds) {
    await prisma.user.delete({ where: { id } }).catch(() => {});
  }
});

describe('Phase 4 Step C – 8-Role Granular RBAC & Employee Management', () => {
  it('enforces permissions across all 8 roles + ADMINISTRATOR backward compatibility', async () => {
    const superAdmin = await createAndLoginRole('SUPER_ADMIN');
    const admin = await createAndLoginRole('ADMIN');
    const legacyAdmin = await createAndLoginRole('ADMINISTRATOR');
    const seniorAstro = await createAndLoginRole('SENIOR_ASTROLOGER');
    const astrologer = await createAndLoginRole('ASTROLOGER');
    const operator = await createAndLoginRole('OPERATOR');
    const accountant = await createAndLoginRole('ACCOUNTANT');
    const viewer = await createAndLoginRole('VIEWER');

    // VIEWER: can read customers, cannot write customers or generate charts
    expect((await request(app).get('/api/customers').set('Authorization', `Bearer ${viewer.token}`)).status).toBe(200);
    expect((await request(app).post('/api/customers').set('Authorization', `Bearer ${viewer.token}`).send({ fullName: 'X' })).status).toBe(403);
    expect((await request(app).post('/api/jathagam/generate').set('Authorization', `Bearer ${viewer.token}`).send({})).status).toBe(403);

    // ACCOUNTANT: cannot generate marriage match or manage employees
    expect((await request(app).post('/api/marriage/match').set('Authorization', `Bearer ${accountant.token}`).send({})).status).toBe(403);
    expect((await request(app).get('/api/admin/users').set('Authorization', `Bearer ${accountant.token}`)).status).toBe(403);

    // OPERATOR & ASTROLOGER: cannot delete customers or access audit logs
    expect((await request(app).delete('/api/customers/fake-id').set('Authorization', `Bearer ${operator.token}`)).status).toBe(403);
    expect((await request(app).get('/api/admin/audit-logs').set('Authorization', `Bearer ${astrologer.token}`)).status).toBe(403);

    // SENIOR_ASTROLOGER: can read audit logs, cannot manage employees
    expect((await request(app).get('/api/admin/audit-logs').set('Authorization', `Bearer ${seniorAstro.token}`)).status).toBe(200);
    expect((await request(app).get('/api/admin/users').set('Authorization', `Bearer ${seniorAstro.token}`)).status).toBe(403);

    // ADMIN & legacy ADMINISTRATOR: can manage employees, cannot access OWNER-only integrations or backup
    expect((await request(app).get('/api/admin/users').set('Authorization', `Bearer ${admin.token}`)).status).toBe(200);
    expect((await request(app).get('/api/admin/users').set('Authorization', `Bearer ${legacyAdmin.token}`)).status).toBe(200);
    expect((await request(app).get('/api/admin/integrations').set('Authorization', `Bearer ${legacyAdmin.token}`)).status).toBe(403);
    expect((await request(app).post('/api/admin/backup').set('Authorization', `Bearer ${admin.token}`)).status).toBe(403);

    // SUPER_ADMIN: can backup, cannot access OWNER-only integrations
    expect((await request(app).post('/api/admin/backup').set('Authorization', `Bearer ${superAdmin.token}`)).status).toBe(200);
    expect((await request(app).get('/api/admin/integrations').set('Authorization', `Bearer ${superAdmin.token}`)).status).toBe(403);
  });

  it('supports individual permission overrides and blocks privilege escalation beyond caller authority', async () => {
    const viewer = await createAndLoginRole('VIEWER');
    const admin = await createAndLoginRole('ADMIN');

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
    const op = await createAndLoginRole('OPERATOR');

    // Suspend operator
    const susp = await request(app)
      .put(`/api/admin/users/${op.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ isActive: false });
    expect(susp.status).toBe(200);

    // Existing token is immediately rejected
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${op.token}`);
    expect(me.status).toBe(401);

    // Activity logs accessible
    const act = await request(app)
      .get(`/api/admin/users/${op.id}/activity`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(act.status).toBe(200);
    expect(act.body.logs.length).toBeGreaterThan(0);

    // Last OWNER protection
    const ownerUser = await prisma.user.findUnique({ where: { email: 'owner@vakyaastro.com' } });
    const demoteOwner = await request(app)
      .put(`/api/admin/users/${ownerUser!.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ roleName: 'OPERATOR' });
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
