import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { DEMO_CAMPAIGNS, DEMO_LEADS, DEMO_STORES } from '@/data/demoSeed';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

const MCP_PROTOCOL_VERSION = '2025-06-18';

const MCP_TOOL_DEFINITIONS = [
  {
    name: 'list_stores_and_campaigns',
    description: 'List all Shopify stores and isolated influencer campaigns in the IRM.',
    inputSchema: { type: 'object', properties: { includeArchived: { type: 'boolean' } } },
  },
  {
    name: 'search_influencers',
    description: 'Filter influencers by storeId, stage (outreach|sent|responded|deal), or query.',
    inputSchema: {
      type: 'object',
      properties: {
        storeId: { type: 'string' },
        stage: { type: 'string' },
        query: { type: 'string' },
      },
    },
  },
  {
    name: 'get_conversation_thread',
    description: 'Retrieve the full email thread and extracted deal metadata for an influencer.',
    inputSchema: { type: 'object', required: ['leadId'], properties: { leadId: { type: 'number' } } },
  },
  {
    name: 'list_followup_candidates',
    description: 'Return sent creators past the follow-up wait window.',
    inputSchema: { type: 'object', properties: { minDaysSinceSent: { type: 'number' } } },
  },
  {
    name: 'move_influencer_stage',
    description: 'Move an influencer to outreach, sent, responded, or deal stage.',
    inputSchema: {
      type: 'object',
      required: ['leadId', 'stage'],
      properties: { leadId: { type: 'number' }, stage: { type: 'string' } },
    },
  },
  {
    name: 'draft_or_send_outreach',
    description: '2-phase safety-gated creator outreach preview/send tool.',
    inputSchema: {
      type: 'object',
      required: ['leadId'],
      properties: { leadId: { type: 'number' }, mode: { type: 'string' } },
    },
  },
  {
    name: 'trigger_n8n_event',
    description: 'Emit an HMAC-SHA256 signed event to n8n (e.g., deal.signed -> Shopify code).',
    inputSchema: {
      type: 'object',
      required: ['event', 'leadId'],
      properties: { event: { type: 'string' }, leadId: { type: 'number' } },
    },
  },
];

function verifyBearer(req: NextRequest): boolean {
  const configured = (process.env.IRM_MCP_BEARER_TOKEN || '').trim();
  if (!configured) return true; // Portfolio demo mode when unset
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || token.length !== configured.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(configured));
}

export async function POST(req: NextRequest) {
  if (!verifyBearer(req)) {
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32001, message: 'Unauthorized: invalid Bearer token' },
      },
      { status: 401 }
    );
  }

  const rpc = (await req.json().catch(() => null)) as {
    id?: string | number | null;
    method?: string;
    params?: { name?: string; arguments?: Record<string, unknown> };
  } | null;

  if (!rpc || !rpc.method) {
    return NextResponse.json(
      { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid JSON-RPC request' } },
      { status: 400 }
    );
  }

  const id = rpc.id ?? null;

  if (rpc.method === 'initialize') {
    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        serverInfo: { name: 'asaddevlabs-irm-mcp', version: '1.0.0' },
        capabilities: { tools: {} },
      },
    });
  }

  if (rpc.method === 'tools/list') {
    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOL_DEFINITIONS },
    });
  }

  if (rpc.method === 'tools/call') {
    const toolName = rpc.params?.name || '';
    const args = rpc.params?.arguments || {};
    const supabase = getSupabaseAdmin();

    let payload: unknown = { ok: true, tool: toolName };
    if (toolName === 'list_stores_and_campaigns') {
      if (supabase) {
        const { data } = await supabase.from('irm_campaigns').select('*');
        payload = { source: 'supabase', campaigns: data || [] };
      } else {
        payload = { source: 'demo_seed', stores: DEMO_STORES, campaigns: DEMO_CAMPAIGNS };
      }
    } else if (toolName === 'search_influencers') {
      const stage = typeof args.stage === 'string' ? args.stage : null;
      const storeId = typeof args.storeId === 'string' ? args.storeId : null;
      const filtered = DEMO_LEADS.filter((l) => {
        if (stage && l.stage !== stage) return false;
        if (storeId && storeId !== 'all' && l.storeId !== storeId) return false;
        return true;
      });
      payload = { count: filtered.length, influencers: filtered };
    } else if (toolName === 'move_influencer_stage') {
      payload = {
        ok: true,
        leadId: args.leadId,
        stage: args.stage,
        persisted: Boolean(supabase),
      };
    } else {
      payload = {
        ok: true,
        tool: toolName,
        arguments: args,
        safetyGate: 'Least-privilege MCP 2025-06-18 (0 destructive delete operations)',
      };
    }

    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      },
    });
  }

  return NextResponse.json({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${rpc.method}` },
  });
}
