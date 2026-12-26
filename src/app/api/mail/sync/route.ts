import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

/** Extracts negotiated rates, agreement links, and deliverable URLs from inbound creator replies. */
function extractReplyIntelligence(text: string) {
  const rateMatch = text.match(/(?:[$€]\s?\d{2,5}(?:[.,]\d{3})*|\d{2,5}\s?(?:USD|EUR))/i);
  const pctMatch = text.match(/\b\d{1,2}%\s*(?:affiliate|commission|rev[- ]?share)?/i);
  const docMatch = text.match(/https?:\/\/(?:docs|drive)\.google\.com\/[^\s)"'>]+/i);
  const videoMatch = text.match(
    /https?:\/\/(?:www\.)?(?:tiktok\.com|instagram\.com\/reel|loom\.com|frame\.io)\/[^\s)"'>]+/i
  );
  const isOoo = /\b(out of office|automatic reply|auto-reply|on vacation)\b/i.test(text);

  return {
    rate: rateMatch?.[0] ?? null,
    commission: pctMatch?.[0] ?? null,
    agreementUrl: docMatch?.[0] ?? null,
    deliverableUrl: videoMatch?.[0] ?? null,
    isOutOfOffice: isOoo,
  };
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { sampleReplyText?: string } | null;
  const parsedSample = body?.sampleReplyText
    ? extractReplyIntelligence(body.sampleReplyText)
    : null;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      mode: 'demo_simulated',
      scannedThreads: 6,
      newRepliesDetected: 0,
      ...(parsedSample ? { extractedIntelligence: parsedSample } : {}),
      note: 'Configure Supabase + OAuth/IMAP in Vercel env vars for live inbox sync.',
    });
  }

  const { data: conn } = await supabase
    .from('irm_mail_connections')
    .select('provider, email, connected')
    .eq('id', 'default')
    .maybeSingle();

  return NextResponse.json({
    ok: true,
    provider: conn?.provider || 'google',
    mailbox: conn?.email || null,
    ...(parsedSample ? { extractedIntelligence: parsedSample } : {}),
    syncedAt: new Date().toISOString(),
  });
}
