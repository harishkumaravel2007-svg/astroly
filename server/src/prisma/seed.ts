import bcrypt from 'bcryptjs';
import { prisma } from './client.js';
import { generateJathagam } from '../engines/jathagamService.js';

export async function seedDatabase() {
  const permissionDefs = [
    { code: 'customers:read', description: 'View customer records' },
    { code: 'customers:write', description: 'Create and edit customer records' },
    { code: 'customers:delete', description: 'Delete customer records' },
    { code: 'charts:generate', description: 'Generate Jathagam & Marriage charts' },
    { code: 'reports:export', description: 'Export and print PDF reports' },
    { code: 'users:manage', description: 'Manage operators and administrators' },
    { code: 'settings:manage', description: 'Manage system settings & API config' },
    { code: 'backup:manage', description: 'Run database backup and restore' },
    { code: 'audit:read', description: 'View system audit logs' },
  ];

  const perms: Record<string, string> = {};
  for (const p of permissionDefs) {
    const rec = await prisma.permission.upsert({
      where: { code: p.code },
      update: { description: p.description },
      create: p,
    });
    perms[p.code] = rec.id;
  }

  const roleDefs: Array<{ name: string; description: string; codes: string[] }> = [
    {
      name: 'OWNER',
      description: 'Full system ownership: users, permissions, backup, API config, all astrology modules',
      codes: Object.keys(perms),
    },
    {
      name: 'ADMINISTRATOR',
      description: 'Studio administrator: manage customers, charts, reports, and view audit logs',
      codes: ['customers:read', 'customers:write', 'customers:delete', 'charts:generate', 'reports:export', 'audit:read'],
    },
    {
      name: 'OPERATOR',
      description: 'Everyday astrology operator: enter details, calculate charts, generate PDFs',
      codes: ['customers:read', 'customers:write', 'charts:generate', 'reports:export'],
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

  const defaultPassHash = await bcrypt.hash('Vakya@2026', 10);

  const owner = await prisma.user.upsert({
    where: { email: 'owner@vakyaastro.com' },
    update: {},
    create: {
      email: 'owner@vakyaastro.com',
      name: 'Sri Sundaramurthy (Owner)',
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
  if (existingCount === 0) {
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
