'use client';

import type { AuthUser, SystemAuthRole } from '@/types';
import { getSupabaseBrowserClient } from './client';
import { getSupabaseConfig } from './config';
import { profileFromDb, type ProfileRow } from './mappers/team-settings-mapper';

export const SUPABASE_PROFILE_SNAPSHOT_KEY = 'ehsan_supabase_profile_snapshot_v1';

export interface CachedProfileSnapshot {
  version: 1;
  user: AuthUser;
  cachedAt: number;
  rememberMe: boolean;
}

export type ProfileFetchResult =
  | { status: 'ok'; user: AuthUser }
  | { status: 'inactive' }
  | { status: 'missing' }
  | { status: 'network_error' };

export interface SupabaseSignInPayload {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface SupabaseSignInResult {
  success: boolean;
  user?: AuthUser;
  role?: SystemAuthRole;
  error?: string;
}

const PROFILE_SELECT_COLUMNS =
  'id, email, phone, name, role, title, badge_label, avatar_initial, researcher_id, assigned_districts, is_active';

const ERR_EMAIL_REQUIRED = 'يرجى إدخال البريد الإلكتروني المسجّل';
const ERR_INVALID_CREDENTIALS = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
const ERR_NETWORK = 'تعذّر الاتصال بالخادم، تحقق من الإنترنت وحاول مرة أخرى';
const ERR_INACTIVE = 'هذا الحساب موقوف حالياً، يرجى التواصل مع الإدارة';
const ERR_MISSING_PROFILE = 'تعذّر العثور على صلاحيات هذا الحساب، يرجى مراجعة الإدارة';

function isValidCachedUser(candidate: unknown): candidate is AuthUser {
  if (!candidate || typeof candidate !== 'object') return false;
  const user = candidate as Partial<AuthUser>;
  return (
    typeof user.id === 'string' &&
    user.id.length > 0 &&
    typeof user.name === 'string' &&
    (user.role === 'admin' || user.role === 'researcher')
  );
}

function parseSnapshot(raw: string | null): CachedProfileSnapshot | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CachedProfileSnapshot>;
    if (
      parsed.version === 1 &&
      isValidCachedUser(parsed.user) &&
      typeof parsed.cachedAt === 'number'
    ) {
      return {
        version: 1,
        user: parsed.user,
        cachedAt: parsed.cachedAt,
        rememberMe: Boolean(parsed.rememberMe),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function readCachedProfileSnapshot(): CachedProfileSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      parseSnapshot(window.localStorage.getItem(SUPABASE_PROFILE_SNAPSHOT_KEY)) ||
      parseSnapshot(window.sessionStorage.getItem(SUPABASE_PROFILE_SNAPSHOT_KEY))
    );
  } catch {
    return null;
  }
}

export function writeCachedProfileSnapshot(user: AuthUser, rememberMe: boolean): void {
  if (typeof window === 'undefined') return;
  const payload: CachedProfileSnapshot = {
    version: 1,
    user,
    cachedAt: Date.now(),
    rememberMe,
  };
  try {
    const serialized = JSON.stringify(payload);
    if (rememberMe) {
      window.localStorage.setItem(SUPABASE_PROFILE_SNAPSHOT_KEY, serialized);
      window.sessionStorage.removeItem(SUPABASE_PROFILE_SNAPSHOT_KEY);
    } else {
      window.sessionStorage.setItem(SUPABASE_PROFILE_SNAPSHOT_KEY, serialized);
      window.localStorage.removeItem(SUPABASE_PROFILE_SNAPSHOT_KEY);
    }
  } catch {
    // Ignore storage quota or privacy restrictions
  }
}

export function clearCachedProfileSnapshot(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SUPABASE_PROFILE_SNAPSHOT_KEY);
    window.sessionStorage.removeItem(SUPABASE_PROFILE_SNAPSHOT_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function isLikelyNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (!error) return false;
  const err = error as { name?: unknown; message?: unknown; status?: unknown };
  const name = String(err.name ?? '');
  const message = String(err.message ?? '').toLowerCase();
  const status = typeof err.status === 'number' ? err.status : undefined;

  if (status === 0 || (status !== undefined && status >= 500)) return true;
  return (
    name === 'AuthRetryableFetchError' ||
    name === 'AbortError' ||
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('network request failed') ||
    message.includes('load failed') ||
    message.includes('fetch failed') ||
    message.includes('timeout') ||
    message.includes('offline')
  );
}

async function fetchProfileRowWithAccessToken(
  userId: string,
  accessToken: string
): Promise<{ row: ProfileRow | null; networkError: boolean }> {
  const config = getSupabaseConfig();
  if (!config) return { row: null, networkError: true };

  try {
    const endpoint = `${config.url.replace(/\/+$/, '')}/rest/v1/profiles?select=${encodeURIComponent(
      PROFILE_SELECT_COLUMNS
    )}&id=eq.${encodeURIComponent(userId)}&limit=1`;

    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return { row: null, networkError: res.status >= 500 || res.status === 0 };
    }

    const rows = (await res.json()) as unknown;
    const first = Array.isArray(rows) && rows.length > 0 ? (rows[0] as ProfileRow) : null;
    return { row: first, networkError: false };
  } catch {
    return { row: null, networkError: true };
  }
}

export async function fetchUserProfileFromSupabase(
  userId: string,
  accessToken?: string
): Promise<ProfileFetchResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'network_error' };
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { status: 'network_error' };

  try {
    if (accessToken) {
      const { row, networkError } = await fetchProfileRowWithAccessToken(userId, accessToken);
      if (networkError) return { status: 'network_error' };
      if (!row) return { status: 'missing' };
      if (row.is_active === false) return { status: 'inactive' };
      return { status: 'ok', user: profileFromDb(row) };
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_SELECT_COLUMNS)
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      if (isLikelyNetworkError(error)) return { status: 'network_error' };
      return error.code === 'PGRST116' ? { status: 'missing' } : { status: 'network_error' };
    }
    if (!data) return { status: 'missing' };

    const row = data as ProfileRow;
    if (row.is_active === false) return { status: 'inactive' };
    return { status: 'ok', user: profileFromDb(row) };
  } catch {
    return { status: 'network_error' };
  }
}

export async function signOutFromSupabase(): Promise<void> {
  clearCachedProfileSnapshot();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Allow local sign-out to complete cleanly even while offline
  }
}

export async function signInWithSupabase({
  identifier,
  password,
  rememberMe,
}: SupabaseSignInPayload): Promise<SupabaseSignInResult> {
  const email = identifier.trim().toLowerCase();
  if (!email.includes('@')) return { success: false, error: ERR_EMAIL_REQUIRED };
  if (!password.trim()) return { success: false, error: ERR_INVALID_CREDENTIALS };

  const supabase = getSupabaseBrowserClient();
  if (!supabase || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { success: false, error: ERR_NETWORK };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      if (isLikelyNetworkError(error)) return { success: false, error: ERR_NETWORK };
      return { success: false, error: ERR_INVALID_CREDENTIALS };
    }

    const authUserId = data.user?.id;
    const accessToken = data.session?.access_token;
    if (!authUserId) return { success: false, error: ERR_MISSING_PROFILE };

    const profileResult = await fetchUserProfileFromSupabase(authUserId, accessToken);
    if (profileResult.status === 'inactive') {
      await signOutFromSupabase();
      return { success: false, error: ERR_INACTIVE };
    }
    if (profileResult.status === 'missing') {
      await signOutFromSupabase();
      return { success: false, error: ERR_MISSING_PROFILE };
    }
    if (profileResult.status === 'network_error') {
      await signOutFromSupabase();
      return { success: false, error: ERR_NETWORK };
    }

    writeCachedProfileSnapshot(profileResult.user, rememberMe);
    return { success: true, user: profileResult.user, role: profileResult.user.role };
  } catch {
    return { success: false, error: ERR_NETWORK };
  }
}
