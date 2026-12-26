import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getPublicOrigin } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  if (!clientId) {
    return NextResponse.json({
      configured: false,
      provider: 'google',
      message:
        'GOOGLE_CLIENT_ID is not set in Vercel Environment Variables yet. Running in Interactive Demo Mode.',
    });
  }

  const origin = getPublicOrigin(req);
  const redirectUri = `${origin}/api/auth/google/callback`;
  const state = crypto.randomBytes(16).toString('hex');
  const loginHint = (req.nextUrl.searchParams.get('email') || '').trim().toLowerCase();

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');
  if (loginHint) authUrl.searchParams.set('login_hint', loginHint);
  authUrl.searchParams.set(
    'scope',
    [
      'openid',
      'email',
      'profile',
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/gmail.modify',
    ].join(' ')
  );
  authUrl.searchParams.set('state', state);

  const res = NextResponse.json({
    configured: true,
    provider: 'google',
    url: authUrl.toString(),
    redirectUri,
  });
  res.cookies.set('irm_google_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return res;
}
