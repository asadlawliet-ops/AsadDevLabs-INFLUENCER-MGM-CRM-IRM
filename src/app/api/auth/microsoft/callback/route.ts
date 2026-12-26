import { NextRequest, NextResponse } from 'next/server';
import { getPublicOrigin, getSupabaseAdmin } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const expectedState = req.cookies.get('irm_ms_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/?oauth_error=microsoft_state_mismatch`);
  }

  const clientId = (process.env.MICROSOFT_CLIENT_ID || '').trim();
  const clientSecret = (process.env.MICROSOFT_CLIENT_SECRET || '').trim();
  const tenantId = (process.env.MICROSOFT_TENANT_ID || 'common').trim();
  const redirectUri = `${origin}/api/auth/microsoft/callback`;

  const tokenResp = await fetch(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    }
  );

  if (!tokenResp.ok) {
    return NextResponse.redirect(`${origin}/?oauth_error=microsoft_token_exchange_failed`);
  }

  const tokens = (await tokenResp.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  const meResp = await fetch('https://graph.microsoft.com/v1.0/me', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const me = (meResp.ok ? await meResp.json() : {}) as {
    displayName?: string;
    mail?: string;
    userPrincipalName?: string;
  };
  const resolvedEmail = (me.mail || me.userPrincipalName || '').toLowerCase();

  const supabase = getSupabaseAdmin();
  if (supabase && resolvedEmail) {
    await supabase.from('irm_mail_connections').upsert({
      id: 'default',
      provider: 'microsoft',
      user_name: me.displayName || resolvedEmail.split('@')[0],
      email: resolvedEmail,
      business_domain: resolvedEmail.split('@')[1] || '',
      connected: true,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      token_expires_at: new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  const res = NextResponse.redirect(`${origin}/?connected=microsoft`);
  res.cookies.delete('irm_ms_oauth_state');
  return res;
}
