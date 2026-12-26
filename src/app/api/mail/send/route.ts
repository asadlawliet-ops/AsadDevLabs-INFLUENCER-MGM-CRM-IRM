import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

interface SendLeadPayload {
  id: number;
  email: string;
  subject: string;
  body: string;
  inReplyTo?: string;
}

interface SendBatchPayload {
  transport: 'google' | 'microsoft' | 'smtp';
  leads: SendLeadPayload[];
}

function parseSendBatch(raw: unknown): SendBatchPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const transport =
    obj.transport === 'microsoft' || obj.transport === 'smtp' ? obj.transport : 'google';
  if (!Array.isArray(obj.leads) || obj.leads.length === 0 || obj.leads.length > 50) return null;
  const leads: SendLeadPayload[] = [];
  for (const item of obj.leads) {
    if (!item || typeof item !== 'object') return null;
    const row = item as Record<string, unknown>;
    if (
      typeof row.id !== 'number' ||
      typeof row.email !== 'string' ||
      !row.email.includes('@') ||
      typeof row.subject !== 'string' ||
      !row.subject.trim() ||
      typeof row.body !== 'string' ||
      !row.body.trim()
    ) {
      return null;
    }
    leads.push({
      id: row.id,
      email: row.email.trim(),
      subject: row.subject,
      body: row.body,
      inReplyTo: typeof row.inReplyTo === 'string' ? row.inReplyTo : undefined,
    });
  }
  return { transport, leads };
}

function buildRfc2822Base64Url(params: {
  from: string;
  to: string;
  subject: string;
  body: string;
  inReplyTo?: string;
}): string {
  const headers = [
    `From: ${params.from}`,
    `To: ${params.to}`,
    `Subject: ${params.subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    ...(params.inReplyTo ? [`In-Reply-To: ${params.inReplyTo}`, `References: ${params.inReplyTo}`] : []),
    '',
    params.body,
  ].join('\r\n');
  return Buffer.from(headers, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function POST(req: NextRequest) {
  const payload = parseSendBatch(await req.json().catch(() => null));
  if (!payload) {
    return NextResponse.json(
      { ok: false, error: 'Invalid send payload' },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      mode: 'demo_simulated',
      transport: payload.transport,
      sentCount: payload.leads.length,
      jitterSeconds: Math.floor(60 + Math.random() * 61),
    });
  }

  const { data: conn } = await supabase
    .from('irm_mail_connections')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();

  if (!conn) {
    return NextResponse.json(
      { ok: false, error: 'No connected mailbox found in irm_mail_connections.' },
      { status: 400 }
    );
  }

  const results: Array<{ leadId: number; ok: boolean; transport: string; error?: string }> = [];

  for (const item of payload.leads) {
    try {
      if (conn.provider === 'google' && conn.access_token) {
        const raw = buildRfc2822Base64Url({
          from: `${conn.user_name} <${conn.email}>`,
          to: item.email,
          subject: item.subject,
          body: item.body,
          inReplyTo: item.inReplyTo,
        });
        const resp = await fetch(
          'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${conn.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ raw }),
          }
        );
        if (!resp.ok) throw new Error(`Gmail API HTTP ${resp.status}`);
        results.push({ leadId: item.id, ok: true, transport: 'google' });
      } else if (conn.provider === 'microsoft' && conn.access_token) {
        const resp = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${conn.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              subject: item.subject,
              body: { contentType: 'Text', content: item.body },
              toRecipients: [{ emailAddress: { address: item.email } }],
            },
            saveToSentItems: true,
          }),
        });
        if (!resp.ok) throw new Error(`Microsoft Graph HTTP ${resp.status}`);
        results.push({ leadId: item.id, ok: true, transport: 'microsoft' });
      } else if (conn.smtp_host && conn.smtp_user && conn.smtp_pass) {
        const transporter = nodemailer.createTransport({
          host: conn.smtp_host,
          port: Number(conn.smtp_port || 587),
          secure: Number(conn.smtp_port) === 465,
          auth: { user: conn.smtp_user, pass: conn.smtp_pass },
        });
        await transporter.sendMail({
          from: `"${conn.user_name}" <${conn.email}>`,
          to: item.email,
          subject: item.subject,
          text: item.body,
          ...(item.inReplyTo ? { inReplyTo: item.inReplyTo, references: item.inReplyTo } : {}),
        });
        results.push({ leadId: item.id, ok: true, transport: 'smtp' });
      } else {
        throw new Error('Mailbox credentials incomplete for selected transport.');
      }
    } catch (err) {
      results.push({
        leadId: item.id,
        ok: false,
        transport: String(conn.provider || payload.transport),
        error: err instanceof Error ? err.message : 'Send failed',
      });
    }
  }

  return NextResponse.json({
    ok: results.every((r) => r.ok),
    sentCount: results.filter((r) => r.ok).length,
    results,
  });
}
