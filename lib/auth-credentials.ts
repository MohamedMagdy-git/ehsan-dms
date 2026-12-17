import type { AuthUser, ResearcherProfile } from '@/types';
import { INITIAL_RESEARCHERS } from '@/data/mock-team-and-logs';

export const RESEARCHER_PROFILES_STORAGE_KEY = 'ehsan_researcher_profiles_v1';

export const DEMO_ADMIN_CREDENTIALS = {
  identifier: 'ahmed.elgazzar@ehsan.eg',
  password: 'ehsan2026',
} as const;

export const DEMO_RESEARCHER_CREDENTIALS = {
  identifier: '01011223344',
  password: 'heba2026',
  name: 'أ. هبة الشامي',
} as const;

const ACCEPTED_ADMIN_IDENTIFIERS = new Set([
  'ahmed.elgazzar@ehsan.eg',
  'ahmed.elgazzar@ehsan-initiative.org',
  'ahmed.elgazzar',
  'admin@ehsan.eg',
  'admin',
  '01001234567',
]);

const SEEDED_RESEARCHER_PASSWORDS: Record<string, string> = {
  'res-01': 'heba2026',
  'res-02': 'wael2026',
  'res-03': 'tarek2026',
  'res-04': 'dina2026',
  'res-05': 'kareem2026',
};

const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function toWesternDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function normalizeLoginPhone(raw: string): string {
  const digits = toWesternDigits(raw).replace(/[\s\-()]/g, '');
  if (digits.startsWith('+20')) return digits.slice(2);
  if (digits.startsWith('0020')) return digits.slice(3);
  if (digits.startsWith('20') && digits.length === 12) return digits.slice(1);
  return digits;
}

export function normalizeLoginEmail(raw: string): string {
  return toWesternDigits(raw).trim().toLowerCase();
}

export function isAdminIdentifier(raw: string): boolean {
  const normalizedEmail = normalizeLoginEmail(raw);
  const normalizedPhone = normalizeLoginPhone(raw);
  return (
    ACCEPTED_ADMIN_IDENTIFIERS.has(normalizedEmail) ||
    ACCEPTED_ADMIN_IDENTIFIERS.has(normalizedPhone)
  );
}

export function generateTemporaryPassword(length = 8): string {
  const chars: string[] = [];
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const randomBytes = new Uint32Array(length);
    crypto.getRandomValues(randomBytes);
    for (let i = 0; i < length; i += 1) {
      chars.push(PASSWORD_ALPHABET[randomBytes[i] % PASSWORD_ALPHABET.length]);
    }
    return chars.join('');
  }
  for (let i = 0; i < length; i += 1) {
    const idx = Math.floor(Math.random() * PASSWORD_ALPHABET.length);
    chars.push(PASSWORD_ALPHABET[idx]);
  }
  return chars.join('');
}

function fallbackHashString(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193);
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b);
  }
  return `fb_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0)
    .toString(16)
    .padStart(8, '0')}`;
}

export async function computePasswordHash(
  accountSalt: string,
  password: string
): Promise<string> {
  const payload = `ehsan:v1:${accountSalt}:${password}`;
  if (
    typeof crypto !== 'undefined' &&
    crypto.subtle &&
    typeof TextEncoder !== 'undefined'
  ) {
    try {
      const encoded = new TextEncoder().encode(payload);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `sha256:${hex}`;
    } catch {
      return fallbackHashString(payload);
    }
  }
  return fallbackHashString(payload);
}

export function getEffectiveResearcherPassword(
  researcher: Pick<ResearcherProfile, 'id' | 'loginPassword'>
): string {
  const explicit = researcher.loginPassword?.trim();
  if (explicit) return explicit;
  return SEEDED_RESEARCHER_PASSWORDS[researcher.id] || 'ehsan2026';
}

export async function verifyResearcherPassword(
  researcher: ResearcherProfile,
  candidatePassword: string
): Promise<boolean> {
  const cleaned = candidatePassword.trim();
  if (!cleaned) return false;

  if (researcher.passwordHash) {
    const computed = await computePasswordHash(researcher.id, cleaned);
    return computed === researcher.passwordHash;
  }

  const effectivePlain = getEffectiveResearcherPassword(researcher);
  const [expectedHash, candidateHash] = await Promise.all([
    computePasswordHash(researcher.id, effectivePlain),
    computePasswordHash(researcher.id, cleaned),
  ]);
  return expectedHash === candidateHash;
}

export async function verifyAdminPassword(candidatePassword: string): Promise<boolean> {
  const cleaned = candidatePassword.trim();
  if (cleaned.length < 4) return false;
  const [expectedHash, candidateHash] = await Promise.all([
    computePasswordHash('auth-admin-01', DEMO_ADMIN_CREDENTIALS.password),
    computePasswordHash('auth-admin-01', cleaned),
  ]);
  return expectedHash === candidateHash;
}

export function readLiveResearcherProfiles(): ResearcherProfile[] {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(RESEARCHER_PROFILES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as ResearcherProfile[];
        }
      }
    } catch {
      // Fall back to initial seeded researchers
    }
  }
  return INITIAL_RESEARCHERS;
}

export function findResearcherByIdentifier(
  profiles: ResearcherProfile[],
  rawIdentifier: string
): ResearcherProfile | null {
  const targetEmail = normalizeLoginEmail(rawIdentifier);
  const targetPhone = normalizeLoginPhone(rawIdentifier);

  for (const profile of profiles) {
    const profilePhone =
      profile.phone && profile.phone !== 'غير مسجل'
        ? normalizeLoginPhone(profile.phone)
        : '';
    const profileEmail =
      profile.email && profile.email !== 'غير مسجل'
        ? normalizeLoginEmail(profile.email)
        : '';

    if (targetPhone && profilePhone && targetPhone === profilePhone) {
      return profile;
    }
    if (targetEmail && profileEmail && targetEmail === profileEmail) {
      return profile;
    }
  }

  return null;
}

export function researcherProfileToAuthUser(profile: ResearcherProfile): AuthUser {
  const cleanName = profile.name.replace(/^(أ\.|م\.|د\.)\s*/u, '').trim();
  return {
    id: `auth-${profile.id}`,
    email: profile.email && profile.email !== 'غير مسجل' ? profile.email : '',
    phone: profile.phone && profile.phone !== 'غير مسجل' ? profile.phone : '',
    name: profile.name,
    role: 'researcher',
    title: profile.roleTitle || 'باحث ميداني',
    badgeLabel: 'باحث ميداني',
    avatarInitial: cleanName.charAt(0) || profile.name.charAt(0) || 'ب',
    researcherId: profile.id,
    assignedDistricts: profile.assignedDistricts,
  };
}

export function buildResearcherCredentialsCopyText(params: {
  name: string;
  phone?: string;
  email?: string;
  password?: string;
  portalUrl?: string;
}): string {
  const cleanEmail =
    params.email && params.email.trim() && params.email.trim() !== 'غير مسجل'
      ? params.email.trim()
      : 'غير مسجل';
  const cleanPassword = params.password?.trim() || '';
  const cleanPortalUrl = params.portalUrl?.trim() || '';

  const lines = [
    'بيانات الدخول — منظومة إحسان للبحث الميداني',
    `الاسم: ${params.name.trim() || 'باحث ميداني'}`,
    `البريد الإلكتروني: ${cleanEmail}`,
  ];
  if (cleanPassword) {
    lines.push(`كلمة المرور: ${cleanPassword}`);
  }
  if (cleanPortalUrl) {
    lines.push(`رابط بوابة الباحث: ${cleanPortalUrl}`);
  }
  return lines.join('\n');
}
