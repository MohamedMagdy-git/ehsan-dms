import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { getSupabaseConfig, requireSupabaseConfig } from './config';

async function buildServerClient(
  url: string,
  publishableKey: string
): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where setting cookies is not permitted;
          // Route Handlers and Server Actions can mutate cookies safely.
        }
      },
    },
  });
}

/**
 * Safe Server Component / API Route client creator.
 * Returns null if Supabase env vars are not configured.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const config = getSupabaseConfig();
  if (!config) {
    return null;
  }
  return buildServerClient(config.url, config.publishableKey);
}

/**
 * Strict Server Component / API Route client creator.
 * Throws if Supabase env vars are not configured.
 */
export async function requireSupabaseServerClient(): Promise<SupabaseClient> {
  const config = requireSupabaseConfig();
  return buildServerClient(config.url, config.publishableKey);
}
