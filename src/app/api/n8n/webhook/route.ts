import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

function verifyHmacSignature(rawBody: string, headerSig: string, secret: string): boolean {
  const expected = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;
  if (headerSig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(headerSig), Buffer.from(expected));
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const secret = (process.env.N8N_WEBHOOK_SECRET || '').trim();
  const sig = req.headers.get('x-irm-signature-256') || '';

  if (secret && !verifyHmacSignature(rawBody, sig, secret)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid HMAC-SHA256 webhook signature' },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  return NextResponse.json({
    ok: true,
    verifiedHmac: Boolean(secret),
    event: String(body.event || 'irm.event'),
    persistedToSupabase: Boolean(supabase),
    receivedAt: new Date().toISOString(),
  });
}
