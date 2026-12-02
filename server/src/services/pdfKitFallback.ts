import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { RASIS } from '../engines/constants.js';
import { JathagamResult } from '../engines/jathagamService.js';
import { MarriageMatchingResult } from '../engines/marriageService.js';
import { PanchangamResult } from '../engines/panchangamService.js';
import type { PdfLanguage } from './pdfService.js';

const FONT_DIR = path.resolve(process.cwd(), 'assets', 'fonts');
const LATIN_FONT = path.join(FONT_DIR, 'NotoSans-Regular.ttf');
const TAMIL_FONT = path.join(FONT_DIR, 'NotoSansTamil-Regular.ttf');

function hasTamil(text: string): boolean {
  return /[\u0B80-\u0BFF]/.test(text);
}

function createDoc(title: string): { doc: PDFKit.PDFDocument; hasTamilFont: boolean } {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 36,
    bufferPages: true,
    info: { Title: title, Author: 'VAKYA ASTRO – Professional Edition' },
  });

  const hasLatin = fs.existsSync(LATIN_FONT);
  const hasTam = fs.existsSync(TAMIL_FONT);
  if (hasLatin) doc.registerFont('NotoLatin', LATIN_FONT);
  if (hasTam) doc.registerFont('NotoTamil', TAMIL_FONT);

  doc.font(hasLatin ? 'NotoLatin' : 'Helvetica');
  return { doc, hasTamilFont: hasTam };
}

function setFontForText(doc: PDFKit.PDFDocument, text: string, hasTamilFont: boolean) {
  if (hasTamil(text) && hasTamilFont) {
    doc.font('NotoTamil');
  } else if (fs.existsSync(LATIN_FONT)) {
    doc.font('NotoLatin');
  } else {
    doc.font('Helvetica');
  }
}

function writeLine(doc: PDFKit.PDFDocument, text: string, hasTamilFont: boolean, opts: PDFKit.Mixins.TextOptions & { size?: number; color?: string } = {}) {
  const { size = 9.5, color = '#1f2937', ...textOpts } = opts;
  setFontForText(doc, text, hasTamilFont);
  doc.fontSize(size).fillColor(color).text(text, textOpts);
}

function writeSectionHeading(doc: PDFKit.PDFDocument, heading: string, hasTamilFont: boolean) {
  if (doc.y > 730) doc.addPage();
  doc.moveDown(0.5);
  setFontForText(doc, heading, hasTamilFont);
  doc.fontSize(11.5).fillColor('#8B5E00').text(heading);
  doc.moveTo(36, doc.y + 2).lineTo(559, doc.y + 2).strokeColor('#D4AF37').lineWidth(0.8).stroke();
  doc.moveDown(0.4);
}

function drawSouthIndianChart(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  size: number,
  title: string,
  entries: Array<{ planet: string; signIndex: number }>,
  lagnaSignIndex: number | undefined,
  hasTamilFont: boolean
) {
  const cell = size / 4;
  const cells: Array<{ sign: number; r: number; c: number }> = [
    { sign: 11, r: 0, c: 0 }, { sign: 0, r: 0, c: 1 }, { sign: 1, r: 0, c: 2 }, { sign: 2, r: 0, c: 3 },
    { sign: 10, r: 1, c: 0 }, { sign: 3, r: 1, c: 3 },
    { sign: 9, r: 2, c: 0 }, { sign: 4, r: 2, c: 3 },
    { sign: 8, r: 3, c: 0 }, { sign: 7, r: 3, c: 1 }, { sign: 6, r: 3, c: 2 }, { sign: 5, r: 3, c: 3 },
  ];

  doc.save();
  doc.rect(x, y, size, size).fillAndStroke('#FFFDF7', '#B8860B');

  for (const item of cells) {
    const cx = x + item.c * cell;
    const cy = y + item.r * cell;
    doc.rect(cx, cy, cell, cell).strokeColor('#B8860B').lineWidth(0.7).stroke();

    const rasiLabel = RASIS[item.sign].name.slice(0, 3);
    const planets = entries.filter((e) => e.signIndex === item.sign).map((e) => e.planet.slice(0, 3));
    if (lagnaSignIndex === item.sign) planets.unshift('ASC');

    setFontForText(doc, rasiLabel, hasTamilFont);
    doc.fontSize(6.5).fillColor('#6b7280').text(rasiLabel, cx + 3, cy + 3, { width: cell - 6 });

    if (planets.length > 0) {
      const pText = planets.join(' ');
      setFontForText(doc, pText, hasTamilFont);
      doc.fontSize(7.5).fillColor('#111827').text(pText, cx + 3, cy + 14, { width: cell - 6 });
    }
  }

  // Center box
  doc.rect(x + cell, y + cell, cell * 2, cell * 2).fillAndStroke('#FAF3DF', '#B8860B');
  setFontForText(doc, title, hasTamilFont);
  doc.fontSize(9).fillColor('#78350F').text(title, x + cell + 4, y + cell * 1.85, {
    width: cell * 2 - 8,
    align: 'center',
  });
  doc.restore();
}

function finalizeWithPageNumbers(doc: PDFKit.PDFDocument, hasTamilFont: boolean): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const footer = `VAKYA ASTRO – Page ${i + 1} of ${range.count}`;
      setFontForText(doc, footer, hasTamilFont);
      doc.fontSize(8).fillColor('#6b7280').text(footer, 36, 800, { width: 523, align: 'center', lineBreak: false });
    }
    doc.end();
  });
}

function addHeader(doc: PDFKit.PDFDocument, title: string, language: PdfLanguage, hasTamilFont: boolean) {
  setFontForText(doc, 'VAKYA ASTRO – Professional Edition', hasTamilFont);
  doc.fontSize(14).fillColor('#78350F').text('VAKYA ASTRO – Professional Edition');
  writeLine(doc, title, hasTamilFont, { size: 11, color: '#111827' });
  writeLine(doc, `Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} | Format: A4 (${language.toUpperCase()}) | Engine: Low-Memory PDFKit`, hasTamilFont, {
    size: 8,
    color: '#6b7280',
  });
  doc.moveTo(36, doc.y + 4).lineTo(559, doc.y + 4).strokeColor('#D4AF37').lineWidth(1.2).stroke();
  doc.moveDown(0.6);
}

export async function generateJathagamPdfKit(chart: JathagamResult, language: PdfLanguage): Promise<Buffer> {
  const title = language === 'ta' ? `ஜாதக அறிக்கை – ${chart.input.name}` : `Jathagam Report – ${chart.input.name}`;
  const { doc, hasTamilFont } = createDoc(title);
  addHeader(doc, title, language, hasTamilFont);

  writeSectionHeading(doc, language === 'ta' ? 'பிறப்பு விவரங்கள் / Birth Details' : 'Birth Details', hasTamilFont);
  writeLine(doc, `Name: ${chart.input.name} | Date: ${chart.input.birthDate} | Time: ${chart.input.birthTime}`, hasTamilFont);
  writeLine(doc, `Place: ${chart.input.birthPlace} | Method: ${chart.calculationMethod} (${chart.ayanamsa})`, hasTamilFont);
  writeLine(doc, `Lagna: ${chart.lagna.signName} (${chart.lagna.degreeInSign.toFixed(2)}°) | Moon: ${chart.moonSign.name} | Nakshatra: ${chart.panchangamAtBirth.nakshatra} (Pada ${chart.panchangamAtBirth.nakshatraPada})`, hasTamilFont);
  writeLine(doc, `Tithi: ${chart.panchangamAtBirth.tithi} | Yogam: ${chart.panchangamAtBirth.yogam} | Karanam: ${chart.panchangamAtBirth.karanam}`, hasTamilFont);

  writeSectionHeading(doc, 'South Indian Rasi (D1) & Navamsa (D9) Charts', hasTamilFont);
  const chartY = doc.y + 4;
  const d9Entries = chart.divisionalCharts['D9'] || [];
  drawSouthIndianChart(doc, 48, chartY, 210, 'Rasi (D1)', chart.planets.map((p) => ({ planet: p.planet, signIndex: p.signIndex })), chart.lagna.signIndex, hasTamilFont);
  drawSouthIndianChart(doc, 310, chartY, 210, 'Navamsa (D9)', d9Entries, d9Entries.find((x) => x.planet === 'Lagna')?.signIndex, hasTamilFont);
  doc.y = chartY + 220;

  writeSectionHeading(doc, language === 'ta' ? 'கிரக நிலைகள் / Planetary Positions' : 'Planetary Positions', hasTamilFont);
  for (const p of chart.planets) {
    if (doc.y > 745) doc.addPage();
    writeLine(
      doc,
      `${p.planet.padEnd(9)} | ${p.signName} (${p.degreeFormatted}) | House ${p.houseNumber} | ${p.nakshatra} (${p.pada}) | ${p.isRetrograde ? 'R' : 'D'}${p.isCombust ? ' C' : ''} | ${p.shadbalaRupas} Rupas`,
      hasTamilFont,
      { size: 8.5 }
    );
  }

  writeSectionHeading(doc, language === 'ta' ? 'விம்சோத்தரி தசா புக்தி / Vimshottari Dasha' : 'Vimshottari Dasha & Bhukti', hasTamilFont);
  for (const d of chart.dashas.slice(0, 6)) {
    if (doc.y > 745) doc.addPage();
    writeLine(doc, `${d.planet} Maha Dasha: ${d.startDate} to ${d.endDate} (${d.years} yrs)`, hasTamilFont, { size: 9, color: '#78350F' });
    const bhuktiSummary = d.bhuktis.slice(0, 3).map((b) => `${b.planet} (${b.startDate}..${b.endDate})`).join(', ');
    if (bhuktiSummary) writeLine(doc, `  Bhuktis: ${bhuktiSummary}`, hasTamilFont, { size: 8 });
  }

  writeSectionHeading(doc, language === 'ta' ? 'யோகம் மற்றும் தோஷம் / Yogas & Doshas' : 'Yogas & Doshas', hasTamilFont);
  for (const y of chart.yogas.slice(0, 6)) {
    if (doc.y > 745) doc.addPage();
    writeLine(doc, `• ${y.name} [${y.present ? y.strength : 'Not Formed'}]: ${y.description}`, hasTamilFont, { size: 8.5 });
  }
  for (const ds of chart.doshas.slice(0, 4)) {
    if (doc.y > 745) doc.addPage();
    writeLine(doc, `• ${ds.name} (${ds.present ? 'Present' : 'Absent'} - ${ds.severity}): ${ds.description}`, hasTamilFont, { size: 8.5 });
  }

  return finalizeWithPageNumbers(doc, hasTamilFont);
}

export async function generateMarriagePdfKit(match: MarriageMatchingResult, language: PdfLanguage): Promise<Buffer> {
  const title = language === 'ta' ? 'திருமணப் பொருத்த அறிக்கை' : '10 Porutham Marriage Matching Report';
  const { doc, hasTamilFont } = createDoc(title);
  addHeader(doc, title, language, hasTamilFont);

  writeSectionHeading(doc, 'Couple Summary', hasTamilFont);
  writeLine(doc, `Bride: ${match.brideChart.input.name} (${match.brideChart.panchangamAtBirth.nakshatra}, ${match.brideChart.moonSign.name})`, hasTamilFont);
  writeLine(doc, `Groom: ${match.groomChart.input.name} (${match.groomChart.panchangamAtBirth.nakshatra}, ${match.groomChart.moonSign.name})`, hasTamilFont);
  writeLine(doc, `Method: ${match.calculationMethod} | Verdict: ${match.overallVerdict} (${match.matchedCount}/10 Poruthams)`, hasTamilFont);

  writeSectionHeading(doc, '10 Porutham Analysis (தச பொருத்தம்)', hasTamilFont);
  for (const p of match.poruthams) {
    if (doc.y > 735) doc.addPage();
    writeLine(doc, `${p.name} (${p.tamilName}): ${p.result}${p.isCritical ? ' [Critical]' : ''} — ${p.explanation}`, hasTamilFont, { size: 8.5 });
  }

  writeSectionHeading(doc, 'Kuja Dosham & Planetary Harmony', hasTamilFont);
  writeLine(doc, `Kuja Dosham: ${match.criticalChecks.kujaDosham.status} — ${match.criticalChecks.kujaDosham.details}`, hasTamilFont, { size: 8.5 });
  writeLine(doc, `7th House: ${match.criticalChecks.seventhHouseAnalysis}`, hasTamilFont, { size: 8.5 });
  writeLine(doc, `Venus & Jupiter: ${match.criticalChecks.venusJupiterAnalysis}`, hasTamilFont, { size: 8.5 });
  writeLine(doc, `Dasha Compatibility: ${match.criticalChecks.dashaCompatibility}`, hasTamilFont, { size: 8.5 });

  return finalizeWithPageNumbers(doc, hasTamilFont);
}

export async function generatePanchangamPdfKit(p: PanchangamResult, language: PdfLanguage): Promise<Buffer> {
  const title = language === 'ta' ? `தினசரி பஞ்சாங்க அறிக்கை – ${p.date}` : `Daily Panchangam Report – ${p.date}`;
  const { doc, hasTamilFont } = createDoc(title);
  addHeader(doc, title, language, hasTamilFont);

  writeSectionHeading(doc, `${p.traditionLabel}`, hasTamilFont);
  writeLine(doc, `Date: ${p.date} (${p.varam.en} / ${p.varam.ta}) | Location: ${p.locationName}`, hasTamilFont);
  writeLine(doc, `Tamil Calendar: ${p.tamilYear.en} (${p.tamilYear.ta}) • ${p.tamilMonth.en} ${p.tamilDay} | Paksham: ${p.paksham}`, hasTamilFont);
  writeLine(doc, `Tithi: ${p.tithi.name} (${p.tithi.percentElapsed}% elapsed) | Nakshatram: ${p.nakshatram.name} (${p.nakshatram.tamilName}) Pada ${p.nakshatram.pada}`, hasTamilFont);
  writeLine(doc, `Yogam: ${p.yogam.name} | Karanam: ${p.karanam.name}`, hasTamilFont);
  writeLine(doc, `Sunrise/Sunset: ${p.sunrise} / ${p.sunset} | Rahu Kalam: ${p.rahuKalam} | Yamagandam: ${p.yamagandam}`, hasTamilFont);

  writeSectionHeading(doc, 'Planetary Positions', hasTamilFont);
  for (const pl of p.planetaryPositions) {
    if (doc.y > 745) doc.addPage();
    writeLine(doc, `${pl.planet.padEnd(9)} | ${pl.signName} (${pl.signTamil}) | ${pl.degreeFormatted} | ${pl.nakshatra} (${pl.pada})`, hasTamilFont, { size: 8.5 });
  }

  writeSectionHeading(doc, 'Vakya vs Drik Discrepancy Report', hasTamilFont);
  for (const d of p.discrepancyReport) {
    if (doc.y > 745) doc.addPage();
    writeLine(doc, `${d.metric}: Vakya=${d.vakyaValue} | Drik=${d.drikValue} (${d.note})`, hasTamilFont, { size: 8.5 });
  }

  return finalizeWithPageNumbers(doc, hasTamilFont);
}
