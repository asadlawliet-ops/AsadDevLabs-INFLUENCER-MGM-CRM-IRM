import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface AgentPayload {
  provider: 'gemini' | 'claude' | 'openai';
  model: string;
  apiKey: string;
  prompt: string;
  context?: Record<string, unknown>;
}

function parseAgentPayload(raw: unknown): AgentPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.provider !== 'gemini' && obj.provider !== 'claude' && obj.provider !== 'openai') {
    return null;
  }
  if (
    typeof obj.model !== 'string' ||
    !obj.model.trim() ||
    typeof obj.apiKey !== 'string' ||
    obj.apiKey.trim().length < 8 ||
    typeof obj.prompt !== 'string' ||
    !obj.prompt.trim() ||
    obj.prompt.length > 4000
  ) {
    return null;
  }
  return {
    provider: obj.provider,
    model: obj.model.trim(),
    apiKey: obj.apiKey.trim(),
    prompt: obj.prompt.trim(),
    context: obj.context && typeof obj.context === 'object' ? (obj.context as Record<string, unknown>) : undefined,
  };
}

export async function POST(req: NextRequest) {
  const payload = parseAgentPayload(await req.json().catch(() => null));
  if (!payload) {
    return NextResponse.json(
      { ok: false, error: 'Invalid BYOK AI request payload' },
      { status: 400 }
    );
  }

  const { provider, model, apiKey, prompt, context } = payload;
  const systemPrompt = [
    'You are the built-in AI Agent inside AsadDevLabs Multi-Store Shopify Influencer CRM/IRM.',
    'Analyze the provided stores, campaigns, and creators concisely.',
    'Never send emails directly; when asked to draft an influencer reply, return clear copy for human approval.',
    context ? `Workspace JSON context:\n${JSON.stringify(context).slice(0, 12000)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    let reply = '';

    if (provider === 'gemini') {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
          }),
        }
      );
      if (!resp.ok) throw new Error(`Gemini API HTTP ${resp.status}`);
      const data = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response returned from Gemini.';
    } else if (provider === 'claude') {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          system: systemPrompt,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!resp.ok) throw new Error(`Anthropic API HTTP ${resp.status}`);
      const data = (await resp.json()) as { content?: Array<{ text?: string }> };
      reply = data.content?.[0]?.text || 'No response returned from Claude.';
    } else {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!resp.ok) throw new Error(`OpenAI API HTTP ${resp.status}`);
      const data = (await resp.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      reply = data.choices?.[0]?.message?.content || 'No response returned from OpenAI.';
    }

    return NextResponse.json({
      ok: true,
      provider,
      model,
      reply,
      toolTrace: [{ tool: `byok_${provider}`, summary: `Answered via ${model}` }],
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'BYOK provider call failed' },
      { status: 502 }
    );
  }
}
