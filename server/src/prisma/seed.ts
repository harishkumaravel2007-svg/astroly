import bcrypt from 'bcryptjs';
import { prisma } from './client.js';
import { generateJathagam } from '../engines/jathagamService.js';

export async function seedDatabase() {
  const permissionDefs = [
    { code: 'dashboard:access', description: 'Access main astrologer dashboard' },
    { code: 'customers:read', description: 'View customer records' },
    { code: 'customers:write', description: 'Create and edit customer records' },
    { code: 'customers:delete', description: 'Delete customer records' },
    { code: 'horoscopes:read', description: 'View saved horoscopes' },
    { code: 'horoscopes:write', description: 'Generate and save horoscopes' },
    { code: 'horoscopes:delete', description: 'Delete saved horoscopes' },
    { code: 'astrology:calculate', description: 'Run Panchangam, Muhurtham, Prasannam, Numerology, Vastu' },
    { code: 'marriage:match', description: 'Run 10 Porutham marriage matching' },
    { code: 'predictions:generate', description: 'Generate 12-category predictions & AI chat' },
    { code: 'reports:read', description: 'View PDF report library' },
    { code: 'reports:export', description: 'Generate and download PDF reports' },
    { code: 'employees:manage', description: 'Create, edit, invite, suspend employees & revoke sessions' },
    { code: 'roles:manage', description: 'Assign roles and individual permission overrides' },
    { code: 'finance:read', description: 'View financial and revenue reports' },
    { code: 'invoices:manage', description: 'Create and manage invoices and payments' },
    { code: 'settings:manage', description: 'Manage studio and system settings' },
    { code: 'integrations:manage', description: 'Manage Prokerala, Gemini & OpenAI integrations' },
    { code: 'audit:read', description: 'View system audit logs' },
    { code: 'backup:manage', description: 'Run database backup and restore' },
  ];

  // Fast-path: avoid ~130 redundant remote upserts when RBAC roles, permissions & baseline users already exist
  const [existingRoles, existingPerms, existingUsers] = await Promise.all([
    prisma.role.count(),
    prisma.permission.count(),
    prisma.user.count(),
  ]);
  if (existingRoles >= 9 && existingPerms >= permissionDefs.length && existingUsers >= 3) {
    const [oldOwner, harishUser, sittingSetting, superAdminRole] = await Promise.all([
      prisma.user.findFirst({ where: { name: 'Sri Sundaramurthy (Owner)' } }),
      prisma.user.findUnique({ where: { email: 'harish@vakyaastro.com' } }),
      prisma.setting.findUnique({ where: { key: 'sitting_password_hash' } }),
      prisma.role.findUnique({ where: { name: 'SUPER_ADMIN' } }),
    ]);
    if (oldOwner) {
      await prisma.user.update({ where: { id: oldOwner.id }, data: { name: 'குமாரவேல் ஆறுமுகம்' } });
    }
    if (!harishUser && superAdminRole) {
      const harishHash = await bcrypt.hash('2007', 10);
      await prisma.user.create({
        data: {
          email: 'harish@vakyaastro.com',
          name: 'harish',
          passwordHash: harishHash,
          roleId: superAdminRole.id,
          languagePref: 'ta',
        },
      });
    }
    if (!sittingSetting) {
      const sHash = await bcrypt.hash('2257', 10);
      await prisma.setting.create({
        data: { key: 'sitting_password_hash', valueJson: JSON.stringify({ hash: sHash }) },
      });
    }
    return;
  }

  const perms: Record<string, string> = {};
  for (const p of permissionDefs) {
    const rec = await prisma.permission.upsert({
      where: { code: p.code },
      update: { description: p.description },
      create: p,
    });
    perms[p.code] = rec.id;
  }

  const allCodes = Object.keys(perms);
  const adminCodes = [
    'dashboard:access', 'customers:read', 'customers:write', 'customers:delete',
    'horoscopes:read', 'horoscopes:write', 'horoscopes:delete',
    'astrology:calculate', 'marriage:match', 'predictions:generate',
    'reports:read', 'reports:export', 'employees:manage',
    'finance:read', 'invoices:manage', 'settings:manage', 'audit:read',
  ];

  const roleDefs: Array<{ name: string; description: string; codes: string[] }> = [
    {
      name: 'OWNER',
      description: 'Full system ownership: users, permissions, integrations, backup, billing, all modules',
      codes: allCodes,
    },
    {
      name: 'SUPER_ADMIN',
      description: 'Enterprise super administrator (cannot demote or remove OWNER)',
      codes: allCodes.filter((c) => c !== 'integrations:manage'),
    },
    {
      name: 'ADMIN',
      description: 'Branch/Studio administrator: manage customers, charts, reports, employees & audit logs',
      codes: adminCodes,
    },
    {
      name: 'ADMINISTRATOR',
      description: 'Legacy alias for ADMIN (backward-compatible, identical privileges)',
      codes: adminCodes,
    },
    {
      name: 'SENIOR_ASTROLOGER',
      description: 'Lead astrologer: full astrology, predictions, marriage, customer CRUD, PDF export & audit read',
      codes: [
        'dashboard:access', 'customers:read', 'customers:write', 'customers:delete',
        'horoscopes:read', 'horoscopes:write', 'astrology:calculate',
        'marriage:match', 'predictions:generate', 'reports:read', 'reports:export', 'audit:read',
      ],
    },
    {
      name: 'ASTROLOGER',
      description: 'Practicing astrologer: astrology calculations, marriage matching, predictions, customer write & PDFs',
      codes: [
        'dashboard:access', 'customers:read', 'customers:write',
        'horoscopes:read', 'horoscopes:write', 'astrology:calculate',
        'marriage:match', 'predictions:generate', 'reports:read', 'reports:export',
      ],
    },
    {
      name: 'OPERATOR',
      description: 'Everyday astrology operator: enter details, calculate charts, generate PDFs',
      codes: [
        'dashboard:access', 'customers:read', 'customers:write',
        'horoscopes:read', 'horoscopes:write', 'astrology:calculate',
        'marriage:match', 'predictions:generate', 'reports:read', 'reports:export',
      ],
    },
    {
      name: 'ACCOUNTANT',
      description: 'Finance & billing: view customers, reports, financial summaries, invoices & payments',
      codes: [
        'dashboard:access', 'customers:read', 'reports:read', 'reports:export',
        'finance:read', 'invoices:manage',
      ],
    },
    {
      name: 'VIEWER',
      description: 'Read-only access: dashboard, Panchangam, view customers & reports',
      codes: ['dashboard:access', 'customers:read', 'horoscopes:read', 'reports:read'],
    },
  ];

  const roles: Record<string, string> = {};
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: { name: r.name, description: r.description },
    });
    roles[r.name] = role.id;

    for (const code of r.codes) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: perms[code] } },
        update: {},
        create: { roleId: role.id, permissionId: perms[code] },
      });
    }
  }

  const existingUsersCount = await prisma.user.count();
  let owner = await prisma.user.findFirst({ where: { role: { name: 'OWNER' } } });
  if (owner && owner.name === 'Sri Sundaramurthy (Owner)') {
    owner = await prisma.user.update({
      where: { id: owner.id },
      data: { name: 'குமாரவேல் ஆறுமுகம்' },
    });
  }

  if (existingUsersCount === 0) {
    const defaultPassHash = await bcrypt.hash('Vakya@2026', 10);

    owner = await prisma.user.upsert({
      where: { email: 'owner@vakyaastro.com' },
      update: {},
      create: {
        email: 'owner@vakyaastro.com',
        name: 'குமாரவேல் ஆறுமுகம்',
        passwordHash: defaultPassHash,
        roleId: roles['OWNER'],
        languagePref: 'bilingual',
      },
    });

    await prisma.user.upsert({
      where: { email: 'admin@vakyaastro.com' },
      update: {},
      create: {
        email: 'admin@vakyaastro.com',
        name: 'Meenakshi Sundaram (Admin)',
        passwordHash: defaultPassHash,
        roleId: roles['ADMINISTRATOR'],
        languagePref: 'en',
      },
    });

    await prisma.user.upsert({
      where: { email: 'operator@vakyaastro.com' },
      update: {},
      create: {
        email: 'operator@vakyaastro.com',
        name: 'Karthikeyan (Operator)',
        passwordHash: defaultPassHash,
        roleId: roles['OPERATOR'],
        languagePref: 'ta',
      },
    });
  }

  // Ensure primary user account 'harish' exists (non-destructive upsert)
  const harishPassHash = await bcrypt.hash('2007', 10);
  await prisma.user.upsert({
    where: { email: 'harish@vakyaastro.com' },
    update: {},
    create: {
      email: 'harish@vakyaastro.com',
      name: 'harish',
      passwordHash: harishPassHash,
      roleId: roles['SUPER_ADMIN'],
      languagePref: 'ta',
    },
  });

  // Ensure initial Sitting password hash ('2257') exists (non-destructive upsert)
  const sittingHash = await bcrypt.hash('2257', 10);
  await prisma.setting.upsert({
    where: { key: 'sitting_password_hash' },
    update: {},
    create: {
      key: 'sitting_password_hash',
      valueJson: JSON.stringify({ hash: sittingHash }),
    },
  });

  // Default Settings
  await prisma.setting.upsert({
    where: { key: 'studio_config' },
    update: {},
    create: {
      key: 'studio_config',
      valueJson: JSON.stringify({
        studioName: 'VAKYA ASTRO – Professional Edition',
        tagline: 'Ancient Wisdom. Intelligent Astrology.',
        defaultMethod: 'VAKYA',
        defaultAyanamsa: 'VAKYA_TRADITIONAL',
        defaultLocation: {
          locationName: 'Chennai, India',
          latitude: 13.0827,
          longitude: 80.2707,
          timezone: 'Asia/Kolkata',
        },
        pdfLanguage: 'bilingual',
      }),
    },
  });

  // Seed sample customers & horoscopes if none exist
  const existingCount = await prisma.customer.count();
  if (existingCount === 0 && owner) {
    const samples = [
      {
        fullName: 'Aravindh Subramanian',
        gender: 'Male',
        phone: '+91 98401 23456',
        email: 'aravindh@example.com',
        notes: 'Career & Marriage consultation',
        tags: ['VIP', 'Marriage'],
        birthDate: '1994-06-15',
        birthTime: '06:30:00',
        birthPlace: 'Chennai, India',
        latitude: 13.0827,
        longitude: 80.2707,
      },
      {
        fullName: 'Lakshmi Narayanan',
        gender: 'Female',
        phone: '+91 94431 78901',
        email: 'lakshmi.n@example.com',
        notes: 'Annual Jathagam & Muhurtham',
        tags: ['Regular', 'Muhurtham'],
        birthDate: '1997-11-04',
        birthTime: '09:15:00',
        birthPlace: 'Madurai, India',
        latitude: 9.9252,
        longitude: 78.1198,
      },
    ];

    for (const s of samples) {
      const cust = await prisma.customer.create({
        data: {
          fullName: s.fullName,
          gender: s.gender,
          phone: s.phone,
          email: s.email,
          notes: s.notes,
          tags: JSON.stringify(s.tags),
          createdById: owner.id,
        },
      });

      const bd = await prisma.birthDetail.create({
        data: {
          customerId: cust.id,
          birthDate: s.birthDate,
          birthTime: s.birthTime,
          birthPlace: s.birthPlace,
          latitude: s.latitude,
          longitude: s.longitude,
          timezone: 'Asia/Kolkata',
          ayanamsa: 'VAKYA_TRADITIONAL',
          calculationMethod: 'VAKYA',
        },
      });

      const chart = generateJathagam({
        name: s.fullName,
        gender: s.gender,
        birthDate: s.birthDate,
        birthTime: s.birthTime,
        birthPlace: s.birthPlace,
        latitude: s.latitude,
        longitude: s.longitude,
        timezone: 'Asia/Kolkata',
        ayanamsa: 'VAKYA_TRADITIONAL',
        calculationMethod: 'VAKYA',
      });

      const hc = await prisma.horoscopeChart.create({
        data: {
          customerId: cust.id,
          birthDetailId: bd.id,
          createdById: owner.id,
          calculationMethod: 'VAKYA',
          ayanamsa: 'VAKYA_TRADITIONAL',
          lagnaSign: chart.lagna.signIndex,
          lagnaDegree: chart.lagna.degreeInSign,
          moonSign: chart.moonSign.index,
          sunSign: chart.sunSign.index,
          nakshatra: chart.panchangamAtBirth.nakshatra,
          nakshatraPada: chart.panchangamAtBirth.nakshatraPada,
          tithi: chart.panchangamAtBirth.tithi,
          yogam: chart.panchangamAtBirth.yogam,
          karanam: chart.panchangamAtBirth.karanam,
          tamilYear: chart.panchangamAtBirth.tamilYear,
          tamilMonth: chart.panchangamAtBirth.tamilMonth,
          tamilDate: chart.panchangamAtBirth.tamilDay,
          chartDataJson: JSON.stringify(chart),
        },
      });

      await prisma.planetaryPosition.createMany({
        data: chart.planets.map((p) => ({
          chartId: hc.id,
          planet: p.planet,
          longitude: p.longitude,
          signIndex: p.signIndex,
          signName: p.signName,
          degreeInSign: p.degreeInSign,
          houseNumber: p.houseNumber,
          nakshatra: p.nakshatra,
          pada: p.pada,
          isRetrograde: p.isRetrograde,
          isCombust: p.isCombust,
          strength: p.shadbalaRupas,
        })),
      });
    }
  }
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  seedDatabase()
    .then(() => {
      console.log('VAKYA ASTRO database seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
