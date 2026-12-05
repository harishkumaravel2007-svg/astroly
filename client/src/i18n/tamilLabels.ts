export const TAMIL_PLANETS: Record<string, string> = {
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

export const TAMIL_DIGNITIES: Record<string, string> = {
  Exalted: 'உச்சம்',
  Debilitated: 'நீசம்',
  'Own Sign': 'ஆட்சி',
  Moolatrikona: 'மூலத்திரிகோணம்',
  Friendly: 'நட்பு',
  Enemy: 'பகை',
  Neutral: 'சமம்',
};

export const TAMIL_ROLES: Record<string, string> = {
  OWNER: 'உரிமையாளர்',
  SUPER_ADMIN: 'முதன்மை நிர்வாகி',
  ADMIN: 'நிர்வாகி',
  ADMINISTRATOR: 'நிர்வாகி',
  MANAGER: 'மேலாளர்',
  SENIOR_ASTROLOGER: 'மூத்த ஜோதிடர்',
  ASTROLOGER: 'ஜோதிடர்',
  JUNIOR_ASTROLOGER: 'இளநிலை ஜோதிடர்',
  ACCOUNTANT: 'கணக்காளர்',
  OPERATOR: 'இயக்குநர்',
  SUPPORT: 'உதவிப் பணியாளர்',
  AUDIT: 'தணிக்கையாளர்',
  VIEWER: 'பார்வையாளர்',
};

export const TAMIL_GENDERS: Record<string, string> = {
  Male: 'ஆண்',
  Female: 'பெண்',
  Other: 'மற்றவை',
};

export function toTamilPlanet(name?: string): string {
  if (!name) return '';
  return TAMIL_PLANETS[name] || name;
}

export function toTamilDignity(dignity?: string): string {
  if (!dignity) return '';
  return TAMIL_DIGNITIES[dignity] || dignity;
}

export function toTamilRole(role?: string): string {
  if (!role) return '';
  return TAMIL_ROLES[role.toUpperCase()] || role;
}
