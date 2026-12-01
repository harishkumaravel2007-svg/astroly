import path from 'node:path';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { z } from 'zod';
import { openApiSpec } from './docs/openapi.js';
import { PRESET_LOCATIONS } from './engines/constants.js';
import { generateJathagam } from './engines/jathagamService.js';
import { evaluateMarriageMatching } from './engines/marriageService.js';
import {
  calculateAnnualObservances,
  calculateMonthlyPanchangam,
  calculatePanchangam,
} from './engines/panchangamService.js';
import { generatePredictions } from './engines/predictionService.js';
import {
  calculateNumerology,
  calculatePrasannam,
  evaluateVastu,
  findMuhurthamDates,
} from './engines/specializedService.js';
import { logAudit, requireAuth, requireRole, signToken } from './middleware/auth.js';
import { prisma } from './prisma/client.js';
import { generateAstroAiResponse } from './services/aiAssistantService.js';
import {
  PdfLanguage,
  generateJathagamPdf,
  generateMarriagePdf,
  generatePanchangamPdf,
} from './services/pdfService.js';
import { ensureStorageDirs, getPdfAbsolutePath, savePdfFile } from './services/storageService.js';

ensureStorageDirs();

export const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.FRONTEND_URL || true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

// Serve stored PDFs securely
app.get('/storage/pdfs/:fileName', (req, res) => {
  const abs = getPdfAbsolutePath(req.params.fileName);
  res.sendFile(abs, (err) => {
    if (err) res.status(404).json({ error: 'PDF file not found' });
  });
});

// OpenAPI Docs & Health
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'VAKYA ASTRO – Professional Edition', timestamp: new Date().toISOString() });
});

app.get('/api/docs', (_req, res) => {
  res.json(openApiSpec);
});

app.get('/api/locations', (_req, res) => {
  res.json({ locations: PRESET_LOCATIONS });
});

// ==========================================
// AUTHENTICATION
// ==========================================
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

app.post('/api/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });

  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Invalid credentials or inactive account' });
  }
  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role.name });
  await logAudit(user.id, 'LOGIN', 'User', user.id, `Logged in as ${user.role.name}`, req.ip);

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.name,
      languagePref: user.languagePref,
      permissions: user.role.permissions.map((rp) => rp.permission.code),
    },
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ==========================================
// PANCHANGAM MODULE (Vakya Primary + Drik Separate)
// ==========================================
const panchangamSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().optional(),
  locationName: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().default('Asia/Kolkata'),
  method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
  ayanamsa: z.enum(['LAHIRI', 'VAKYA_TRADITIONAL', 'RAMAN', 'KP']).optional(),
});

app.post('/api/panchangam/daily', async (req, res) => {
  const parsed = panchangamSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const result = calculatePanchangam(parsed.data);

  // Persist record for audit/history
  try {
    await prisma.panchangamRecord.upsert({
      where: {
        date_locationName_calculationMethod: {
          date: result.date,
          locationName: result.locationName,
          calculationMethod: result.calculationMethod,
        },
      },
      update: { payloadJson: JSON.stringify(result) },
      create: {
        date: result.date,
        locationName: result.locationName,
        latitude: result.latitude,
        longitude: result.longitude,
        timezone: result.timezone,
        calculationMethod: result.calculationMethod,
        tamilYear: result.tamilYear.en,
        tamilMonth: result.tamilMonth.en,
        tamilDay: result.tamilDay,
        varam: result.varam.en,
        tithi: result.tithi.name,
        nakshatram: result.nakshatram.name,
        yogam: result.yogam.name,
        karanam: result.karanam.name,
        sunrise: result.sunrise,
        sunset: result.sunset,
        moonrise: result.moonrise,
        moonset: result.moonset,
        rahuKalam: result.rahuKalam,
        yamagandam: result.yamagandam,
        kuligai: result.kuligai,
        abhijitMuhurtham: result.abhijitMuhurtham,
        durmuhurtham: result.durmuhurtham,
        amritaKalam: result.amritaKalam,
        payloadJson: JSON.stringify(result),
      },
    });
  } catch {
    // Non-fatal persistence
  }

  res.json(result);
});

app.post('/api/panchangam/monthly', (req, res) => {
  const schema = z.object({
    year: z.number().int().min(1900).max(2100),
    month: z.number().int().min(1).max(12),
    locationName: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    timezone: z.string().default('Asia/Kolkata'),
    method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const days = calculateMonthlyPanchangam(
    parsed.data.year,
    parsed.data.month,
    {
      locationName: parsed.data.locationName,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      timezone: parsed.data.timezone,
    },
    parsed.data.method
  );
  res.json({ days });
});

app.post('/api/panchangam/annual', (req, res) => {
  const schema = z.object({
    year: z.number().int().min(1900).max(2100),
    locationName: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    timezone: z.string().default('Asia/Kolkata'),
    method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const observances = calculateAnnualObservances(
    parsed.data.year,
    {
      locationName: parsed.data.locationName,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      timezone: parsed.data.timezone,
    },
    parsed.data.method
  );
  res.json({ observances });
});

// ==========================================
// JATHAGAM MODULE
// ==========================================
const jathagamSchema = z.object({
  customerId: z.string().optional(),
  saveToDatabase: z.boolean().optional(),
  name: z.string().min(1),
  gender: z.string().optional(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime: z.string().min(4),
  birthPlace: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().default('Asia/Kolkata'),
  ayanamsa: z.enum(['LAHIRI', 'VAKYA_TRADITIONAL', 'RAMAN', 'KP']).optional(),
  calculationMethod: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
});

app.post('/api/jathagam/generate', requireAuth, async (req, res) => {
  const parsed = jathagamSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const chart = generateJathagam(parsed.data);
  let savedChartId: string | null = null;
  let savedCustomerId: string | null = parsed.data.customerId ?? null;

  if (parsed.data.saveToDatabase !== false) {
    if (!savedCustomerId) {
      const existing = await prisma.customer.findFirst({
        where: { fullName: parsed.data.name },
      });
      if (existing) {
        savedCustomerId = existing.id;
      } else {
        const cust = await prisma.customer.create({
          data: {
            fullName: parsed.data.name,
            gender: parsed.data.gender ?? null,
            createdById: req.user!.id,
            tags: JSON.stringify(['Jathagam']),
          },
        });
        savedCustomerId = cust.id;
      }
    }

    const bd = await prisma.birthDetail.create({
      data: {
        customerId: savedCustomerId,
        birthDate: parsed.data.birthDate,
        birthTime: parsed.data.birthTime,
        birthPlace: parsed.data.birthPlace,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        timezone: parsed.data.timezone,
        ayanamsa: chart.ayanamsa,
        calculationMethod: chart.calculationMethod,
      },
    });

    const hc = await prisma.horoscopeChart.create({
      data: {
        customerId: savedCustomerId,
        birthDetailId: bd.id,
        createdById: req.user!.id,
        calculationMethod: chart.calculationMethod,
        ayanamsa: chart.ayanamsa,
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

    savedChartId = hc.id;
    await logAudit(req.user!.id, 'GENERATE_CHART', 'HoroscopeChart', hc.id, `Generated Jathagam for ${parsed.data.name}`, req.ip);
  }

  res.json({ chart, savedChartId, savedCustomerId });
});

app.get('/api/jathagam/recent', requireAuth, async (_req, res) => {
  const charts = await prisma.horoscopeChart.findMany({
    take: 12,
    orderBy: { createdAt: 'desc' },
    include: { customer: true, birthDetail: true },
  });
  res.json({
    charts: charts.map((c) => ({
      id: c.id,
      customerId: c.customerId,
      customerName: c.customer.fullName,
      birthDate: c.birthDetail.birthDate,
      birthPlace: c.birthDetail.birthPlace,
      calculationMethod: c.calculationMethod,
      nakshatra: c.nakshatra,
      createdAt: c.createdAt,
      chartData: JSON.parse(c.chartDataJson),
    })),
  });
});

// ==========================================
// MARRIAGE MATCHING MODULE
// ==========================================
const marriageSchema = z.object({
  bride: jathagamSchema,
  groom: jathagamSchema,
  saveToDatabase: z.boolean().optional(),
});

app.post('/api/marriage/match', requireAuth, async (req, res) => {
  const parsed = marriageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const result = evaluateMarriageMatching(parsed.data.bride, parsed.data.groom);
  let reportId: string | null = null;

  if (parsed.data.saveToDatabase !== false) {
    const saved = await prisma.marriageReport.create({
      data: {
        brideName: parsed.data.bride.name,
        groomName: parsed.data.groom.name,
        brideBirthJson: JSON.stringify(parsed.data.bride),
        groomBirthJson: JSON.stringify(parsed.data.groom),
        calculationMethod: result.calculationMethod,
        overallVerdict: result.overallVerdict,
        poruthamJson: JSON.stringify(result),
        createdById: req.user!.id,
      },
    });
    reportId = saved.id;
    await logAudit(
      req.user!.id,
      'MARRIAGE_MATCH',
      'MarriageReport',
      saved.id,
      `Matched ${parsed.data.bride.name} & ${parsed.data.groom.name} (${result.overallVerdict})`,
      req.ip
    );
  }

  res.json({ result, reportId });
});

app.get('/api/marriage/history', requireAuth, async (_req, res) => {
  const reports = await prisma.marriageReport.findMany({
    take: 20,
    orderBy: { createdAt: 'desc' },
  });
  res.json({ reports });
});

// ==========================================
// PREDICTIONS & SPECIALIZED MODULES
// ==========================================
app.post('/api/predictions/generate', requireAuth, async (req, res) => {
  const schema = z.object({
    chart: z.any(),
    referenceDate: z.string().optional(),
    chartId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const predictions = generatePredictions(parsed.data.chart, parsed.data.referenceDate);
  if (parsed.data.chartId) {
    await prisma.prediction.createMany({
      data: predictions.map((p) => ({
        chartId: parsed.data.chartId!,
        category: p.category,
        summary: p.prediction,
        factorsJson: JSON.stringify(p.supportingFactors),
        period: p.applicablePeriod,
        confidence: p.confidence,
        caveats: p.conflictingIndications.join(' | '),
      })),
    });
  }
  res.json({ predictions });
});

app.post('/api/specialized/numerology', (req, res) => {
  const parsed = z.object({ fullName: z.string().min(1), birthDate: z.string().min(8) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  res.json(calculateNumerology(parsed.data.fullName, parsed.data.birthDate));
});

app.post('/api/specialized/vastu', (req, res) => {
  const parsed = z
    .object({
      facing: z.string(),
      plotShape: z.string(),
      mainDoorDir: z.string(),
      kitchenDir: z.string(),
      masterBedDir: z.string(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;
  res.json(evaluateVastu(d.facing, d.plotShape, d.mainDoorDir, d.kitchenDir, d.masterBedDir));
});

app.post('/api/specialized/prasannam', (req, res) => {
  const parsed = z
    .object({
      question: z.string().min(1),
      arudhaNumber: z.number().int().min(1).max(108),
      latitude: z.number().default(13.0827),
      longitude: z.number().default(80.2707),
      timezone: z.string().default('Asia/Kolkata'),
      method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  res.json(calculatePrasannam(parsed.data));
});

app.post('/api/specialized/muhurtham', (req, res) => {
  const parsed = z
    .object({
      startDate: z.string(),
      daysCount: z.number().int().min(1).max(60).default(30),
      eventType: z.enum(['Marriage', 'Grihapravesam', 'Business', 'Naming']).default('Marriage'),
      locationName: z.string().default('Chennai, India'),
      latitude: z.number().default(13.0827),
      longitude: z.number().default(80.2707),
      timezone: z.string().default('Asia/Kolkata'),
      method: z.enum(['VAKYA', 'DRIK']).default('VAKYA'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;
  res.json({
    muhurthams: findMuhurthamDates(
      d.startDate,
      d.daysCount,
      d.eventType,
      { locationName: d.locationName, latitude: d.latitude, longitude: d.longitude, timezone: d.timezone },
      d.method
    ),
  });
});

// ==========================================
// AI ASTROLOGY CHAT ASSISTANT
// ==========================================
app.post('/api/ai/chat', requireAuth, async (req, res) => {
  const parsed = z
    .object({
      message: z.string().min(1),
      module: z.string().default('general'),
      language: z.string().default('en'),
      chartId: z.string().optional(),
      chart: z.any().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  let chartData = parsed.data.chart ?? null;
  if (!chartData && parsed.data.chartId) {
    const dbChart = await prisma.horoscopeChart.findUnique({ where: { id: parsed.data.chartId } });
    if (dbChart) chartData = JSON.parse(dbChart.chartDataJson);
  }

  const aiResp = await generateAstroAiResponse({
    message: parsed.data.message,
    language: parsed.data.language,
    module: parsed.data.module,
    chart: chartData,
  });

  await prisma.chatHistory.createMany({
    data: [
      {
        userId: req.user!.id,
        chartId: parsed.data.chartId ?? null,
        module: parsed.data.module,
        language: aiResp.languageDetected,
        role: 'user',
        message: parsed.data.message,
      },
      {
        userId: req.user!.id,
        chartId: parsed.data.chartId ?? null,
        module: parsed.data.module,
        language: aiResp.languageDetected,
        role: 'assistant',
        message: aiResp.reply,
        metaJson: JSON.stringify({
          calculatedFacts: aiResp.calculatedFacts,
          traditionalInterpretations: aiResp.traditionalInterpretations,
        }),
      },
    ],
  });

  res.json(aiResp);
});

app.get('/api/ai/history', requireAuth, async (req, res) => {
  const history = await prisma.chatHistory.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });
  res.json({ history: history.reverse() });
});

// ==========================================
// CUSTOMER MANAGEMENT
// ==========================================
const customerSchema = z.object({
  fullName: z.string().min(1),
  gender: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

app.get('/api/customers', requireAuth, async (req, res) => {
  const q = String(req.query.q || '').trim();
  const customers = await prisma.customer.findMany({
    where: q
      ? {
          OR: [
            { fullName: { contains: q } },
            { phone: { contains: q } },
            { email: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { updatedAt: 'desc' },
    include: {
      birthDetails: true,
      charts: { orderBy: { createdAt: 'desc' }, take: 5 },
      pdfReports: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  });
  res.json({
    customers: customers.map((c) => ({
      ...c,
      tags: JSON.parse(c.tags || '[]'),
    })),
  });
});

app.post('/api/customers', requireAuth, async (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  // Prevent duplicates by phone or exact name+email
  if (parsed.data.phone) {
    const dup = await prisma.customer.findFirst({ where: { phone: parsed.data.phone } });
    if (dup) {
      return res.status(409).json({ error: `Customer with phone ${parsed.data.phone} already exists (${dup.fullName})`, existingId: dup.id });
    }
  }

  const created = await prisma.customer.create({
    data: {
      fullName: parsed.data.fullName,
      gender: parsed.data.gender ?? null,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
      notes: parsed.data.notes ?? null,
      tags: JSON.stringify(parsed.data.tags ?? []),
      createdById: req.user!.id,
    },
  });
  await logAudit(req.user!.id, 'CREATE_CUSTOMER', 'Customer', created.id, `Created ${created.fullName}`, req.ip);
  res.status(201).json({ customer: { ...created, tags: parsed.data.tags ?? [] } });
});

app.put('/api/customers/:id', requireAuth, async (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const customerId = String(req.params.id);
  const updated = await prisma.customer.update({
    where: { id: customerId },
    data: {
      fullName: parsed.data.fullName,
      gender: parsed.data.gender ?? null,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
      notes: parsed.data.notes ?? null,
      tags: JSON.stringify(parsed.data.tags ?? []),
    },
  });
  await logAudit(req.user!.id, 'UPDATE_CUSTOMER', 'Customer', updated.id, `Updated ${updated.fullName}`, req.ip);
  res.json({ customer: { ...updated, tags: JSON.parse(updated.tags || '[]') } });
});

app.delete('/api/customers/:id', requireAuth, async (req, res) => {
  const customerId = String(req.params.id);
  await prisma.customer.delete({ where: { id: customerId } });
  await logAudit(req.user!.id, 'DELETE_CUSTOMER', 'Customer', customerId, 'Deleted customer', req.ip);
  res.json({ deleted: true });
});

// ==========================================
// PDF GENERATION & REPORT LIBRARY
// ==========================================
app.post('/api/reports/pdf', requireAuth, async (req, res) => {
  const parsed = z
    .object({
      reportType: z.enum(['JATHAGAM', 'MARRIAGE', 'PANCHANGAM']),
      language: z.enum(['ta', 'en', 'bilingual']).default('bilingual'),
      title: z.string().optional(),
      customerId: z.string().optional(),
      chartId: z.string().optional(),
      marriageReportId: z.string().optional(),
      payload: z.any(),
    })
    .safeParse(req.body);

  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { reportType, language, payload } = parsed.data;
  let generated: { buffer: Buffer; fileName: string };

  if (reportType === 'JATHAGAM') {
    generated = await generateJathagamPdf(payload, language as PdfLanguage);
  } else if (reportType === 'MARRIAGE') {
    generated = await generateMarriagePdf(payload, language as PdfLanguage);
  } else {
    generated = await generatePanchangamPdf(payload, language as PdfLanguage);
  }

  const savedFile = savePdfFile(generated.fileName, generated.buffer);
  const pdfRecord = await prisma.pDFReport.create({
    data: {
      title: parsed.data.title || `${reportType} Report (${language.toUpperCase()})`,
      reportType,
      language,
      fileName: generated.fileName,
      storagePath: savedFile.storagePath,
      fileSizeBytes: savedFile.fileSizeBytes,
      customerId: parsed.data.customerId ?? null,
      chartId: parsed.data.chartId ?? null,
      marriageReportId: parsed.data.marriageReportId ?? null,
      createdById: req.user!.id,
    },
  });

  await logAudit(req.user!.id, 'EXPORT_PDF', 'PDFReport', pdfRecord.id, `Exported ${generated.fileName}`, req.ip);
  res.status(201).json({ report: pdfRecord });
});

app.get('/api/reports', requireAuth, async (req, res) => {
  const q = String(req.query.q || '').trim();
  const reports = await prisma.pDFReport.findMany({
    where: q ? { title: { contains: q } } : undefined,
    orderBy: { createdAt: 'desc' },
    include: { customer: true, createdBy: { select: { name: true, email: true } } },
  });
  res.json({ reports });
});

// ==========================================
// SETTINGS, ADMIN & OWNER CONTROLS
// ==========================================
app.get('/api/settings', requireAuth, async (_req, res) => {
  const rows = await prisma.setting.findMany();
  const settings: Record<string, unknown> = {};
  for (const r of rows) settings[r.key] = JSON.parse(r.valueJson);
  res.json({ settings });
});

app.put('/api/settings', requireAuth, requireRole('OWNER', 'ADMINISTRATOR'), async (req, res) => {
  const parsed = z.object({ key: z.string(), value: z.any() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  await prisma.setting.upsert({
    where: { key: parsed.data.key },
    update: { valueJson: JSON.stringify(parsed.data.value) },
    create: { key: parsed.data.key, valueJson: JSON.stringify(parsed.data.value) },
  });
  await logAudit(req.user!.id, 'UPDATE_SETTINGS', 'Setting', parsed.data.key, 'Updated studio settings', req.ip);
  res.json({ updated: true });
});

app.get('/api/admin/users', requireAuth, requireRole('OWNER', 'ADMINISTRATOR'), async (_req, res) => {
  const users = await prisma.user.findMany({
    include: { role: true },
    orderBy: { createdAt: 'asc' },
  });
  const roles = await prisma.role.findMany();
  res.json({
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role.name,
      isActive: u.isActive,
      languagePref: u.languagePref,
      lastLoginAt: u.lastLoginAt,
    })),
    roles,
  });
});

app.post('/api/admin/users', requireAuth, requireRole('OWNER'), async (req, res) => {
  const parsed = z
    .object({
      email: z.string().email(),
      name: z.string().min(2),
      password: z.string().min(6),
      roleName: z.enum(['OWNER', 'ADMINISTRATOR', 'OPERATOR']),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const role = await prisma.role.findUnique({ where: { name: parsed.data.roleName } });
  if (!role) return res.status(400).json({ error: 'Role not found' });

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const created = await prisma.user.create({
    data: {
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash,
      roleId: role.id,
    },
  });
  await logAudit(req.user!.id, 'CREATE_USER', 'User', created.id, `Created ${created.email} (${parsed.data.roleName})`, req.ip);
  res.status(201).json({ user: { id: created.id, email: created.email, name: created.name, role: parsed.data.roleName } });
});

app.get('/api/admin/audit-logs', requireAuth, requireRole('OWNER', 'ADMINISTRATOR'), async (_req, res) => {
  const logs = await prisma.auditLog.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true, email: true } } },
  });
  res.json({ logs });
});

app.post('/api/admin/backup', requireAuth, requireRole('OWNER'), async (req, res) => {
  const [customers, birthDetails, charts, marriageReports, pdfReports, settings] = await Promise.all([
    prisma.customer.findMany(),
    prisma.birthDetail.findMany(),
    prisma.horoscopeChart.findMany(),
    prisma.marriageReport.findMany(),
    prisma.pDFReport.findMany(),
    prisma.setting.findMany(),
  ]);
  const backup = {
    exportedAt: new Date().toISOString(),
    version: '1.0.0',
    data: { customers, birthDetails, charts, marriageReports, pdfReports, settings },
  };
  await logAudit(req.user!.id, 'BACKUP_DB', 'System', undefined, 'Exported full JSON backup', req.ip);
  res.json(backup);
});

app.post('/api/admin/restore', requireAuth, requireRole('OWNER'), async (req, res) => {
  const parsed = z.object({ data: z.object({ settings: z.array(z.any()).optional(), customers: z.array(z.any()).optional() }) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid backup format' });

  let restoredCustomers = 0;
  if (parsed.data.data.settings) {
    for (const s of parsed.data.data.settings) {
      await prisma.setting.upsert({
        where: { key: s.key },
        update: { valueJson: s.valueJson },
        create: { key: s.key, valueJson: s.valueJson },
      });
    }
  }
  if (parsed.data.data.customers) {
    for (const c of parsed.data.data.customers) {
      const exists = await prisma.customer.findUnique({ where: { id: c.id } });
      if (!exists) {
        await prisma.customer.create({
          data: {
            id: c.id,
            fullName: c.fullName,
            gender: c.gender,
            phone: c.phone,
            email: c.email,
            notes: c.notes,
            tags: c.tags || '[]',
            createdById: req.user!.id,
          },
        });
        restoredCustomers++;
      }
    }
  }
  await logAudit(req.user!.id, 'RESTORE_DB', 'System', undefined, `Restored ${restoredCustomers} customers`, req.ip);
  res.json({ restored: true, restoredCustomers });
});

// Serve built client in production
const clientDist = path.resolve(process.cwd(), '..', 'client', 'dist');
app.use(express.static(clientDist));

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});
