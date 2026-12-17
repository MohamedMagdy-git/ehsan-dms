import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export interface ActiveAdminContext {
  adminClient: SupabaseClient;
  adminUserId: string;
  adminEmail: string;
}

export type AdminGuardResult =
  | { ok: true; context: ActiveAdminContext }
  | { ok: false; response: NextResponse };

let adminClientSingleton: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (adminClientSingleton) return adminClientSingleton;
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  if (!url || !serviceRoleKey) return null;

  adminClientSingleton = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClientSingleton;
}

function parseTokenFromCookieValue(rawValue: string): string | null {
  try {
    const decoded = decodeURIComponent(rawValue.trim());
    if (!decoded) return null;
    if (decoded.split('.').length === 3) return decoded;
    const cleaned = decoded.startsWith('base64-')
      ? Buffer.from(decoded.slice(7), 'base64').toString('utf8')
      : decoded;
    const parsed = JSON.parse(cleaned) as unknown;
    if (Array.isArray(parsed) && typeof parsed[0] === 'string') return parsed[0];
    if (parsed && typeof parsed === 'object' && 'access_token' in parsed) {
      const token = (parsed as { access_token?: unknown }).access_token;
      return typeof token === 'string' && token.trim() ? token.trim() : null;
    }
  } catch {
    return null;
  }
  return null;
}

function extractRequestAccessToken(request: Request): { token: string | null; fromCookie: boolean } {
  const bearerMatch = /^Bearer\s+(.+)$/i.exec((request.headers.get('authorization') ?? '').trim());
  if (bearerMatch?.[1]?.trim()) return { token: bearerMatch[1].trim(), fromCookie: false };

  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const name = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (
      name === 'sb-access-token' ||
      name === 'ehsan_supabase_auth_token_v1' ||
      /^sb-[^-]+-auth-token(\.\d+)?$/i.test(name)
    ) {
      const token = parseTokenFromCookieValue(val);
      if (token) return { token, fromCookie: true };
    }
  }
  return { token: null, fromCookie: false };
}

function isSameOriginCookieRequest(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').toLowerCase();
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

const jsonError = (error: string, status: number): AdminGuardResult => ({
  ok: false,
  response: NextResponse.json({ error }, { status }),
});

export async function requireActiveAdmin(request: Request): Promise<AdminGuardResult> {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) return jsonError('مفتاح إدارة الحسابات على الخادم غير مهيأ بعد', 503);

  const { token, fromCookie } = extractRequestAccessToken(request);
  if (!token || (fromCookie && !isSameOriginCookieRequest(request))) {
    return jsonError('جلسة الدخول غير صالحة، يرجى تسجيل الدخول مجدداً', 401);
  }

  const { data: userData, error: userError } = await adminClient.auth.getUser(token);
  if (userError || !userData?.user) {
    return jsonError('جلسة الدخول غير صالحة، يرجى تسجيل الدخول مجدداً', 401);
  }

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('id, role, is_active')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== 'admin' || profile.is_active !== true) {
    return jsonError('هذا الإجراء متاح لمدير المنظومة النشط فقط', 403);
  }

  return {
    ok: true,
    context: { adminClient, adminUserId: userData.user.id, adminEmail: userData.user.email ?? '' },
  };
}
