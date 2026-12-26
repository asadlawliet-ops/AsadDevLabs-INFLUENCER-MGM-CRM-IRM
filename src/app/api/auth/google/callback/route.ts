import { NextRequest, NextResponse } from 'next/server';
import { getPublicOrigin, getSupabaseAdmin } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const expectedState = req.cookies.get('irm_google_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/?oauth_error=google_state_mismatch`);
  }

  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const redirectUri = `${origin}/api/auth/google/callback`;

  const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  if (!tokenResp.ok) {
    return NextResponse.redirect(`${origin}/?oauth_error=google_token_exchange_failed`);
  }

  const tokens = (await tokenResp.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  const profileResp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const profile = (profileResp.ok ? await profileResp.json() : {}) as {
    email?: string;
    name?: string;
  };

  const supabase = getSupabaseAdmin();
  if (supabase && profile.email) {
    await supabase.from('irm_mail_connections').upsert({
      id: 'default',
      provider: 'google',
      user_name: profile.name || profile.email.split('@')[0],
      email: profile.email.toLowerCase(),
      business_domain: profile.email.split('@')[1] || '',
      connected: true,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      token_expires_at: new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  const res = NextResponse.redirect(`${origin}/?connected=google`);
  res.cookies.delete('irm_google_oauth_state');
  return res;
}
