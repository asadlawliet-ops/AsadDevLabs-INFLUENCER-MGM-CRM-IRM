import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

const SHOP_DOMAIN_RE = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;

function verifyShopifyCallbackHmac(searchParams: URLSearchParams, secret: string): boolean {
  const providedHmac = searchParams.get('hmac') || '';
  if (!providedHmac) return false;

  const entries: string[] = [];
  searchParams.forEach((value, key) => {
    if (key === 'hmac' || key === 'signature') return;
    entries.push(`${key}=${value}`);
  });
  entries.sort();

  const digest = crypto
    .createHmac('sha256', secret)
    .update(entries.join('&'))
    .digest('hex');

  const a = Buffer.from(digest, 'utf8');
  const b = Buffer.from(providedHmac, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const shop = (params.get('shop') || '').trim().toLowerCase();
  const code = (params.get('code') || '').trim();
  const state = (params.get('state') || '').trim();
  const expectedState = request.cookies.get('irm_shopify_oauth_state')?.value || '';

  if (!SHOP_DOMAIN_RE.test(shop) || !code) {
    return NextResponse.json({ error: 'Invalid Shopify OAuth callback parameters' }, { status: 400 });
  }

  if (!state || !expectedState || state !== expectedState) {
    return NextResponse.json({ error: 'Invalid or expired OAuth state nonce' }, { status: 403 });
  }

  const apiKey = process.env.SHOPIFY_API_KEY?.trim();
  const apiSecret = process.env.SHOPIFY_API_SECRET?.trim();
  if (!apiKey || !apiSecret) {
    return NextResponse.json(
      { error: 'SHOPIFY_API_KEY and SHOPIFY_API_SECRET must be configured on the server' },
      { status: 500 }
    );
  }

  if (!verifyShopifyCallbackHmac(params, apiSecret)) {
    return NextResponse.json({ error: 'Invalid Shopify HMAC signature' }, { status: 401 });
  }

  const tokenRes = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      client_id: apiKey,
      client_secret: apiSecret,
      code,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.json(
      { error: 'Shopify token exchange failed', status: tokenRes.status },
      { status: 502 }
    );
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string; scope?: string };
  if (!tokenData.access_token) {
    return NextResponse.json({ error: 'Missing access_token in Shopify response' }, { status: 502 });
  }

  // Note: Persist encrypted tokenData.access_token in Supabase (irm_stores) when DB env vars are enabled.
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/+$/, '');
  const redirectTarget = new URL('/', appUrl);
  redirectTarget.searchParams.set('shopify_connected', shop);

  const response = NextResponse.redirect(redirectTarget.toString());
  response.cookies.delete('irm_shopify_oauth_state');
  return response;
}
