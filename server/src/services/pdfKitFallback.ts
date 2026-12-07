import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { RASIS } from '../engines/constants.js';
import { JathagamResult } from '../engines/jathagamService.js';
import { MarriageMatchingResult } from '../engines/marriageService.js';
import { PanchangamResult } from '../engines/panchangamService.js';
import type { PdfLanguage } from './pdfService.js';
import {
  buildAll81Bhuktis,
  buildLifePredictionChapters,
  buildPlanetaryAspectsList,
  buildTwelveHousesAnalysis,
  getTraditionalProfile,
  TAMIL_DIGNITY_FULL,
} from './traditionalJathagamBook.js';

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
      const isTamilDoc = hasTamil(String((doc as any).info?.Title || ''));
      const footer = isTamilDoc
        ? `வாக்கிய அஸ்ட்ரோ – பக்கம் ${i + 1} / ${range.count}`
        : `VAKYA ASTRO – Page ${i + 1} of ${range.count}`;
      setFontForText(doc, footer, hasTamilFont);
      doc.fontSize(8).fillColor('#6b7280').text(footer, 36, 800, { width: 523, align: 'center', lineBreak: false });
    }
    doc.end();
  });
}

const TAMIL_NAKSHATRAS_PDF: Record<string, string> = {
  Ashwini: 'அஸ்வினி',
  Bharani: 'பரணி',
  Krittika: 'கார்த்திகை',
  Rohini: 'ரோகிணி',
  Mrigashira: 'மிருகசீரிஷம்',
  Ardra: 'திருவாதிரை',
  Punarvasu: 'புனர்பூசம்',
  Pushya: 'பூசம்',
  Ashlesha: 'ஆயில்யம்',
  Magha: 'மகம்',
  'Purva Phalguni': 'பூரம்',
  'Uttara Phalguni': 'உத்திரம்',
  Hasta: 'ஹஸ்தம்',
  Chitra: 'சித்திரை',
  Swati: 'சுவாதி',
  Vishakha: 'விசாகம்',
  Anuradha: 'அனுஷம்',
  Jyeshtha: 'கேட்டை',
  Mula: 'மூலம்',
  'Purva Ashadha': 'பூராடம்',
  'Uttara Ashadha': 'உத்திராடம்',
  Shravana: 'திருவோணம்',
  Dhanishta: 'அவிட்டம்',
  Shatabhisha: 'சதயம்',
  'Purva Bhadrapada': 'பூரட்டாதி',
  'Uttara Bhadrapada': 'உத்திரட்டாதி',
  Revati: 'ரேவதி',
};

function toTamilNakPdf(name: string): string {
  return TAMIL_NAKSHATRAS_PDF[name.trim()] || name;
}

const TAMIL_PLANETS_PDF: Record<string, string> = {
  Sun: 'சூரியன்',
  Moon: 'சந்திரன்',
  Mars: 'செவ்வாய்',
  Mercury: 'புதன்',
  Jupiter: 'குரு',
  Venus: 'சுக்கிரன்',
  Saturn: 'சனி',
  Rahu: 'ராகு',
  Ketu: 'கேது',
  Lagna: 'இலக்கினம்',
};

function addHeader(doc: PDFKit.PDFDocument, title: string, language: PdfLanguage, hasTamilFont: boolean) {
  const isTa = language === 'ta';
  const brand = isTa ? 'வாக்கிய ஆஸ்ட்ரோ – தொழில்முறை பதிப்பு' : 'VAKYA ASTRO – Professional Edition';
  setFontForText(doc, brand, hasTamilFont);
  doc.fontSize(14).fillColor('#78350F').text(brand);
  writeLine(doc, title, hasTamilFont, { size: 11, color: '#111827' });
  const meta = isTa
    ? `உருவாக்கப்பட்டது: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} | வடிவம்: A4 (தமிழ்)`
    : `Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} | Format: A4 (${language.toUpperCase()}) | Engine: Low-Memory PDFKit`;
  writeLine(doc, meta, hasTamilFont, {
    size: 8,
    color: '#6b7280',
  });
  doc.moveTo(36, doc.y + 4).lineTo(559, doc.y + 4).strokeColor('#D4AF37').lineWidth(1.2).stroke();
  doc.moveDown(0.6);
}

export async function generateJathagamPdfKit(chart: JathagamResult, language: PdfLanguage): Promise<Buffer> {
  const isTa = language === 'ta';
  const title = isTa ? `ஜெனன ஜாதகம் – ${chart.input.name}` : `Jathagam Report – ${chart.input.name}`;
  const { doc, hasTamilFont } = createDoc(title);

  if (isTa) {
    const prof = getTraditionalProfile(chart);
    const allBhuktis = buildAll81Bhuktis(chart);
    const houses12 = buildTwelveHousesAnalysis(chart);
    const aspectsList = buildPlanetaryAspectsList(chart);
    const lifeChapters = buildLifePredictionChapters(chart);
    const currentBhukti = allBhuktis.find((b) => b.isCurrent);

    // PAGE 1: Traditional Tamil Cover Page
    addHeader(doc, title, language, hasTamilFont);
    doc.moveDown(1.5);
    writeLine(doc, 'உ', hasTamilFont, { size: 16, color: '#78350F', align: 'center' });
    writeLine(doc, 'ஸ்ரீ முருகன் துணை • திருவள்ளுவர் வாழ்த்து', hasTamilFont, { size: 12, color: '#78350F', align: 'center' });
    doc.moveDown(1.5);
    writeLine(doc, 'வாக்கிய அஸ்ட்ரோ – பாரம்பரிய திருக்கணித / வாக்கிய ஜோதிட நிலையம்', hasTamilFont, { size: 13, color: '#111827', align: 'center' });
    doc.moveDown(1.5);
    writeSectionHeading(doc, 'ஜெனன ஜாதக முகப்பு விவரம்', hasTamilFont);
    writeLine(doc, `பிறந்த ஊர்: ${chart.input.birthPlace}`, hasTamilFont, { size: 11 });
    writeLine(doc, `ஜாதகர் பெயர்: ${chart.input.name}`, hasTamilFont, { size: 12, color: '#78350F' });
    writeLine(doc, `பிறந்த தேதி: ${chart.input.birthDate}   |   பிறந்த நேரம்: ${chart.birthTimeUnknown ? 'தெரியாது' : chart.input.birthTime}`, hasTamilFont, { size: 11 });
    if (chart.birthTimeUnknown && chart.limitationsNote) {
      writeLine(doc, `முக்கியக் குறிப்பு: ${chart.limitationsNote}`, hasTamilFont, { size: 10, color: '#B45309' });
    } else {
      writeLine(doc, `ஜென்ம இலக்கினம்: ${chart.lagna.signTamil} (${chart.lagna.degreeFormatted})`, hasTamilFont, { size: 11 });
    }
    writeLine(doc, `ஜென்ம இராசி: ${chart.moonSign.tamilName}   |   நட்சத்திரம்: ${prof.nakTamil} (பாதம் ${chart.panchangamAtBirth.nakshatraPada})`, hasTamilFont, { size: 11 });
    writeLine(doc, `கணித முறை: ${chart.calculationMethod === 'VAKYA' ? 'பாரம்பரிய வாக்கிய பஞ்சாங்கம்' : 'திருக்கணித பஞ்சாங்கம்'}`, hasTamilFont, { size: 10 });
    doc.moveDown(2);
    writeLine(doc, 'சுபம் — தெய்வ அருளால் சகல சௌபாக்கியமும் உண்டாகுக', hasTamilFont, { size: 11, color: '#78350F', align: 'center' });

    // PAGE 2: Table of Contents (பொருளடக்கம்)
    doc.addPage();
    addHeader(doc, `பொருளடக்கம் – ${chart.input.name}`, language, hasTamilFont);
    writeSectionHeading(doc, 'ஜாதக அறிக்கை அத்தியாயங்கள்', hasTamilFont);
    [
      '1. ஜெனன ஜாதக முகப்பு மற்றும் அடிப்படை விவரம்',
      '2. பொருளடக்கம்',
      '3. தினசுத்தி, சகார்ப்பதம் மற்றும் பஞ்சாங்க விவரம்',
      '4. அதிர்ஷ்டம், கோயில் அர்ச்சனை மற்றும் பொருத்த அடிப்படை',
      '5. இலக்கினப் பலன், நட்சத்திரப் பாதம், மனை மற்றும் வாகன இராசி',
      '6. தென்னிந்திய இராசி, நவாம்ச சக்கரங்கள் மற்றும் பாதசார அட்டவணை',
      '7. பன்னிரண்டு பாவகப் பலன்கள் மற்றும் கிரகப் பார்வைகள்',
      '8. வாழ்க்கைப் பலன் அத்தியாயங்கள் (கல்வி, தொழில், திருமணம், ஆன்மீகம்)',
      '9. சப்தவர்க்க / அஷ்டவர்க்கப் பரல்கள் (7 கோள்கள் + சர்வாஷ்டவர்க்கம்)',
      '10. விம்சோத்தரி மகாதிசை மற்றும் 81 புத்தி விரிவான பலன்கள்',
      '11. யோகம், தோஷம், பரிகாரங்கள் மற்றும் நிறைவுரை',
    ].forEach((tocLine) => writeLine(doc, tocLine, hasTamilFont, { size: 10.5 }));
    if (currentBhukti) {
      doc.moveDown(0.8);
      writeSectionHeading(doc, 'தற்போதைய தசா புத்தி நிலை', hasTamilFont);
      writeLine(
        doc,
        `நடப்பு: ${currentBhukti.dashaTamil} திசையில் ${currentBhukti.bhuktiTamil} புத்தி (${currentBhukti.startDate} முதல் ${currentBhukti.endDate} வரை)`,
        hasTamilFont,
        { size: 10, color: '#78350F' }
      );
    }

    // PAGE 2: Dhinachuththi & Panchanga Details
    doc.addPage();
    addHeader(doc, `தினசுத்தி மற்றும் பஞ்சாங்க விவரம் – ${chart.input.name}`, language, hasTamilFont);
    writeSectionHeading(doc, 'தினசுத்தி – சக மற்றும் தமிழ் ஆண்டு விவரம்', hasTamilFont);
    writeLine(doc, `சாலிய வாகன சகார்ப்பதம் வருடம்: ${prof.eras.sakaYear}`, hasTamilFont);
    writeLine(doc, `கலியுகாதி வருடம்: ${prof.eras.kaliYear}`, hasTamilFont);
    writeLine(doc, `கொல்லம் ஆண்டு: ${prof.eras.kollamYear}`, hasTamilFont);
    writeLine(doc, `பசலி வருடம்: ${prof.eras.pasaliYear}`, hasTamilFont);
    writeLine(doc, `ஆங்கிலத் தேதி: ${chart.input.birthDate}   |   பிறந்த நேரம்: ${chart.input.birthTime}`, hasTamilFont);
    writeLine(doc, `தமிழ் வருடம்: ${chart.panchangamAtBirth.tamilYear}   |   தமிழ் மாதம்: ${chart.panchangamAtBirth.tamilMonth} ${chart.panchangamAtBirth.tamilDay}`, hasTamilFont);
    writeLine(doc, `திதி: ${chart.panchangamAtBirth.tithi}`, hasTamilFont);
    writeLine(doc, `நட்சத்திரம்: ${prof.nakTamil} (பாதம் ${chart.panchangamAtBirth.nakshatraPada})`, hasTamilFont);
    writeLine(doc, `நாமயோகம்: ${chart.panchangamAtBirth.yogam}`, hasTamilFont);
    writeLine(doc, `கரணம்: ${chart.panchangamAtBirth.karanam}`, hasTamilFont);
    writeSectionHeading(doc, 'லக்ன விவரம்', hasTamilFont);
    writeLine(doc, `ஜென்ம இலக்கினம்: ${chart.lagna.signTamil} (${chart.lagna.degreeFormatted})`, hasTamilFont);
    writeLine(doc, `சந்திர இலக்கினம் (இராசி): ${chart.moonSign.tamilName}`, hasTamilFont);
    writeLine(doc, `சூரிய இராசி: ${chart.sunSign.tamilName}`, hasTamilFont);

    // PAGE 3: Athirshtam & Temple Archana / Marriage Basics
    doc.addPage();
    addHeader(doc, `அதிர்ஷ்டம் மற்றும் கோயில் அர்ச்சனை விவரம் – ${chart.input.name}`, language, hasTamilFont);
    writeSectionHeading(doc, 'அதிர்ஷ்ட விவரங்கள்', hasTamilFont);
    writeLine(doc, `அதிர்ஷ்ட எண்கள்: ${prof.lucky.num}`, hasTamilFont);
    writeLine(doc, `அதிர்ஷ்ட கல் (ரத்தினம்): ${prof.lucky.stone}`, hasTamilFont);
    writeLine(doc, `அதிர்ஷ்ட திசை: ${prof.lucky.dir}`, hasTamilFont);
    writeLine(doc, `அதிர்ஷ்ட கிழமை: ${prof.lucky.day}`, hasTamilFont);
    writeLine(doc, `அதிர்ஷ்ட நிறம்: ${prof.lucky.color}`, hasTamilFont);
    writeLine(doc, `அதிர்ஷ்ட மலர்: ${prof.lucky.flower}`, hasTamilFont);
    writeSectionHeading(doc, 'கோயில் அர்ச்சனை & திருமணப் பொருத்த அடிப்படை', hasTamilFont);
    writeLine(doc, `நட்சத்திரம்: ${prof.nakTamil} (பாதம் ${chart.panchangamAtBirth.nakshatraPada})`, hasTamilFont);
    writeLine(doc, `இராசி: ${chart.moonSign.tamilName}`, hasTamilFont);
    writeLine(doc, `இலக்கினம்: ${chart.lagna.signTamil}`, hasTamilFont);
    writeLine(doc, `மிருகம் (யோனி): ${prof.animal}`, hasTamilFont);
    writeLine(doc, `பக்ஷி: ${prof.pakshi}`, hasTamilFont);
    writeLine(doc, `விருட்சம் (மரம்): ${prof.tree}`, hasTamilFont);
    writeLine(doc, `ரச்சு: ${prof.rajju}`, hasTamilFont);
    writeLine(doc, `நாடி: ${prof.nadi}`, hasTamilFont);
    writeLine(doc, `கணம்: ${prof.ganam}`, hasTamilFont);

    // PAGE 4: Lagna Palan, Vahana Rasi & Manai Rasi
    doc.addPage();
    addHeader(doc, `லக்கினப் பலன், வாகன இராசி & மனை இராசி – ${chart.input.name}`, language, hasTamilFont);
    writeSectionHeading(doc, `லக்கினப் பலன் (${chart.lagna.signTamil})`, hasTamilFont);
    writeLine(doc, prof.lucky.lagnaTrait, hasTamilFont);
    writeSectionHeading(doc, 'மனை இராசி (வாஸ்து வழிகாட்டுதல்)', hasTamilFont);
    writeLine(doc, prof.lucky.houseFacing, hasTamilFont);
    writeLine(doc, 'பூஜை அறை வடகிழக்கு (ஈசானியம்) திசையிலும், சமையலறை தென்கிழக்கு (அக்கினி மூலை) திசையிலும் அமைப்பது மங்களகரமானது.', hasTamilFont);
    writeSectionHeading(doc, 'பகைநாள் / கர்ப்பநாள் குறிப்பு', hasTamilFont);
    writeLine(doc, 'ஜாதகர் பிறந்த கிழமை மற்றும் சந்திராஷ்டம நாட்களில் புதிய சுபகாரியங்கள், நீண்ட பயணங்கள் மற்றும் முக்கிய ஒப்பந்தங்களைத் தவிர்த்து சுப ஹோரையில் தொடங்குவது உத்தமம்.', hasTamilFont);

    // PAGE 5: Charts + Padasaram
    doc.addPage();
    addHeader(doc, `இராசி, நவாம்ச சக்கரங்கள் & பாதசாரம் – ${chart.input.name}`, language, hasTamilFont);
    writeSectionHeading(doc, 'தென்னிந்திய இராசி மற்றும் நவாம்ச சக்கரங்கள்', hasTamilFont);
    const chartY = doc.y + 4;
    const d9Entries = chart.divisionalCharts['D9'] || [];
    drawSouthIndianChart(doc, 48, chartY, 200, 'இராசி (D1)', chart.planets.map((p) => ({ planet: p.planet, signIndex: p.signIndex })), chart.lagna.signIndex, hasTamilFont);
    drawSouthIndianChart(doc, 310, chartY, 200, 'நவாம்சம் (D9)', d9Entries, d9Entries.find((x) => x.planet === 'Lagna')?.signIndex, hasTamilFont);
    doc.y = chartY + 212;

    writeSectionHeading(doc, 'பாதசார அட்டவணை & கிரக நிலைகள்', hasTamilFont);
    for (const p of chart.planets) {
      if (doc.y > 745) doc.addPage();
      const dig = TAMIL_DIGNITY_FULL[p.dignity] || p.dignity;
      writeLine(doc, `${(TAMIL_PLANETS_PDF[p.planet] || p.planet)} | ${p.signTamil} (${p.degreeFormatted}) | ${p.houseNumber}-ஆம் பாவகம் | ${toTamilNakPdf(p.nakshatra)} (பாதம் ${p.pada}) | ${dig} | ${p.isRetrograde ? 'வக்ரம்' : 'நேர்கதி'}${p.isCombust ? ' அஸ்தங்கம்' : ''} | ${p.shadbalaRupas} ரூ`, hasTamilFont, { size: 8.5 });
    }

    // TWELVE HOUSES & PLANETARY ASPECTS PAGES
    doc.addPage();
    addHeader(doc, `பன்னிரண்டு பாவகப் பலன்கள் (1 முதல் 6 வரை) – ${chart.input.name}`, language, hasTamilFont);
    for (const h of houses12.slice(0, 6)) {
      writeSectionHeading(doc, `${h.title} – ${h.signTamil}`, hasTamilFont);
      writeLine(doc, `இருக்கும் கிரகங்கள்: ${h.occupants}`, hasTamilFont, { size: 9, color: '#78350F' });
      writeLine(doc, h.interpretation, hasTamilFont, { size: 9.5 });
    }

    doc.addPage();
    addHeader(doc, `பன்னிரண்டு பாவகப் பலன்கள் (7 முதல் 12 வரை) – ${chart.input.name}`, language, hasTamilFont);
    for (const h of houses12.slice(6, 12)) {
      writeSectionHeading(doc, `${h.title} – ${h.signTamil}`, hasTamilFont);
      writeLine(doc, `இருக்கும் கிரகங்கள்: ${h.occupants}`, hasTamilFont, { size: 9, color: '#78350F' });
      writeLine(doc, h.interpretation, hasTamilFont, { size: 9.5 });
    }

    doc.addPage();
    addHeader(doc, `கிரகப் பார்வைகள் மற்றும் வாழ்க்கைப் பலன்கள் – ${chart.input.name}`, language, hasTamilFont);
    writeSectionHeading(doc, 'கிரகப் பார்வை ஆய்வு', hasTamilFont);
    aspectsList.forEach((line) => writeLine(doc, `• ${line}`, hasTamilFont, { size: 9 }));

    doc.addPage();
    addHeader(doc, `வாழ்க்கைப் பலன் அத்தியாயங்கள் – ${chart.input.name}`, language, hasTamilFont);
    for (const ch of lifeChapters) {
      if (doc.y > 700) doc.addPage();
      writeSectionHeading(doc, ch.title, hasTamilFont);
      writeLine(doc, ch.body, hasTamilFont, { size: 9.5 });
    }

    // PAGES 6..13: Ashtakavarga (7 Planets + Sarvashtakavarga = 8 Pages)
    const sav = chart.ashtakavarga?.sarvashtakavarga || Array(12).fill(28);
    const bhinna = chart.ashtakavarga?.bhinnashtakavarga || {};
    const planetKeys = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
    for (const pk of planetKeys) {
      doc.addPage();
      const pTam = TAMIL_PLANETS_PDF[pk] || pk;
      addHeader(doc, `${pTam} அஷ்டவர்க்கப் பரல் – ${chart.input.name}`, language, hasTamilFont);
      writeSectionHeading(doc, `${pTam} பின்னாஷ்டவர்க்கப் பரல்கள் (12 இராசிகள்)`, hasTamilFont);
      const arr = bhinna[pk] || Array(12).fill(4);
      const total = arr.reduce((a: number, b: number) => a + b, 0);
      arr.forEach((val: number, sIdx: number) => {
        writeLine(doc, `${RASIS[sIdx].tamilName}: ${val} பரல்கள்`, hasTamilFont, { size: 10 });
      });
      doc.moveDown(0.5);
      writeLine(doc, `ஆக மொத்த ${pTam} அஷ்டவர்க்கப் பரல்: ${total}`, hasTamilFont, { size: 11, color: '#78350F' });
      const east = arr[0] + arr[4] + arr[8];
      const south = arr[1] + arr[5] + arr[9];
      const west = arr[2] + arr[6] + arr[10];
      const north = arr[3] + arr[7] + arr[11];
      writeLine(doc, `திசைப்பரல் — கிழக்கு: ${east} | தெற்கு: ${south} | மேற்கு: ${west} | வடக்கு: ${north}`, hasTamilFont, { size: 9.5 });
    }

    doc.addPage();
    addHeader(doc, `சர்வாஷ்டவர்க்கம் (சருவாங்கம்) – ${chart.input.name}`, language, hasTamilFont);
    writeSectionHeading(doc, '12 இராசிகளின் மொத்த சர்வாஷ்டவர்க்கப் பரல்கள்', hasTamilFont);
    const savTotal = sav.reduce((a: number, b: number) => a + b, 0);
    sav.forEach((val: number, sIdx: number) => {
      writeLine(doc, `${RASIS[sIdx].tamilName}: ${val} பரல்கள் ${val >= 30 ? '(சிறந்த பலம்)' : val >= 25 ? '(நடுத்தர பலம்)' : '(கவனம் தேவை)'}`, hasTamilFont, { size: 10 });
    });
    doc.moveDown(0.5);
    writeLine(doc, `ஆக மொத்த சர்வாஷ்டவர்க்கப் பரல்கள்: ${savTotal}`, hasTamilFont, { size: 11, color: '#78350F' });

    // PAGES 14..42+: Complete 9 Mahadashas x 9 Bhuktis (3 Bhuktis per page = 27 pages -> Total 41+ pages!)
    for (let i = 0; i < allBhuktis.length; i += 3) {
      doc.addPage();
      const first = allBhuktis[i];
      addHeader(doc, `மகாதிசை & புத்தி பலன்கள்: ${first.dashaTamil} திசை`, language, hasTamilFont);
      const chunk = allBhuktis.slice(i, i + 3);
      for (const b of chunk) {
        writeSectionHeading(doc, `${b.dashaTamil} திசையில் ${b.bhuktiTamil} புத்தி (${b.durationText})`, hasTamilFont);
        writeLine(doc, `கால அளவு: ${b.startDate} முதல் ${b.endDate} வரை`, hasTamilFont, { size: 9.5, color: '#78350F' });
        writeLine(doc, `பலன்: ${b.predictionText}`, hasTamilFont, { size: 9.5 });
        writeLine(doc, `பரிகாரம்: ${b.remedyText}`, hasTamilFont, { size: 9, color: '#374151' });
        doc.moveDown(0.4);
      }
    }

    // FINAL PAGE: Yogas, Doshas & Summary
    doc.addPage();
    addHeader(doc, `யோகம், தோஷம் மற்றும் நிறைவுரை – ${chart.input.name}`, language, hasTamilFont);
    writeSectionHeading(doc, 'முக்கிய யோகங்கள்', hasTamilFont);
    for (const y of chart.yogas) {
      if (doc.y > 745) doc.addPage();
      writeLine(doc, `• ${y.name} [${y.present ? y.strength : 'இல்லை'}]: ${y.description}`, hasTamilFont, { size: 9 });
    }
    writeSectionHeading(doc, 'தோஷ ஆய்வு மற்றும் பரிகாரம்', hasTamilFont);
    for (const ds of chart.doshas) {
      if (doc.y > 745) doc.addPage();
      writeLine(doc, `• ${ds.name} (${ds.present ? 'உள்ளது' : 'இல்லை'} - ${ds.severity}): ${ds.description}`, hasTamilFont, { size: 9 });
    }
    writeSectionHeading(doc, 'நிறைவுரை மற்றும் ஜோதிட வழிகாட்டுதல்', hasTamilFont);
    writeLine(
      doc,
      'இந்த ஜாதக அறிக்கை பாரம்பரிய வாக்கிய பஞ்சாங்கம் மற்றும் ஜோதிட விதிகளின் அடிப்படையில் தயாரிக்கப்பட்ட வழிகாட்டுதலாகும். மனித முயற்சி, நற்செயல் மற்றும் இறை வழிபாடு வாழ்வின் நற்பலன்களை மேம்படுத்தும்.',
      hasTamilFont,
      { size: 9.5 }
    );

    return finalizeWithPageNumbers(doc, hasTamilFont);
  }

  addHeader(doc, title, language, hasTamilFont);

  writeSectionHeading(doc, 'Birth Details', hasTamilFont);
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

  writeSectionHeading(doc, 'Planetary Positions', hasTamilFont);
  for (const p of chart.planets) {
    if (doc.y > 745) doc.addPage();
    const line = `${p.planet.padEnd(9)} | ${p.signName} (${p.degreeFormatted}) | House ${p.houseNumber} | ${p.nakshatra} (${p.pada}) | ${p.isRetrograde ? 'R' : 'D'}${p.isCombust ? ' C' : ''} | ${p.shadbalaRupas} Rupas`;
    writeLine(doc, line, hasTamilFont, { size: 8.5 });
  }

  writeSectionHeading(doc, 'Vimshottari Dasha & Bhukti', hasTamilFont);
  for (const d of chart.dashas.slice(0, 6)) {
    if (doc.y > 745) doc.addPage();
    const dashaLine = `${d.planet} Maha Dasha: ${d.startDate} to ${d.endDate} (${d.years} yrs)`;
    writeLine(doc, dashaLine, hasTamilFont, { size: 9, color: '#78350F' });
    const bhuktiSummary = d.bhuktis
      .slice(0, 3)
      .map((b) => `${b.planet} (${b.startDate}..${b.endDate})`)
      .join(', ');
    if (bhuktiSummary) writeLine(doc, `  Bhuktis: ${bhuktiSummary}`, hasTamilFont, { size: 8 });
  }

  writeSectionHeading(doc, 'Yogas & Doshas', hasTamilFont);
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
  const isTa = language === 'ta';
  const title = isTa ? 'திருமணப் பொருத்த அறிக்கை' : '10 Porutham Marriage Matching Report';
  const { doc, hasTamilFont } = createDoc(title);
  addHeader(doc, title, language, hasTamilFont);

  writeSectionHeading(doc, isTa ? 'மணமக்கள் சுருக்கம்' : 'Couple Summary', hasTamilFont);
  if (isTa) {
    writeLine(doc, `மணமகள்: ${match.brideChart.input.name} (${match.brideChart.panchangamAtBirth.nakshatra}, ${match.brideChart.moonSign.tamilName})`, hasTamilFont);
    writeLine(doc, `மணமகன்: ${match.groomChart.input.name} (${match.groomChart.panchangamAtBirth.nakshatra}, ${match.groomChart.moonSign.tamilName})`, hasTamilFont);
    writeLine(doc, `முறை: ${match.calculationMethod === 'VAKYA' ? 'வாக்கியம்' : 'திருக்கணிதம்'} | முடிவு: ${match.overallVerdict} (${match.matchedCount}/10 பொருத்தங்கள்)`, hasTamilFont);
  } else {
    writeLine(doc, `Bride: ${match.brideChart.input.name} (${match.brideChart.panchangamAtBirth.nakshatra}, ${match.brideChart.moonSign.name})`, hasTamilFont);
    writeLine(doc, `Groom: ${match.groomChart.input.name} (${match.groomChart.panchangamAtBirth.nakshatra}, ${match.groomChart.moonSign.name})`, hasTamilFont);
    writeLine(doc, `Method: ${match.calculationMethod} | Verdict: ${match.overallVerdict} (${match.matchedCount}/10 Poruthams)`, hasTamilFont);
  }

  writeSectionHeading(doc, isTa ? 'தச பொருத்த ஆய்வு' : '10 Porutham Analysis (தச பொருத்தம்)', hasTamilFont);
  for (const p of match.poruthams) {
    if (doc.y > 735) doc.addPage();
    writeLine(
      doc,
      isTa
        ? `${p.tamilName || p.name}: ${p.result.includes('Match') ? 'பொருந்துகிறது' : p.result.includes('Moderate') ? 'மிதமான பொருத்தம்' : 'பொருந்தவில்லை'} — ${p.explanation}`
        : `${p.name} (${p.tamilName}): ${p.result}${p.isCritical ? ' [Critical]' : ''} — ${p.explanation}`,
      hasTamilFont,
      { size: 8.5 }
    );
  }

  writeSectionHeading(doc, isTa ? 'செவ்வாய் தோஷம் மற்றும் கிரகப் பொருத்தம்' : 'Kuja Dosham & Planetary Harmony', hasTamilFont);
  writeLine(doc, `${isTa ? 'செவ்வாய் தோஷம்' : 'Kuja Dosham'}: ${match.criticalChecks.kujaDosham.status} — ${match.criticalChecks.kujaDosham.details}`, hasTamilFont, { size: 8.5 });
  writeLine(doc, `${isTa ? 'ஏழாம் பாவம்' : '7th House'}: ${match.criticalChecks.seventhHouseAnalysis}`, hasTamilFont, { size: 8.5 });
  writeLine(doc, `${isTa ? 'சுக்கிரன் மற்றும் குரு' : 'Venus & Jupiter'}: ${match.criticalChecks.venusJupiterAnalysis}`, hasTamilFont, { size: 8.5 });
  writeLine(doc, `${isTa ? 'தசா பொருத்தம்' : 'Dasha Compatibility'}: ${match.criticalChecks.dashaCompatibility}`, hasTamilFont, { size: 8.5 });

  return finalizeWithPageNumbers(doc, hasTamilFont);
}

export async function generatePanchangamPdfKit(p: PanchangamResult, language: PdfLanguage): Promise<Buffer> {
  const isTa = language === 'ta';
  const title = isTa ? `தினசரி பஞ்சாங்க அறிக்கை – ${p.date}` : `Daily Panchangam Report – ${p.date}`;
  const { doc, hasTamilFont } = createDoc(title);
  addHeader(doc, title, language, hasTamilFont);

  writeSectionHeading(doc, isTa ? 'வாக்கிய பஞ்சாங்க விவரம்' : `${p.traditionLabel}`, hasTamilFont);
  if (isTa) {
    writeLine(doc, `தேதி: ${p.date} (${p.varam.ta}) | இடம்: ${p.locationName}`, hasTamilFont);
    writeLine(doc, `தமிழ் நாட்காட்டி: ${p.tamilYear.ta} • ${p.tamilMonth.ta} ${p.tamilDay} | பக்ஷம்: ${p.paksham}`, hasTamilFont);
    writeLine(doc, `திதி: ${p.tithi.name} (${p.tithi.percentElapsed}%) | நட்சத்திரம்: ${p.nakshatram.tamilName} பாதம் ${p.nakshatram.pada}`, hasTamilFont);
    writeLine(doc, `யோகம்: ${p.yogam.name} | கரணம்: ${p.karanam.name}`, hasTamilFont);
    writeLine(doc, `சூரிய உதயம்/அஸ்தமனம்: ${p.sunrise} / ${p.sunset} | இராகு காலம்: ${p.rahuKalam} | எமகண்டம்: ${p.yamagandam}`, hasTamilFont);
  } else {
    writeLine(doc, `Date: ${p.date} (${p.varam.en} / ${p.varam.ta}) | Location: ${p.locationName}`, hasTamilFont);
    writeLine(doc, `Tamil Calendar: ${p.tamilYear.en} (${p.tamilYear.ta}) • ${p.tamilMonth.en} ${p.tamilDay} | Paksham: ${p.paksham}`, hasTamilFont);
    writeLine(doc, `Tithi: ${p.tithi.name} (${p.tithi.percentElapsed}% elapsed) | Nakshatram: ${p.nakshatram.name} (${p.nakshatram.tamilName}) Pada ${p.nakshatram.pada}`, hasTamilFont);
    writeLine(doc, `Yogam: ${p.yogam.name} | Karanam: ${p.karanam.name}`, hasTamilFont);
    writeLine(doc, `Sunrise/Sunset: ${p.sunrise} / ${p.sunset} | Rahu Kalam: ${p.rahuKalam} | Yamagandam: ${p.yamagandam}`, hasTamilFont);
  }

  writeSectionHeading(doc, isTa ? 'கிரக நிலைகள்' : 'Planetary Positions', hasTamilFont);
  for (const pl of p.planetaryPositions) {
    if (doc.y > 745) doc.addPage();
    writeLine(
      doc,
      isTa
        ? `${TAMIL_PLANETS_PDF[pl.planet] || pl.planet} | ${pl.signTamil} | ${pl.degreeFormatted} | ${toTamilNakPdf(pl.nakshatra)} (பாதம் ${pl.pada})`
        : `${pl.planet.padEnd(9)} | ${pl.signName} (${pl.signTamil}) | ${pl.degreeFormatted} | ${pl.nakshatra} (${pl.pada})`,
      hasTamilFont,
      { size: 8.5 }
    );
  }

  writeSectionHeading(doc, isTa ? 'வாக்கியம் மற்றும் திருக்கணிதம் வேறுபாட்டு அறிக்கை' : 'Vakya vs Drik Discrepancy Report', hasTamilFont);
  for (const d of p.discrepancyReport) {
    if (doc.y > 745) doc.addPage();
    writeLine(
      doc,
      isTa
        ? `${d.metric}: வாக்கியம்=${d.vakyaValue} | திருக்கணிதம்=${d.drikValue} (${d.note})`
        : `${d.metric}: Vakya=${d.vakyaValue} | Drik=${d.drikValue} (${d.note})`,
      hasTamilFont,
      { size: 8.5 }
    );
  }

  return finalizeWithPageNumbers(doc, hasTamilFont);
}
