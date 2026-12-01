export type CalculationMethod = 'VAKYA' | 'DRIK';
export type AyanamsaType = 'LAHIRI' | 'VAKYA_TRADITIONAL' | 'RAMAN' | 'KP';

export interface RasiInfo {
  index: number;
  name: string;
  tamilName: string;
  lord: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  quality: 'Movable' | 'Fixed' | 'Dual';
}

export const RASIS: RasiInfo[] = [
  { index: 0, name: 'Mesha (Aries)', tamilName: 'மேஷம்', lord: 'Mars', element: 'Fire', quality: 'Movable' },
  { index: 1, name: 'Rishabha (Taurus)', tamilName: 'ரிஷபம்', lord: 'Venus', element: 'Earth', quality: 'Fixed' },
  { index: 2, name: 'Mithuna (Gemini)', tamilName: 'மிதுனம்', lord: 'Mercury', element: 'Air', quality: 'Dual' },
  { index: 3, name: 'Kataka (Cancer)', tamilName: 'கடகம்', lord: 'Moon', element: 'Water', quality: 'Movable' },
  { index: 4, name: 'Simha (Leo)', tamilName: 'சிம்மம்', lord: 'Sun', element: 'Fire', quality: 'Fixed' },
  { index: 5, name: 'Kanya (Virgo)', tamilName: 'கன்னி', lord: 'Mercury', element: 'Earth', quality: 'Dual' },
  { index: 6, name: 'Thula (Libra)', tamilName: 'துலாம்', lord: 'Venus', element: 'Air', quality: 'Movable' },
  { index: 7, name: 'Vrischika (Scorpio)', tamilName: 'விருச்சிகம்', lord: 'Mars', element: 'Water', quality: 'Fixed' },
  { index: 8, name: 'Dhanus (Sagittarius)', tamilName: 'தனுசு', lord: 'Jupiter', element: 'Fire', quality: 'Dual' },
  { index: 9, name: 'Makara (Capricorn)', tamilName: 'மகரம்', lord: 'Saturn', element: 'Earth', quality: 'Movable' },
  { index: 10, name: 'Kumbha (Aquarius)', tamilName: 'கும்பம்', lord: 'Saturn', element: 'Air', quality: 'Fixed' },
  { index: 11, name: 'Meena (Pisces)', tamilName: 'மீனம்', lord: 'Jupiter', element: 'Water', quality: 'Dual' },
];

export interface NakshatraInfo {
  index: number;
  name: string;
  tamilName: string;
  lord: string;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  yoni: string;
  yoniGender: 'Male' | 'Female';
  rajju: 'Sira' | 'Kantha' | 'Udara' | 'Kati' | 'Pada';
  nadi: 'Aadi' | 'Madhya' | 'Antya';
}

export const NAKSHATRAS: NakshatraInfo[] = [
  { index: 0, name: 'Ashwini', tamilName: 'அஸ்வினி', lord: 'Ketu', gana: 'Deva', yoni: 'Horse', yoniGender: 'Male', rajju: 'Pada', nadi: 'Aadi' },
  { index: 1, name: 'Bharani', tamilName: 'பரணி', lord: 'Venus', gana: 'Manushya', yoni: 'Elephant', yoniGender: 'Male', rajju: 'Kati', nadi: 'Madhya' },
  { index: 2, name: 'Krittika', tamilName: 'கார்த்திகை', lord: 'Sun', gana: 'Rakshasa', yoni: 'Sheep', yoniGender: 'Female', rajju: 'Udara', nadi: 'Antya' },
  { index: 3, name: 'Rohini', tamilName: 'ரோகிணி', lord: 'Moon', gana: 'Manushya', yoni: 'Serpent', yoniGender: 'Male', rajju: 'Kantha', nadi: 'Antya' },
  { index: 4, name: 'Mrigashira', tamilName: 'மிருகசீரிஷம்', lord: 'Mars', gana: 'Deva', yoni: 'Serpent', yoniGender: 'Female', rajju: 'Sira', nadi: 'Madhya' },
  { index: 5, name: 'Ardra', tamilName: 'திருவாதிரை', lord: 'Rahu', gana: 'Manushya', yoni: 'Dog', yoniGender: 'Female', rajju: 'Kantha', nadi: 'Aadi' },
  { index: 6, name: 'Punarvasu', tamilName: 'புனர்பூசம்', lord: 'Jupiter', gana: 'Deva', yoni: 'Cat', yoniGender: 'Female', rajju: 'Udara', nadi: 'Aadi' },
  { index: 7, name: 'Pushya', tamilName: 'பூசம்', lord: 'Saturn', gana: 'Deva', yoni: 'Sheep', yoniGender: 'Male', rajju: 'Kati', nadi: 'Madhya' },
  { index: 8, name: 'Ashlesha', tamilName: 'ஆயில்யம்', lord: 'Mercury', gana: 'Rakshasa', yoni: 'Cat', yoniGender: 'Male', rajju: 'Pada', nadi: 'Antya' },
  { index: 9, name: 'Magha', tamilName: 'மகம்', lord: 'Ketu', gana: 'Rakshasa', yoni: 'Rat', yoniGender: 'Male', rajju: 'Pada', nadi: 'Antya' },
  { index: 10, name: 'Purva Phalguni', tamilName: 'பூரம்', lord: 'Venus', gana: 'Manushya', yoni: 'Rat', yoniGender: 'Female', rajju: 'Kati', nadi: 'Madhya' },
  { index: 11, name: 'Uttara Phalguni', tamilName: 'உத்திரம்', lord: 'Sun', gana: 'Manushya', yoni: 'Cow', yoniGender: 'Male', rajju: 'Udara', nadi: 'Aadi' },
  { index: 12, name: 'Hasta', tamilName: 'ஹஸ்தம்', lord: 'Moon', gana: 'Deva', yoni: 'Buffalo', yoniGender: 'Female', rajju: 'Kantha', nadi: 'Aadi' },
  { index: 13, name: 'Chitra', tamilName: 'சித்திரை', lord: 'Mars', gana: 'Rakshasa', yoni: 'Tiger', yoniGender: 'Female', rajju: 'Sira', nadi: 'Madhya' },
  { index: 14, name: 'Swati', tamilName: 'சுவாதி', lord: 'Rahu', gana: 'Deva', yoni: 'Buffalo', yoniGender: 'Male', rajju: 'Kantha', nadi: 'Antya' },
  { index: 15, name: 'Vishakha', tamilName: 'விசாகம்', lord: 'Jupiter', gana: 'Rakshasa', yoni: 'Tiger', yoniGender: 'Male', rajju: 'Udara', nadi: 'Antya' },
  { index: 16, name: 'Anuradha', tamilName: 'அனுஷம்', lord: 'Saturn', gana: 'Deva', yoni: 'Deer', yoniGender: 'Female', rajju: 'Kati', nadi: 'Madhya' },
  { index: 17, name: 'Jyeshtha', tamilName: 'கேட்டை', lord: 'Mercury', gana: 'Rakshasa', yoni: 'Deer', yoniGender: 'Male', rajju: 'Pada', nadi: 'Aadi' },
  { index: 18, name: 'Mula', tamilName: 'மூலம்', lord: 'Ketu', gana: 'Rakshasa', yoni: 'Dog', yoniGender: 'Male', rajju: 'Pada', nadi: 'Aadi' },
  { index: 19, name: 'Purva Ashadha', tamilName: 'பூராடம்', lord: 'Venus', gana: 'Manushya', yoni: 'Monkey', yoniGender: 'Male', rajju: 'Kati', nadi: 'Madhya' },
  { index: 20, name: 'Uttara Ashadha', tamilName: 'உத்திராடம்', lord: 'Sun', gana: 'Manushya', yoni: 'Mongoose', yoniGender: 'Male', rajju: 'Udara', nadi: 'Antya' },
  { index: 21, name: 'Shravana', tamilName: 'திருவோணம்', lord: 'Moon', gana: 'Deva', yoni: 'Monkey', yoniGender: 'Female', rajju: 'Kantha', nadi: 'Antya' },
  { index: 22, name: 'Dhanishta', tamilName: 'அவிட்டம்', lord: 'Mars', gana: 'Rakshasa', yoni: 'Lion', yoniGender: 'Female', rajju: 'Sira', nadi: 'Madhya' },
  { index: 23, name: 'Shatabhisha', tamilName: 'சதயம்', lord: 'Rahu', gana: 'Rakshasa', yoni: 'Horse', yoniGender: 'Female', rajju: 'Kantha', nadi: 'Aadi' },
  { index: 24, name: 'Purva Bhadrapada', tamilName: 'பூரட்டாதி', lord: 'Jupiter', gana: 'Manushya', yoni: 'Lion', yoniGender: 'Male', rajju: 'Udara', nadi: 'Aadi' },
  { index: 25, name: 'Uttara Bhadrapada', tamilName: 'உத்திரட்டாதி', lord: 'Saturn', gana: 'Manushya', yoni: 'Cow', yoniGender: 'Female', rajju: 'Kati', nadi: 'Madhya' },
  { index: 26, name: 'Revati', tamilName: 'ரேவதி', lord: 'Mercury', gana: 'Deva', yoni: 'Elephant', yoniGender: 'Female', rajju: 'Pada', nadi: 'Antya' },
];

export const TAMIL_YEARS_60 = [
  { en: 'Prabhava', ta: 'பிரபவ' },
  { en: 'Vibhava', ta: 'விபவ' },
  { en: 'Shukla', ta: 'சுக்ல' },
  { en: 'Pramodoota', ta: 'பிரமோதூத' },
  { en: 'Prajothpatti', ta: 'பிரஜோத்பத்தி' },
  { en: 'Angirasa', ta: 'ஆங்கீரச' },
  { en: 'Shrimukha', ta: 'ஸ்ரீமுக' },
  { en: 'Bhava', ta: 'பவ' },
  { en: 'Yuva', ta: 'யுவ' },
  { en: 'Dhatu', ta: 'தாது' },
  { en: 'Eshwara', ta: 'ஈஸ்வர' },
  { en: 'Bahudhanya', ta: 'வெகுதான்ய' },
  { en: 'Pramathi', ta: 'பிரமாதி' },
  { en: 'Vikrama', ta: 'விக்ரம' },
  { en: 'Vrisha', ta: 'விஷு' },
  { en: 'Chitrabhanu', ta: 'சித்ரபானு' },
  { en: 'Svabhanu', ta: 'சுபானு' },
  { en: 'Tarana', ta: 'தாரண' },
  { en: 'Parthiva', ta: 'பார்த்திப' },
  { en: 'Vyaya', ta: 'வியய' },
  { en: 'Sarvajit', ta: 'சர்வஜித்' },
  { en: 'Sarvadhari', ta: 'சர்வதாரி' },
  { en: 'Virodhi', ta: 'விரோதி' },
  { en: 'Vikriti', ta: 'விக்ருதி' },
  { en: 'Khara', ta: 'கர' },
  { en: 'Nandana', ta: 'நந்தன' },
  { en: 'Vijaya', ta: 'விஜய' },
  { en: 'Jaya', ta: 'ஜய' },
  { en: 'Manmatha', ta: 'மன்மத' },
  { en: 'Durmukhi', ta: 'துன்முகி' },
  { en: 'Hevilambi', ta: 'ஹேவிளம்பி' },
  { en: 'Vilambi', ta: 'விளம்பி' },
  { en: 'Vikari', ta: 'விகாரி' },
  { en: 'Sharvari', ta: 'சார்வரி' },
  { en: 'Plava', ta: 'பிலவ' },
  { en: 'Shubhakrit', ta: 'சுபகிருது' },
  { en: 'Shobhakrit', ta: 'சோபகிருது' },
  { en: 'Krodhi', ta: 'குரோதி' },
  { en: 'Vishvavasu', ta: 'விசுவாவசு' },
  { en: 'Parabhava', ta: 'பராபவ' },
  { en: 'Plavanga', ta: 'பிலவங்க' },
  { en: 'Kilaka', ta: 'கீலக' },
  { en: 'Saumya', ta: 'சௌமிய' },
  { en: 'Sadharana', ta: 'சாதாரண' },
  { en: 'Virodhikrit', ta: 'விரோதிகிருது' },
  { en: 'Paridhavi', ta: 'பரிதாபி' },
  { en: 'Pramadicha', ta: 'பிரமாதீச' },
  { en: 'Ananda', ta: 'ஆனந்த' },
  { en: 'Rakshasa', ta: 'ராட்சச' },
  { en: 'Nala', ta: 'நள' },
  { en: 'Pingala', ta: 'பிங்கள' },
  { en: 'Kalayukti', ta: 'காளயுக்தி' },
  { en: 'Siddharthi', ta: 'சித்தார்த்தி' },
  { en: 'Raudri', ta: 'ரௌத்ரி' },
  { en: 'Durmati', ta: 'துர்மதி' },
  { en: 'Dundubhi', ta: 'துந்துபி' },
  { en: 'Rudhirodgari', ta: 'ருத்ரோத்காரி' },
  { en: 'Raktakshi', ta: 'ரக்தாட்சி' },
  { en: 'Krodhana', ta: 'குரோதன' },
  { en: 'Akshaya', ta: 'அட்சய' },
];

export const TAMIL_MONTHS = [
  { index: 0, en: 'Chithirai', ta: 'சித்திரை', rasiIndex: 0 },
  { index: 1, en: 'Vaikasi', ta: 'வைகாசி', rasiIndex: 1 },
  { index: 2, en: 'Aani', ta: 'ஆனி', rasiIndex: 2 },
  { index: 3, en: 'Aadi', ta: 'ஆடி', rasiIndex: 3 },
  { index: 4, en: 'Avani', ta: 'ஆவணி', rasiIndex: 4 },
  { index: 5, en: 'Purattasi', ta: 'புரட்டாசி', rasiIndex: 5 },
  { index: 6, en: 'Aippasi', ta: 'ஐப்பசி', rasiIndex: 6 },
  { index: 7, en: 'Karthigai', ta: 'கார்த்திகை', rasiIndex: 7 },
  { index: 8, en: 'Margazhi', ta: 'மார்கழி', rasiIndex: 8 },
  { index: 9, en: 'Thai', ta: 'தை', rasiIndex: 9 },
  { index: 10, en: 'Maasi', ta: 'மாசி', rasiIndex: 10 },
  { index: 11, en: 'Panguni', ta: 'பங்குனி', rasiIndex: 11 },
];

export const TITHIS = [
  'Prathama (பிரதமை)', 'Dwitiya (துவிதியை)', 'Tritiya (திருதியை)', 'Chaturthi (சதுர்த்தி)',
  'Panchami (பஞ்சமி)', 'Shashthi (சஷ்டி)', 'Saptami (சப்தமி)', 'Ashtami (அஷ்டமி)',
  'Navami (நவமி)', 'Dashami (தசமி)', 'Ekadashi (ஏகாதசி)', 'Dwadashi (துவாதசி)',
  'Trayodashi (திரயோதசி)', 'Chaturdashi (சதுர்தசி)', 'Pournami (பௌர்ணமி)',
  'Prathama (பிரதமை)', 'Dwitiya (துவிதியை)', 'Tritiya (திருதியை)', 'Chaturthi (சதுர்த்தி)',
  'Panchami (பஞ்சமி)', 'Shashthi (சஷ்டி)', 'Saptami (சப்தமி)', 'Ashtami (அஷ்டமி)',
  'Navami (நவமி)', 'Dashami (தசமி)', 'Ekadashi (ஏகாதசி)', 'Dwadashi (துவாதசி)',
  'Trayodashi (திரயோதசி)', 'Chaturdashi (சதுர்தசி)', 'Amavasai (அமாவாசை)',
];

export const YOGAS_27 = [
  'Vishkambha (விஷ்கம்பம்)', 'Priti (பிரீதி)', 'Ayushman (ஆயுஷ்மான்)', 'Saubhagya (சௌபாக்கியம்)',
  'Shobhana (சோபனம்)', 'Atiganda (அதிகண்டம்)', 'Sukarma (சுகர்மம்)', 'Dhriti (திருதி)',
  'Shula (சூலம்)', 'Ganda (கண்டம்)', 'Vriddhi (விருத்தி)', 'Dhruva (துருவம்)',
  'Vyaghata (வியாகாதம்)', 'Harshana (ஹர்ஷணம்)', 'Vajra (வஜ்ரம்)', 'Siddhi (சித்தி)',
  'Vyatipata (வியதீபாதம்)', 'Variyan (வாரியான்)', 'Parigha (பரிகம்)', 'Shiva (சிவம்)',
  'Siddha (சித்தம்)', 'Sadhya (சாத்தியம்)', 'Shubha (சுபம்)', 'Shukla (சுக்லம்)',
  'Brahma (பிரம்மம்)', 'Indra (இந்திரம்)', 'Vaidhriti (வைதிருதி)',
];

export const KARANAS_11 = [
  'Kimstughna (கிம்ஸ்துக்னம்)',
  'Bava (பவம்)', 'Balava (பாலவம்)', 'Kaulava (கௌலவம்)', 'Taitila (தைதுலம்)',
  'Gara (கரசை)', 'Vanija (வணிசை)', 'Vishti / Bhadra (பத்திரை)',
  'Shakuni (சகுனி)', 'Chatushpada (சதுஷ்பாதம்)', 'Naga (நாகவம்)',
];

export const VARAMS = [
  { en: 'Sunday (Nayiru)', ta: 'ஞாயிறு', lord: 'Sun', rahuSlot: 8, yamaSlot: 5, kuligaiSlot: 7 },
  { en: 'Monday (Thingal)', ta: 'திங்கள்', lord: 'Moon', rahuSlot: 2, yamaSlot: 4, kuligaiSlot: 6 },
  { en: 'Tuesday (Sevvai)', ta: 'செவ்வாய்', lord: 'Mars', rahuSlot: 7, yamaSlot: 3, kuligaiSlot: 5 },
  { en: 'Wednesday (Budhan)', ta: 'புதன்', lord: 'Mercury', rahuSlot: 5, yamaSlot: 2, kuligaiSlot: 4 },
  { en: 'Thursday (Viyazhan)', ta: 'வியாழன்', lord: 'Jupiter', rahuSlot: 6, yamaSlot: 1, kuligaiSlot: 3 },
  { en: 'Friday (Velli)', ta: 'வெள்ளி', lord: 'Venus', rahuSlot: 4, yamaSlot: 7, kuligaiSlot: 2 },
  { en: 'Saturday (Sani)', ta: 'சனி', lord: 'Saturn', rahuSlot: 3, yamaSlot: 6, kuligaiSlot: 1 },
];

export const VIMSHOTTARI_ORDER = [
  { planet: 'Ketu', years: 7, ta: 'கேது' },
  { planet: 'Venus', years: 20, ta: 'சுக்கிரன்' },
  { planet: 'Sun', years: 6, ta: 'சூரியன்' },
  { planet: 'Moon', years: 10, ta: 'சந்திரன்' },
  { planet: 'Mars', years: 7, ta: 'செவ்வாய்' },
  { planet: 'Rahu', years: 18, ta: 'ராகு' },
  { planet: 'Jupiter', years: 16, ta: 'குரு' },
  { planet: 'Saturn', years: 19, ta: 'சனி' },
  { planet: 'Mercury', years: 17, ta: 'புதன்' },
];

export const PRESET_LOCATIONS = [
  { name: 'Chennai, India', latitude: 13.0827, longitude: 80.2707, timezone: 'Asia/Kolkata' },
  { name: 'Madurai, India', latitude: 9.9252, longitude: 78.1198, timezone: 'Asia/Kolkata' },
  { name: 'Coimbatore, India', latitude: 11.0168, longitude: 76.9558, timezone: 'Asia/Kolkata' },
  { name: 'Tiruchirappalli, India', latitude: 10.7905, longitude: 78.7047, timezone: 'Asia/Kolkata' },
  { name: 'Thanjavur, India', latitude: 10.787, longitude: 79.1378, timezone: 'Asia/Kolkata' },
  { name: 'Kanchipuram, India', latitude: 12.8342, longitude: 79.7036, timezone: 'Asia/Kolkata' },
  { name: 'Tirunelveli, India', latitude: 8.7139, longitude: 77.7567, timezone: 'Asia/Kolkata' },
  { name: 'Bengaluru, India', latitude: 12.9716, longitude: 77.5946, timezone: 'Asia/Kolkata' },
  { name: 'Mumbai, India', latitude: 19.076, longitude: 72.8777, timezone: 'Asia/Kolkata' },
  { name: 'New Delhi, India', latitude: 28.6139, longitude: 77.209, timezone: 'Asia/Kolkata' },
  { name: 'Jaffna, Sri Lanka', latitude: 9.6615, longitude: 80.0255, timezone: 'Asia/Colombo' },
  { name: 'Singapore', latitude: 1.3521, longitude: 103.8198, timezone: 'Asia/Singapore' },
  { name: 'Kuala Lumpur, Malaysia', latitude: 3.139, longitude: 101.6869, timezone: 'Asia/Kuala_Lumpur' },
  { name: 'London, UK', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London' },
  { name: 'New York, USA', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York' },
];

export function normalizeDeg(deg: number): number {
  const res = deg % 360;
  return res < 0 ? res + 360 : res;
}

export function formatDegDms(deg: number): string {
  const norm = normalizeDeg(deg);
  const d = Math.floor(norm);
  const mFloat = (norm - d) * 60;
  const m = Math.floor(mFloat);
  const s = Math.round((mFloat - m) * 60);
  return `${d}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}
