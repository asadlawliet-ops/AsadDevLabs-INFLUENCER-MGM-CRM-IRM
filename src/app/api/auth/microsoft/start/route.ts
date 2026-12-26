import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getPublicOrigin } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const clientId = (process.env.MICROSOFT_CLIENT_ID || '').trim();
  const tenantId = (process.env.MICROSOFT_TENANT_ID || 'common').trim();
  if (!clientId) {
    return NextResponse.json({
      configured: false,
      provider: 'microsoft',
      message:
        'MICROSOFT_CLIENT_ID is not set in Vercel Environment Variables yet. Running in Interactive Demo Mode.',
    });
  }

  const origin = getPublicOrigin(req);
  const redirectUri = `${origin}/api/auth/microsoft/callback`;
  const state = crypto.randomBytes(16).toString('hex');
  const loginHint = (req.nextUrl.searchParams.get('email') || '').trim().toLowerCase();

  const authUrl = new URL(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize`
  );
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('response_mode', 'query');
  authUrl.searchParams.set('prompt', 'select_account');
  if (loginHint) authUrl.searchParams.set('login_hint', loginHint);
  authUrl.searchParams.set(
    'scope',
    ['openid', 'profile', 'email', 'offline_access', 'User.Read', 'Mail.Send', 'Mail.ReadWrite'].join(
      ' '
    )
  );
  authUrl.searchParams.set('state', state);

  const res = NextResponse.json({
    configured: true,
    provider: 'microsoft',
    url: authUrl.toString(),
    redirectUri,
  });
  res.cookies.set('irm_ms_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return res;
}
