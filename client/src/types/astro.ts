export type CalculationMethod = 'VAKYA' | 'DRIK';
export type AyanamsaType = 'LAHIRI' | 'VAKYA_TRADITIONAL' | 'RAMAN' | 'KP';
export type AppLanguage = 'ta' | 'en' | 'tanglish';
export type PdfLanguage = 'ta' | 'en' | 'tanglish' | 'bilingual';

export type ModuleKey =
  | 'dashboard'
  | 'panchangam'
  | 'jathagam'
  | 'marriage'
  | 'predictions'
  | 'dasha'
  | 'transit'
  | 'muhurtham'
  | 'prasannam'
  | 'ashtakavarga'
  | 'yoga-dosha'
  | 'numerology'
  | 'vastu'
  | 'chat'
  | 'reports'
  | 'customers'
  | 'settings';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role:
    | 'OWNER'
    | 'SUPER_ADMIN'
    | 'ADMIN'
    | 'ADMINISTRATOR'
    | 'SENIOR_ASTROLOGER'
    | 'ASTROLOGER'
    | 'OPERATOR'
    | 'ACCOUNTANT'
    | 'VIEWER';
  languagePref: AppLanguage;
  permissions: string[];
}

export interface LocationPreset {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface PanchangamData {
  date: string;
  locationName: string;
  latitude: number;
  longitude: number;
  timezone: string;
  calculationMethod: CalculationMethod;
  traditionLabel: string;
  ayanamsa: AyanamsaType;
  ayanamsaDeg: number;
  tamilYear: { en: string; ta: string };
  tamilMonth: { en: string; ta: string };
  tamilDay: number;
  paksham: string;
  varam: { en: string; ta: string; lord: string };
  tithi: { index: number; name: string; percentElapsed: number };
  nakshatram: { index: number; name: string; tamilName: string; pada: number; lord: string; percentElapsed: number };
  yogam: { index: number; name: string };
  karanam: { index: number; name: string };
  moonSign: { index: number; name: string; tamilName: string };
  sunSign: { index: number; name: string; tamilName: string };
  chandrashtamam: { rasiName: string; tamilName: string; nakshatras: string[] };
  sunrise: string;
  sunset: string;
  moonrise: string;
  moonset: string;
  rahuKalam: string;
  yamagandam: string;
  kuligai: string;
  abhijitMuhurtham: string;
  durmuhurtham: string;
  amritaKalam: string;
  observances: string[];
  planetaryPositions: Array<{
    planet: string;
    siderealLongitude: number;
    signName: string;
    signTamil: string;
    degreeFormatted: string;
    nakshatra: string;
    pada: number;
    isRetrograde: boolean;
    isCombust: boolean;
  }>;
  timeline: Array<{
    label: string;
    start: string;
    end: string;
    startHour: number;
    endHour: number;
    quality: 'auspicious' | 'inauspicious' | 'neutral';
    description: string;
  }>;
  discrepancyReport: Array<{
    metric: string;
    vakyaValue: string;
    drikValue: string;
    deltaDegrees?: number;
    note: string;
  }>;
}

export interface JathagamData {
  input: {
    name: string;
    gender?: string;
    birthDate: string;
    birthTime: string;
    birthTimeUnknown?: boolean;
    birthPlace: string;
    latitude: number;
    longitude: number;
    timezone: string;
    calculationMethod: CalculationMethod;
  };
  birthTimeUnknown?: boolean;
  limitationsNote?: string;
  calculationMethod: CalculationMethod;
  ayanamsa: AyanamsaType;
  ayanamsaDeg: number;
  panchangamAtBirth: {
    tamilYear: string;
    tamilMonth: string;
    tamilDay: number;
    tithi: string;
    nakshatra: string;
    nakshatraPada: number;
    yogam: string;
    karanam: string;
    varam: string;
  };
  lagna: {
    signIndex: number;
    signName: string;
    signTamil: string;
    degreeInSign: number;
    degreeFormatted: string;
    nakshatra: string;
    pada: number;
  };
  moonSign: { index: number; name: string; tamilName: string };
  sunSign: { index: number; name: string; tamilName: string };
  planets: Array<{
    planet: string;
    longitude: number;
    signIndex: number;
    signName: string;
    signTamil: string;
    degreeInSign: number;
    degreeFormatted: string;
    houseNumber: number;
    nakshatra: string;
    nakshatraTamil: string;
    pada: number;
    isRetrograde: boolean;
    isCombust: boolean;
    dignity: string;
    aspectsHouses: number[];
    shadbalaRupas: number;
  }>;
  houses: Array<{
    houseNumber: number;
    signIndex: number;
    signName: string;
    signTamil: string;
    lord: string;
    lordHouse: number;
    occupants: string[];
    analysis: string;
  }>;
  divisionalCharts: Record<string, Array<{ planet: string; signIndex: number; signName: string }>>;
  yogas: Array<{ name: string; present: boolean; description: string; strength: string }>;
  doshas: Array<{ name: string; present: boolean; severity: string; description: string }>;
  dashas: Array<{
    planet: string;
    tamilName: string;
    years: number;
    startDate: string;
    endDate: string;
    bhuktis: Array<{
      planet: string;
      startDate: string;
      endDate: string;
      antaras: Array<{ planet: string; startDate: string; endDate: string }>;
    }>;
  }>;
  ashtakavarga: {
    sarvashtakavarga: number[];
    bhinnashtakavarga: Record<string, number[]>;
  };
  shadbala: Array<{
    planet: string;
    sthana: number;
    dig: number;
    kala: number;
    chesta: number;
    naisargika: number;
    drik: number;
    totalRupas: number;
    requiredRupas: number;
    isStrong: boolean;
  }>;
}
