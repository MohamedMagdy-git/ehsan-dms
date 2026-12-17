export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

function readRawSupabaseEnv(): { url: string; publishableKey: string } {
  // Static property access is required so Next.js inlines NEXT_PUBLIC_* vars in browser bundles
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
  const publishableKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    ''
  ).trim();

  return { url, publishableKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, publishableKey } = readRawSupabaseEnv();
  return url.length > 0 && publishableKey.length > 0;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const { url, publishableKey } = readRawSupabaseEnv();
  if (!url || !publishableKey) {
    return null;
  }
  return { url, publishableKey };
}

export function requireSupabaseConfig(): SupabaseConfig {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  return config;
}
