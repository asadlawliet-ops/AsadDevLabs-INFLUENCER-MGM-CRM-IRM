import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

const SHOP_DOMAIN_RE = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;
const DEFAULT_SCOPES = 'read_orders,write_discounts,read_products,read_customers';

export async function GET(request: NextRequest) {
  const shop = (request.nextUrl.searchParams.get('shop') || '').trim().toLowerCase();

  if (!SHOP_DOMAIN_RE.test(shop)) {
    return NextResponse.json(
      {
        error: 'Invalid or missing shop parameter',
        expected: 'your-store.myshopify.com',
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.SHOPIFY_API_KEY?.trim();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/+$/, '');
  const scopes = process.env.SHOPIFY_SCOPES?.trim() || DEFAULT_SCOPES;

  if (!apiKey) {
    return NextResponse.json(
      {
        mode: 'demo',
        message:
          'SHOPIFY_API_KEY is not configured yet. Link this app in your Shopify Dev Dashboard (shopify app config link) and add SHOPIFY_API_KEY + SHOPIFY_API_SECRET to Vercel Env Vars to enable live OAuth installs.',
        shop,
        scopes,
        callbackUrl: `${appUrl}/api/shopify/callback`,
      },
      { status: 200 }
    );
  }

  const nonce = crypto.randomBytes(16).toString('hex');
  const redirectUri = `${appUrl}/api/shopify/callback`;
  const authorizeUrl = new URL(`https://${shop}/admin/oauth/authorize`);
  authorizeUrl.searchParams.set('client_id', apiKey);
  authorizeUrl.searchParams.set('scope', scopes);
  authorizeUrl.searchParams.set('redirect_uri', redirectUri);
  authorizeUrl.searchParams.set('state', nonce);

  const response = NextResponse.redirect(authorizeUrl.toString());
  response.cookies.set('irm_shopify_oauth_state', nonce, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });

  return response;
}
