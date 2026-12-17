'use client';

import type { AuthUser, SystemAuthRole } from '@/types';
import { INITIAL_RESEARCHERS } from '@/data/initial-mock-data';
import {
  DEMO_ADMIN_CREDENTIALS,
  findResearcherByIdentifier,
  isAdminIdentifier,
  readLiveResearcherProfiles,
  researcherProfileToAuthUser,
  verifyAdminPassword,
  verifyResearcherPassword,
} from '@/lib/auth-credentials';

export const AUTH_SESSION_STORAGE_KEY = 'ehsan_auth_session_v1';
export const AUTH_REMEMBER_ID_KEY = 'ehsan_auth_remember_id_v1';

export interface StoredAuthSession {
  version: 2;
  role: SystemAuthRole;
  researcherId: string | null;
  identifier: string;
  signedInAt: string;
}

const defaultResearcherProfile = INITIAL_RESEARCHERS[0];

export const DEMO_AUTH_USERS: Record<SystemAuthRole, AuthUser> = {
  admin: {
    id: 'auth-admin-01',
    email: DEMO_ADMIN_CREDENTIALS.identifier,
    phone: '01001234567',
    name: 'أ. أحمد الجزار',
    role: 'admin',
    title: 'مدير المنظومة',
    badgeLabel: 'مدير المنظومة',
    avatarInitial: 'أ',
    researcherId: null,
  },
  researcher: defaultResearcherProfile
    ? researcherProfileToAuthUser(defaultResearcherProfile)
    : {
        id: 'auth-res-01',
        email: 'heba.elshamy@ehsan-initiative.org',
        phone: '01011223344',
        name: 'أ. هبة الشامي',
        role: 'researcher',
        title: 'باحثة ميدانية',
        badgeLabel: 'باحث ميداني',
        avatarInitial: 'ه',
        researcherId: 'res-01',
      },
};

export function readRememberedIdentifier(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(AUTH_REMEMBER_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function persistRememberedIdentifier(identifier: string, rememberMe: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (rememberMe && identifier) {
      window.localStorage.setItem(AUTH_REMEMBER_ID_KEY, identifier);
    } else {
      window.localStorage.removeItem(AUTH_REMEMBER_ID_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearStoredLocalSessions(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function persistLocalSession(session: StoredAuthSession, rememberMe: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(session);
    if (rememberMe) {
      window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
      window.localStorage.setItem(AUTH_REMEMBER_ID_KEY, session.identifier);
      window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
      window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      window.localStorage.removeItem(AUTH_REMEMBER_ID_KEY);
    }
  } catch (err) {
    console.warn('Failed to persist auth session:', err);
  }
}

function parseStoredSession(raw: string | null): StoredAuthSession | null {
  if (!raw) return null;
  if (raw === 'authenticated') {
    return {
      version: 2,
      role: 'admin',
      researcherId: null,
      identifier: DEMO_ADMIN_CREDENTIALS.identifier,
      signedInAt: new Date().toISOString(),
    };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (parsed.role === 'admin' || parsed.role === 'researcher') {
      return {
        version: 2,
        role: parsed.role,
        researcherId: parsed.researcherId ?? null,
        identifier: parsed.identifier || '',
        signedInAt: parsed.signedInAt || new Date().toISOString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function restoreLocalAuthUser(): { role: SystemAuthRole; user: AuthUser } | null {
  if (typeof window === 'undefined') return null;
  const stored =
    parseStoredSession(window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY)) ||
    parseStoredSession(window.sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY));

  if (!stored) return null;
  if (stored.role === 'admin') {
    return { role: 'admin', user: DEMO_AUTH_USERS.admin };
  }

  const profiles = readLiveResearcherProfiles();
  const matched = stored.researcherId
    ? profiles.find((p) => p.id === stored.researcherId)
    : findResearcherByIdentifier(profiles, stored.identifier);

  if (!matched || matched.status === 'inactive') {
    clearStoredLocalSessions();
    return null;
  }
  return { role: 'researcher', user: researcherProfileToAuthUser(matched) };
}

export async function loginWithLocalCredentials(params: {
  identifier: string;
  password: string;
  rememberMe: boolean;
}): Promise<{ success: boolean; user?: AuthUser; role?: SystemAuthRole; error?: string }> {
  const trimmedId = params.identifier.trim();
  const trimmedPassword = params.password.trim();

  if (!trimmedId) {
    return { success: false, error: 'يرجى إدخال رقم الموبايل أو البريد الإلكتروني.' };
  }
  if (trimmedPassword.length < 4) {
    return { success: false, error: 'يرجى إدخال كلمة مرور صحيحة (4 أحرف على الأقل).' };
  }

  await new Promise((resolve) => setTimeout(resolve, 350));

  if (isAdminIdentifier(trimmedId)) {
    const validAdmin = await verifyAdminPassword(trimmedPassword);
    if (!validAdmin) {
      return { success: false, error: 'كلمة المرور غير صحيحة، يرجى المحاولة مرة أخرى.' };
    }
    persistLocalSession(
      {
        version: 2,
        role: 'admin',
        researcherId: null,
        identifier: trimmedId,
        signedInAt: new Date().toISOString(),
      },
      params.rememberMe
    );
    return { success: true, role: 'admin', user: DEMO_AUTH_USERS.admin };
  }

  const liveProfiles = readLiveResearcherProfiles();
  const researcher = findResearcherByIdentifier(liveProfiles, trimmedId);
  if (!researcher) {
    return {
      success: false,
      error: 'بيانات الدخول غير مسجلة، تأكد من رقم الموبايل أو البريد الإلكتروني.',
    };
  }
  if (researcher.status === 'inactive') {
    return { success: false, error: 'الحساب موقوف مؤقتاً، يرجى التواصل مع إدارة الجمعية.' };
  }

  const validResearcher = await verifyResearcherPassword(researcher, trimmedPassword);
  if (!validResearcher) {
    return {
      success: false,
      error: 'كلمة المرور غير صحيحة، تأكد منها أو اطلب إعادة تعيينها من الإدارة.',
    };
  }

  const authUser = researcherProfileToAuthUser(researcher);
  persistLocalSession(
    {
      version: 2,
      role: 'researcher',
      researcherId: researcher.id,
      identifier: trimmedId,
      signedInAt: new Date().toISOString(),
    },
    params.rememberMe
  );
  return { success: true, role: 'researcher', user: authUser };
}

export function resolveResearcherPreviewAuth(researcherId: string): AuthUser | null {
  const liveProfiles = readLiveResearcherProfiles();
  const target = liveProfiles.find((p) => p.id === researcherId);
  if (!target || target.status === 'inactive') return null;

  const authUser = researcherProfileToAuthUser(target);
  const identifier =
    target.phone && target.phone !== 'غير مسجل'
      ? target.phone
      : target.email && target.email !== 'غير مسجل'
        ? target.email
        : target.name;

  persistLocalSession(
    {
      version: 2,
      role: 'researcher',
      researcherId: target.id,
      identifier,
      signedInAt: new Date().toISOString(),
    },
    true
  );
  return authUser;
}
