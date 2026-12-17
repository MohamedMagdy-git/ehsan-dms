'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig, requireSupabaseConfig } from './config';

const BROWSER_CLIENT_OPTIONS = {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'ehsan_supabase_auth_token_v1',
  },
};

let browserClientSingleton: SupabaseClient | null = null;

/**
 * Safe browser client accessor: returns null if Supabase env vars are not configured,
 * allowing preview/local mode to continue operating seamlessly on localStorage.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClientSingleton) {
    return browserClientSingleton;
  }

  const config = getSupabaseConfig();
  if (!config) {
    return null;
  }

  browserClientSingleton = createClient(
    config.url,
    config.publishableKey,
    BROWSER_CLIENT_OPTIONS
  );
  return browserClientSingleton;
}

/**
 * Strict browser client accessor (singleton): throws a clear error if Supabase env vars are missing.
 */
export function createSupabaseBrowserClient(): SupabaseClient {
  if (browserClientSingleton) {
    return browserClientSingleton;
  }

  const config = requireSupabaseConfig();
  browserClientSingleton = createClient(
    config.url,
    config.publishableKey,
    BROWSER_CLIENT_OPTIONS
  );
  return browserClientSingleton;
}
