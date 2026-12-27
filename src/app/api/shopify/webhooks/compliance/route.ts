import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

const SUPPORTED_TOPICS = new Set([
  'customers/data_request',
  'customers/redact',
  'shop/redact',
  'orders/paid',
]);

function verifyWebhookHmac(rawBody: string, headerHmac: string, secret: string): boolean {
  if (!headerHmac || !secret) return false;
  const computed = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('base64');
  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(headerHmac, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const apiSecret = process.env.SHOPIFY_API_SECRET?.trim() || '';
  const hmacHeader = request.headers.get('x-shopify-hmac-sha256') || '';
  const topic = (request.headers.get('x-shopify-topic') || '').toLowerCase();
  const shopDomain = request.headers.get('x-shopify-shop-domain') || '';

  const rawBody = await request.text();

  if (!apiSecret) {
    return NextResponse.json(
      { error: 'SHOPIFY_API_SECRET is not configured on this deployment' },
      { status: 500 }
    );
  }

  if (!verifyWebhookHmac(rawBody, hmacHeader, apiSecret)) {
    return NextResponse.json({ error: 'Invalid Shopify webhook HMAC signature' }, { status: 401 });
  }

  if (!SUPPORTED_TOPICS.has(topic)) {
    return NextResponse.json({ ok: true, ignored: true, topic, shopDomain }, { status: 200 });
  }

  // Acknowledge mandatory GDPR compliance & orders/paid webhooks within Shopify's 5s SLA.
  return NextResponse.json(
    {
      ok: true,
      received: true,
      topic,
      shopDomain,
    },
    { status: 200 }
  );
}
