import { describe, expect, it } from 'vitest';
import { calculatePanchangam } from './panchangamService.js';
import { generateJathagam } from './jathagamService.js';
import { evaluateMarriageMatching } from './marriageService.js';
import { generatePredictions } from './predictionService.js';
import { calculateNumerology, calculatePrasannam, evaluateVastu, findMuhurthamDates } from './specializedService.js';

const CHENNAI = {
  locationName: 'Chennai, India',
  latitude: 13.0827,
  longitude: 80.2707,
  timezone: 'Asia/Kolkata',
};

describe('Vakya Panchangam & Drik Ganitha Engines', () => {
  it('computes Vakya Panchangam as primary method with Tamil calendar & discrepancy report', () => {
    const vakya = calculatePanchangam({
      date: '2026-12-01',
      ...CHENNAI,
      method: 'VAKYA',
    });

    expect(vakya.calculationMethod).toBe('VAKYA');
    expect(vakya.traditionLabel).toContain('Vakya Panchangam');
    expect(vakya.tamilYear.en).toBe('Parabhava');
    expect(vakya.tamilMonth.en).toBe('Karthigai');
    expect(vakya.planetaryPositions).toHaveLength(9);
    expect(vakya.discrepancyReport.length).toBeGreaterThanOrEqual(4);
    expect(vakya.sunrise).not.toBe('—');
  });

  it('keeps Vakya and Drik engines distinct and never silently substitutes Drik for Vakya', () => {
    const vakya = calculatePanchangam({ date: '2026-04-14', ...CHENNAI, method: 'VAKYA' });
    const drik = calculatePanchangam({ date: '2026-04-14', ...CHENNAI, method: 'DRIK' });

    expect(vakya.calculationMethod).toBe('VAKYA');
    expect(drik.calculationMethod).toBe('DRIK');
    expect(vakya.ayanamsaDeg).not.toBe(drik.ayanamsaDeg);
    const vSun = vakya.planetaryPositions.find((p) => p.planet === 'Sun')!;
    const dSun = drik.planetaryPositions.find((p) => p.planet === 'Sun')!;
    expect(vSun.siderealLongitude).not.toBe(dSun.siderealLongitude);
  });
});

describe('Jathagam Engine', () => {
  it('generates D1-D60 divisional charts, 12 houses, 9 planets, Dasha/Bhukti/Antara, Ashtakavarga & Shadbala', () => {
    const chart = generateJathagam({
      name: 'Arjun Karthik',
      gender: 'Male',
      birthDate: '1995-08-18',
      birthTime: '06:45:00',
      birthPlace: 'Chennai, India',
      latitude: 13.0827,
      longitude: 80.2707,
      timezone: 'Asia/Kolkata',
      calculationMethod: 'VAKYA',
    });

    expect(chart.planets).toHaveLength(9);
    expect(chart.houses).toHaveLength(12);
    expect(Object.keys(chart.divisionalCharts)).toContain('D1');
    expect(Object.keys(chart.divisionalCharts)).toContain('D9');
    expect(Object.keys(chart.divisionalCharts)).toContain('D60');
    expect(chart.dashas).toHaveLength(9);
    expect(chart.dashas[0].bhuktis).toHaveLength(9);
    expect(chart.dashas[0].bhuktis[0].antaras).toHaveLength(9);
    expect(chart.ashtakavarga.sarvashtakavarga).toHaveLength(12);
    expect(chart.shadbala.length).toBeGreaterThanOrEqual(7);
  });
});

describe('Marriage Matching & Prediction Engines', () => {
  it('evaluates 10 Poruthams, Kuja Dosha, 7th House, and does not reduce suitability to a single percentage', () => {
    const match = evaluateMarriageMatching(
      {
        name: 'Divya',
        birthDate: '1997-05-12',
        birthTime: '09:15:00',
        birthPlace: 'Madurai, India',
        latitude: 9.9252,
        longitude: 78.1198,
        timezone: 'Asia/Kolkata',
        calculationMethod: 'VAKYA',
      },
      {
        name: 'Karthik',
        birthDate: '1995-08-18',
        birthTime: '06:45:00',
        birthPlace: 'Chennai, India',
        latitude: 13.0827,
        longitude: 80.2707,
        timezone: 'Asia/Kolkata',
        calculationMethod: 'VAKYA',
      }
    );

    expect(match.poruthams).toHaveLength(10);
    expect(['UTHAMAM', 'MADHYAMAM', 'NEEDS_REVIEW', 'ADHAMAM']).toContain(match.overallVerdict);
    expect(match.criticalChecks.rajju).toBeTruthy();
    expect(match.criticalChecks.vedhai).toBeTruthy();
    expect(match.disclaimer).toContain('one dimension');
  });

  it('generates 12-category predictions with supporting factors & conflicting indications', () => {
    const chart = generateJathagam({
      name: 'Test Native',
      birthDate: '1992-01-15',
      birthTime: '14:30:00',
      birthPlace: 'Chennai, India',
      latitude: 13.0827,
      longitude: 80.2707,
      timezone: 'Asia/Kolkata',
      calculationMethod: 'VAKYA',
    });
    const preds = generatePredictions(chart, '2026-12-01');
    expect(preds).toHaveLength(12);
    expect(preds[0].supportingFactors.length).toBeGreaterThan(0);
    expect(preds[0].conflictingIndications.length).toBeGreaterThan(0);
  });
});

describe('Specialized Engines (Numerology, Vastu, Prasannam, Muhurtham)', () => {
  it('computes Numerology, Vastu, Prasannam, and Muhurtham dates', () => {
    const num = calculateNumerology('Thiruvalluvar', '1990-05-14');
    expect(num.birthNumber).toBe(5);

    const vastu = evaluateVastu('East', 'Square', 'East', 'South-East', 'South-West');
    expect(vastu.auspiciousCount).toBe(4);

    const pras = calculatePrasannam({
      question: 'Will the new venture succeed?',
      arudhaNumber: 27,
      latitude: 13.0827,
      longitude: 80.2707,
      timezone: 'Asia/Kolkata',
      method: 'VAKYA',
    });
    expect(pras.arudhaHouseFromUdaya).toBeGreaterThanOrEqual(1);
    expect(pras.arudhaHouseFromUdaya).toBeLessThanOrEqual(12);

    const muhurthams = findMuhurthamDates('2026-12-01', 30, 'Marriage', CHENNAI, 'VAKYA');
    expect(muhurthams.length).toBeGreaterThan(0);
  });
});
