import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { RASIS } from '../engines/constants.js';
import { JathagamResult } from '../engines/jathagamService.js';
import { MarriageMatchingResult } from '../engines/marriageService.js';
import { PanchangamResult } from '../engines/panchangamService.js';
import { generateJathagamPdfKit, generateMarriagePdfKit, generatePanchangamPdfKit } from './pdfKitFallback.js';

export type PdfLanguage = 'ta' | 'en' | 'tanglish' | 'bilingual';

function shouldUseLowMemoryPdf(): boolean {
  return process.env.PDF_ENGINE === 'pdfkit' || !findBrowserExecutable();
}

function findBrowserExecutable(): string | undefined {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean) as string[];

  return candidates.find((p) => fs.existsSync(p));
}

function getThiruvalluvarBase64(): string {
  const imgPath = path.resolve(process.cwd(), 'assets', 'thiruvalluvar-portrait.jpg');
  if (fs.existsSync(imgPath)) {
    return `data:image/jpeg;base64,${fs.readFileSync(imgPath).toString('base64')}`;
  }
  return '';
}

/**
 * Generates a South Indian Rasi/Navamsa SVG Chart (4x4 grid, outer 12 boxes, center title)
 */
function renderSouthIndianSvg(
  title: string,
  entries: Array<{ planet: string; signIndex: number }>,
  lagnaSignIndex?: number
): string {
  // South Indian fixed sign grid:
  // Row 0: Pisces(11), Aries(0), Taurus(1), Gemini(2)
  // Row 1: Aquarius(10), [center], [center], Cancer(3)
  // Row 2: Capricorn(9), [center], [center], Leo(4)
  // Row 3: Sagittarius(8), Scorpio(7), Libra(6), Virgo(5)
  const cells: Array<{ sign: number; r: number; c: number }> = [
    { sign: 11, r: 0, c: 0 }, { sign: 0, r: 0, c: 1 }, { sign: 1, r: 0, c: 2 }, { sign: 2, r: 0, c: 3 },
    { sign: 10, r: 1, c: 0 }, { sign: 3, r: 1, c: 3 },
    { sign: 9, r: 2, c: 0 },  { sign: 4, r: 2, c: 3 },
    { sign: 8, r: 3, c: 0 },  { sign: 7, r: 3, c: 1 }, { sign: 6, r: 3, c: 2 }, { sign: 5, r: 3, c: 3 },
  ];

  const shortMap: Record<string, string> = {
    Sun: 'Su/சூ', Moon: 'Mo/சந்', Mars: 'Ma/செ', Mercury: 'Me/பு',
    Jupiter: 'Ju/கு', Venus: 'Ve/சு', Saturn: 'Sa/சனி', Rahu: 'Ra/ரா', Ketu: 'Ke/கே', Lagna: 'Lag/ல',
  };

  const w = 320;
  const cell = w / 4;

  const rects = cells
    .map(({ sign, r, c }) => {
      const x = c * cell;
      const y = r * cell;
      const isLagna = lagnaSignIndex === sign;
      const items = entries
        .filter((e) => e.signIndex === sign)
        .map((e) => shortMap[e.planet] || e.planet.slice(0, 3));

      return `
        <rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${isLagna ? '#FFF8E1' : '#FFFFFF'}" stroke="#8B6B23" stroke-width="1.2"/>
        <text x="${x + 4}" y="${y + 12}" font-size="8" fill="#7A6228">${RASIS[sign].tamilName}</text>
        ${items
          .map(
            (txt, idx) =>
              `<text x="${x + 6}" y="${y + 25 + idx * 11}" font-size="9.5" font-weight="600" fill="#0F172A">${txt}</text>`
          )
          .join('')}
      `;
    })
    .join('');

  return `
    <svg width="${w}" height="${w}" viewBox="0 0 ${w} ${w}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${w}" height="${w}" fill="#FBF8F1" stroke="#8B6B23" stroke-width="2"/>
      ${rects}
      <rect x="${cell}" y="${cell}" width="${cell * 2}" height="${cell * 2}" fill="#FBF8F1" stroke="#8B6B23" stroke-width="1.2"/>
      <text x="${w / 2}" y="${w / 2 - 6}" text-anchor="middle" font-size="13" font-weight="700" fill="#0A0F1E">${title}</text>
      <text x="${w / 2}" y="${w / 2 + 12}" text-anchor="middle" font-size="9" fill="#8B6B23">VAKYA ASTRO PRO</text>
    </svg>
  `;
}

function wrapHtmlShell(title: string, bodyHtml: string, language: PdfLanguage): string {
  const portrait = getThiruvalluvarBase64();
  const generatedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  return `<!DOCTYPE html>
  <html lang="${language === 'ta' ? 'ta' : 'en'}">
  <head>
    <meta charset="UTF-8"/>
    <style>
      @page {
        size: A4;
        margin: 16mm 14mm 18mm 14mm;
      }
      body {
        font-family: 'Nirmala UI', 'Noto Sans Tamil', 'Segoe UI', sans-serif;
        color: #111827;
        font-size: 11px;
        line-height: 1.45;
        position: relative;
      }
      .watermark {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        opacity: 0.055;
        width: 340px;
        z-index: -1;
        pointer-events: none;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 2px solid #B8860B;
        padding-bottom: 10px;
        margin-bottom: 14px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .brand img {
        width: 52px;
        height: 52px;
        border-radius: 50%;
        border: 2px solid #D4AF37;
        object-fit: cover;
      }
      .brand h1 {
        margin: 0;
        font-size: 18px;
        color: #0A0F1E;
        letter-spacing: 0.8px;
      }
      .brand p {
        margin: 2px 0 0 0;
        font-size: 9.5px;
        color: #8B6B23;
      }
      .meta {
        text-align: right;
        font-size: 9.5px;
        color: #4B5563;
      }
      h2 {
        font-size: 13px;
        color: #0A0F1E;
        border-left: 3px solid #D4AF37;
        padding-left: 8px;
        margin: 14px 0 8px 0;
        background: #FBF8F1;
        padding-top: 3px;
        padding-bottom: 3px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 10px;
      }
      th, td {
        border: 1px solid #D6C7A1;
        padding: 5px 7px;
        text-align: left;
        font-size: 10px;
      }
      th {
        background: #0A0F1E;
        color: #FBF8F1;
        font-weight: 600;
      }
      tr:nth-child(even) td {
        background: #FAF7F0;
      }
      .charts-row {
        display: flex;
        justify-content: space-around;
        gap: 16px;
        margin: 12px 0;
      }
      .badge {
        display: inline-block;
        padding: 2px 6px;
        border-radius: 4px;
        background: #FEF3C7;
        color: #92400E;
        font-weight: 600;
        font-size: 9px;
      }
      .footer-note {
        margin-top: 16px;
        font-size: 9px;
        color: #6B7280;
        border-top: 1px solid #E5E7EB;
        padding-top: 6px;
      }
    </style>
  </head>
  <body>
    ${portrait ? `<img src="${portrait}" class="watermark" alt="Thiruvalluvar Watermark"/>` : ''}
    <div class="header">
      <div class="brand">
        ${portrait ? `<img src="${portrait}" alt="Thiruvalluvar"/>` : ''}
        <div>
          <h1>VAKYA ASTRO – PROFESSIONAL EDITION</h1>
          <p>Ancient Wisdom. Intelligent Astrology. | ${title}</p>
        </div>
      </div>
      <div class="meta">
        <div>Generated: ${generatedAt}</div>
        <div>Format: A4 (${language.toUpperCase()})</div>
      </div>
    </div>
    ${bodyHtml}
    <div class="footer-note">
      VAKYA ASTRO Professional Edition • Traditional Vedic & Tamil Vakya Panchangam Software • Astrological interpretations are traditional guidance, not deterministic guarantees.
    </div>
  </body>
  </html>`;
}

export async function renderHtmlToPdfBuffer(html: string): Promise<Buffer> {
  const executablePath = findBrowserExecutable();
  if (!executablePath) {
    throw new Error('No Chromium/Edge executable found for PDF rendering. Set CHROME_PATH in .env.');
  }

  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-zygote'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdfUint8 = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="font-size:8px;width:100%;text-align:center;color:#6b7280;padding:0 14mm;">VAKYA ASTRO – Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
      margin: { top: '14mm', bottom: '16mm', left: '12mm', right: '12mm' },
    });
    return Buffer.from(pdfUint8);
  } finally {
    await browser.close();
  }
}

function getPdfLabels(lang: PdfLanguage) {
  if (lang === 'ta') {
    return {
      jathagamTitle: 'ஜாதக அறிக்கை',
      birthDetails: 'பிறப்பு விவரங்கள்',
      planets: 'கிரக நிலைகள்',
      dasha: 'விம்சோத்தரி தசா புக்தி',
      yogas: 'யோகம் மற்றும் தோஷம்',
      marriageTitle: 'திருமணப் பொருத்த அறிக்கை',
      coupleSummary: 'மணமக்கள் விவரம்',
      tenPorutham: 'தச பொருத்த ஆய்வு',
      kujaHarmony: 'செவ்வாய் தோஷம் மற்றும் கிரக அமைப்பு',
      panchangamTitle: 'தினசரி பஞ்சாங்க அறிக்கை',
      panchangamSummary: 'பஞ்சாங்க சுருக்கம்',
      discrepancy: 'வாக்கியம் மற்றும் திருக்கணிதம் வேறுபாடு',
    };
  }
  if (lang === 'tanglish') {
    return {
      jathagamTitle: 'Jathaga Arikkai',
      birthDetails: 'Pirandha Vivarangal',
      planets: 'Graha Nilaigal',
      dasha: 'Vimshottari Dasha Bhukti',
      yogas: 'Yogam & Dosham',
      marriageTitle: 'Thirumana Porutha Arikkai',
      coupleSummary: 'Manamakkal Vivaram',
      tenPorutham: '10 Porutha Aayvu',
      kujaHarmony: 'Sevvai Dosham & Graha Porutham',
      panchangamTitle: 'Dhinachari Panchangam Arikkai',
      panchangamSummary: 'Panchangam Surukkam',
      discrepancy: 'Vakya & Drik Verubaadu Arikkai',
    };
  }
  if (lang === 'en') {
    return {
      jathagamTitle: 'Vedic Horoscope Report',
      birthDetails: 'Native & Birth Details',
      planets: 'Planetary Positions',
      dasha: 'Vimshottari Maha Dasha',
      yogas: 'Yogas & Doshas',
      marriageTitle: 'Marriage Compatibility Report',
      coupleSummary: 'Bride & Groom Summary',
      tenPorutham: '10 Porutham Analysis',
      kujaHarmony: 'Kuja Dosham & Planetary Harmony',
      panchangamTitle: 'Daily Panchangam Report',
      panchangamSummary: 'Panchangam Summary',
      discrepancy: 'Vakya vs Drik Discrepancy Report',
    };
  }
  return {
    jathagamTitle: 'Vedic Horoscope Report (ஜாதக அறிக்கை)',
    birthDetails: 'Native & Birth Details (பிறப்பு விவரங்கள்)',
    planets: 'Planetary Positions (கிரக நிலைகள்)',
    dasha: 'Vimshottari Maha Dasha (விம்சோத்தரி தசா புக்தி)',
    yogas: 'Yogas & Doshas (யோகம் & தோஷம்)',
    marriageTitle: 'Thirumana Porutham Report (திருமணப் பொருத்த அறிக்கை)',
    coupleSummary: 'Bride & Groom Summary (மணமக்கள் விவரம்)',
    tenPorutham: '10 Porutham Analysis (தச பொருத்தம்)',
    kujaHarmony: 'Kuja Dosham & Planetary Harmony',
    panchangamTitle: 'Daily Panchangam (தினசரி பஞ்சாங்கம்)',
    panchangamSummary: 'Panchangam Summary',
    discrepancy: 'Vakya vs Drik Discrepancy Report',
  };
}

export async function generateJathagamPdf(chart: JathagamResult, language: PdfLanguage): Promise<{ buffer: Buffer; fileName: string }> {
  const L = getPdfLabels(language);
  const rasiEntries = [
    { planet: 'Lagna', signIndex: chart.lagna.signIndex },
    ...chart.planets.map((p) => ({ planet: p.planet, signIndex: p.signIndex })),
  ];
  const d9Entries = chart.divisionalCharts['D9'] || [];

  const title = L.jathagamTitle;
  const body = `
    <h2>${L.birthDetails}</h2>
    <table>
      <tr>
        <th>Name / பெயர்</th><td>${chart.input.name}</td>
        <th>Calculation Method</th><td><span class="badge">${chart.calculationMethod} (${chart.ayanamsa} ${chart.ayanamsaDeg}°)</span></td>
      </tr>
      <tr>
        <th>Date & Time</th><td>${chart.input.birthDate} • ${chart.input.birthTime}</td>
        <th>Place / இடம்</th><td>${chart.input.birthPlace} (${chart.input.latitude.toFixed(2)}, ${chart.input.longitude.toFixed(2)})</td>
      </tr>
      <tr>
        <th>Tamil Date / தமிழ் தேதி</th><td>${chart.panchangamAtBirth.tamilYear} • ${chart.panchangamAtBirth.tamilMonth} ${chart.panchangamAtBirth.tamilDay}</td>
        <th>Nakshatra / நட்சத்திரம்</th><td>${chart.panchangamAtBirth.nakshatra} (Pada ${chart.panchangamAtBirth.nakshatraPada})</td>
      </tr>
      <tr>
        <th>Lagna / லக்னம்</th><td>${chart.lagna.signName} (${chart.lagna.signTamil}) • ${chart.lagna.degreeFormatted}</td>
        <th>Rasi / ராசி</th><td>${chart.moonSign.name} (${chart.moonSign.tamilName})</td>
      </tr>
    </table>

    <div class="charts-row">
      ${renderSouthIndianSvg('RASI (D1 / ராசி)', rasiEntries, chart.lagna.signIndex)}
      ${renderSouthIndianSvg('NAVAMSA (D9 / நவாம்சம்)', d9Entries, d9Entries.find((x) => x.planet === 'Lagna')?.signIndex)}
    </div>

    <h2>${L.planets}</h2>
    <table>
      <thead>
        <tr>
          <th>Planet</th><th>Rasi / ராசி</th><th>Degree</th><th>House</th><th>Nakshatra (Pada)</th><th>Dignity</th><th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${chart.planets
          .map(
            (p) => `
          <tr>
            <td><strong>${p.planet}</strong></td>
            <td>${p.signName} (${p.signTamil})</td>
            <td>${p.degreeFormatted}</td>
            <td>H${p.houseNumber}</td>
            <td>${p.nakshatra} (${p.pada})</td>
            <td>${p.dignity}</td>
            <td>${p.isRetrograde ? 'Retro (வக்ரம்) ' : ''}${p.isCombust ? 'Combust (அஸ்தங்கம்)' : !p.isRetrograde ? 'Direct' : ''}</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h2>${L.dasha}</h2>
    <table>
      <thead><tr><th>Maha Dasha</th><th>Tamil</th><th>Duration (Yrs)</th><th>Start Date</th><th>End Date</th></tr></thead>
      <tbody>
        ${chart.dashas
          .map(
            (d) => `
          <tr>
            <td><strong>${d.planet}</strong></td><td>${d.tamilName}</td><td>${d.years}</td><td>${d.startDate}</td><td>${d.endDate}</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h2>${L.yogas}</h2>
    <table>
      <thead><tr><th>Name</th><th>Status</th><th>Details</th></tr></thead>
      <tbody>
        ${chart.yogas.map((y) => `<tr><td>${y.name}</td><td>${y.present ? y.strength : 'Not Formed'}</td><td>${y.description}</td></tr>`).join('')}
        ${chart.doshas.map((d) => `<tr><td>${d.name}</td><td>${d.present ? d.severity : 'None'}</td><td>${d.description}</td></tr>`).join('')}
      </tbody>
    </table>
  `;

  const safeName = chart.input.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (shouldUseLowMemoryPdf()) {
    const buffer = await generateJathagamPdfKit(chart, language);
    return { buffer, fileName: `Jathagam_${safeName}_${language}_${Date.now()}.pdf` };
  }
  const html = wrapHtmlShell(title, body, language);
  const buffer = await renderHtmlToPdfBuffer(html);
  return { buffer, fileName: `Jathagam_${safeName}_${language}_${Date.now()}.pdf` };
}

export async function generateMarriagePdf(match: MarriageMatchingResult, language: PdfLanguage): Promise<{ buffer: Buffer; fileName: string }> {
  const L = getPdfLabels(language);
  const title = L.marriageTitle;
  const body = `
    <h2>${L.coupleSummary}</h2>
    <table>
      <tr>
        <th>Bride / மணமகள்</th><td>${match.brideChart.input.name} (${match.brideChart.panchangamAtBirth.nakshatra}, ${match.brideChart.moonSign.name})</td>
        <th>Groom / மணமகன்</th><td>${match.groomChart.input.name} (${match.groomChart.panchangamAtBirth.nakshatra}, ${match.groomChart.moonSign.name})</td>
      </tr>
      <tr>
        <th>Calculation Method</th><td><span class="badge">${match.calculationMethod}</span></td>
        <th>Traditional Verdict</th><td><strong>${match.overallVerdict}</strong> (${match.matchedCount}/10 Poruthams)</td>
      </tr>
    </table>

    <h2>10 Porutham Analysis (தச பொருத்தம்)</h2>
    <table>
      <thead><tr><th>Porutham</th><th>Result</th><th>Calculation</th><th>Explanation & Caveats</th></tr></thead>
      <tbody>
        ${match.poruthams
          .map(
            (p) => `
          <tr>
            <td><strong>${p.name}</strong><br/><span style="color:#6b7280">${p.tamilName}</span></td>
            <td><strong>${p.result}</strong>${p.isCritical ? ' (Critical)' : ''}</td>
            <td>${p.calculationDetails}</td>
            <td>${p.explanation}<br/><em>Caveat: ${p.caveats}</em></td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h2>Kuja Dosham & Planetary Harmony</h2>
    <table>
      <tr><th>Kuja / Sevvai Dosham</th><td><strong>${match.criticalChecks.kujaDosham.status}</strong> — ${match.criticalChecks.kujaDosham.details}</td></tr>
      <tr><th>7th House Analysis</th><td>${match.criticalChecks.seventhHouseAnalysis}</td></tr>
      <tr><th>Venus & Jupiter</th><td>${match.criticalChecks.venusJupiterAnalysis}</td></tr>
      <tr><th>Dasha Compatibility</th><td>${match.criticalChecks.dashaCompatibility}</td></tr>
    </table>
    <p style="font-size:10px;color:#4b5563;"><strong>Note:</strong> ${match.disclaimer}</p>
  `;

  if (shouldUseLowMemoryPdf()) {
    const buffer = await generateMarriagePdfKit(match, language);
    return { buffer, fileName: `Marriage_Matching_${language}_${Date.now()}.pdf` };
  }
  const html = wrapHtmlShell(title, body, language);
  const buffer = await renderHtmlToPdfBuffer(html);
  return { buffer, fileName: `Marriage_Matching_${language}_${Date.now()}.pdf` };
}

export async function generatePanchangamPdf(p: PanchangamResult, language: PdfLanguage): Promise<{ buffer: Buffer; fileName: string }> {
  const L = getPdfLabels(language);
  const title = `${L.panchangamTitle} – ${p.date}`;
  const body = `
    <h2>${L.panchangamSummary} (${p.traditionLabel})</h2>
    <table>
      <tr><th>Date</th><td>${p.date} (${p.varam.en} / ${p.varam.ta})</td><th>Location</th><td>${p.locationName}</td></tr>
      <tr><th>Tamil Calendar</th><td>${p.tamilYear.en} (${p.tamilYear.ta}) • ${p.tamilMonth.en} ${p.tamilDay}</td><th>Paksham</th><td>${p.paksham}</td></tr>
      <tr><th>Tithi</th><td>${p.tithi.name} (${p.tithi.percentElapsed}% elapsed)</td><th>Nakshatram</th><td>${p.nakshatram.name} (${p.nakshatram.tamilName}) Pada ${p.nakshatram.pada}</td></tr>
      <tr><th>Yogam</th><td>${p.yogam.name}</td><th>Karanam</th><td>${p.karanam.name}</td></tr>
      <tr><th>Sunrise / Sunset</th><td>${p.sunrise} / ${p.sunset}</td><th>Moonrise / Moonset</th><td>${p.moonrise} / ${p.moonset}</td></tr>
      <tr><th>Rahu Kalam</th><td>${p.rahuKalam}</td><th>Yamagandam</th><td>${p.yamagandam}</td></tr>
      <tr><th>Kuligai</th><td>${p.kuligai}</td><th>Abhijit Muhurtham</th><td>${p.abhijitMuhurtham}</td></tr>
    </table>

    <h2>${L.planets}</h2>
    <table>
      <thead><tr><th>Planet</th><th>Rasi</th><th>Degree</th><th>Nakshatra</th></tr></thead>
      <tbody>
        ${p.planetaryPositions.map((pl) => `<tr><td>${pl.planet}</td><td>${pl.signName} (${pl.signTamil})</td><td>${pl.degreeFormatted}</td><td>${pl.nakshatra} (${pl.pada})</td></tr>`).join('')}
      </tbody>
    </table>

    <h2>Vakya vs Drik Discrepancy Report</h2>
    <table>
      <thead><tr><th>Metric</th><th>Vakya</th><th>Drik</th><th>Note</th></tr></thead>
      <tbody>
        ${p.discrepancyReport.map((d) => `<tr><td>${d.metric}</td><td>${d.vakyaValue}</td><td>${d.drikValue}</td><td>${d.note}</td></tr>`).join('')}
      </tbody>
    </table>
  `;

  if (shouldUseLowMemoryPdf()) {
    const buffer = await generatePanchangamPdfKit(p, language);
    return { buffer, fileName: `Panchangam_${p.date}_${p.calculationMethod}_${language}_${Date.now()}.pdf` };
  }
  const html = wrapHtmlShell(title, body, language);
  const buffer = await renderHtmlToPdfBuffer(html);
  return { buffer, fileName: `Panchangam_${p.date}_${p.calculationMethod}_${language}_${Date.now()}.pdf` };
}
