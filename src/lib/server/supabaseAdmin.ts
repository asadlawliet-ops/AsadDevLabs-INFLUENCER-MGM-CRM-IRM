import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Returns a server-side Supabase admin client strictly from environment variables.
 * Never embeds hardcoded project URLs or fallback keys.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function getPublicOrigin(req: Request): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  return new URL(req.url).origin;
}
