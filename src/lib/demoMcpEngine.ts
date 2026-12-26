import { getFollowUpCandidates, getIrmState, moveLeadStage } from '@/data/store';
import type { Stage } from '@/data/types';

export interface McpToolSpec {
  name: string;
  title: string;
  mode: 'read' | 'write' | 'gated';
  description: string;
  sampleArgs: Record<string, unknown>;
}

export const IRM_MCP_TOOLS: McpToolSpec[] = [
  {
    name: 'list_stores_and_campaigns',
    title: 'List Shopify Stores & Campaigns',
    mode: 'read',
    description: 'Returns all connected Shopify brand stores and isolated influencer campaign metrics.',
    sampleArgs: { includeArchived: false },
  },
  {
    name: 'search_influencers',
    title: 'Search Creators by Store / Stage',
    mode: 'read',
    description: 'Filter creators across Velour Botanicals, Atelier Solis, or all stores by stage or reply status.',
    sampleArgs: { storeId: 'store-velour', stage: 'responded' },
  },
  {
    name: 'get_conversation_thread',
    title: 'Get Creator Email Thread',
    mode: 'read',
    description: 'Fetches full outbound/inbound messages plus extracted rate, agreement, and deliverable links.',
    sampleArgs: { leadId: 102 },
  },
  {
    name: 'list_followup_candidates',
    title: 'List Due Follow-Ups',
    mode: 'read',
    description: 'Returns sent creators past the 3-day reply threshold ready for automated follow-up.',
    sampleArgs: { minDaysSinceSent: 3 },
  },
  {
    name: 'move_influencer_stage',
    title: 'Advance Creator Deal Stage',
    mode: 'write',
    description: 'Moves an influencer across outreach -> sent -> responded -> deal with audit trace.',
    sampleArgs: { leadId: 202, stage: 'deal' },
  },
  {
    name: 'draft_or_send_outreach',
    title: '2-Phase Draft / Send Gate',
    mode: 'gated',
    description: 'Creates a payload-bound preview draft first; requires explicit confirmation before live dispatch.',
    sampleArgs: { leadId: 104, mode: 'draft_only' },
  },
  {
    name: 'trigger_n8n_event',
    title: 'Emit Signed n8n Event',
    mode: 'write',
    description: 'Dispatches an HMAC-SHA256 signed webhook event to n8n (e.g., auto-create Shopify affiliate code).',
    sampleArgs: { event: 'deal.signed', leadId: 101, storeId: 'store-velour' },
  },
];

/** Executes a live JSON-RPC 2.0 MCP tool call locally against the reactive store for the interactive playground. */
export function simulateMcpRpcCall(toolName: string, args: Record<string, unknown>) {
  const st = getIrmState();
  const activeLeads = st.leads.filter((l) => !l.archived);

  let result: unknown;
  switch (toolName) {
    case 'list_stores_and_campaigns': {
      result = {
        stores: st.stores,
        campaigns: st.campaigns
          .filter((c) => (args.includeArchived ? true : !c.archived))
          .map((c) => {
            const cLeads = st.leads.filter((l) => l.campaignId === c.id);
            return {
              ...c,
              totalLeads: cLeads.length,
              replied: cLeads.filter((l) => l.stage === 'responded' || l.stage === 'deal').length,
              deals: cLeads.filter((l) => l.stage === 'deal').length,
            };
          }),
      };
      break;
    }
    case 'search_influencers': {
      const filtered = activeLeads.filter((l) => {
        if (args.storeId && args.storeId !== 'all' && l.storeId !== args.storeId) return false;
        if (args.stage && l.stage !== args.stage) return false;
        return true;
      });
      result = {
        count: filtered.length,
        influencers: filtered.map((l) => ({
          id: l.id,
          name: l.name,
          username: `@${l.username}`,
          store: l.storeName,
          stage: l.stage,
          replyStatus: l.replyStatus ?? null,
          compensation: l.compensation ?? null,
          dealValue: l.dealValue ?? null,
        })),
      };
      break;
    }
    case 'get_conversation_thread': {
      const leadId = Number(args.leadId || 102);
      const lead = activeLeads.find((l) => l.id === leadId) ?? activeLeads[0];
      const msgs = st.messages.filter((m) => m.leadId === lead.id);
      result = {
        lead: { id: lead.id, name: lead.name, store: lead.storeName, stage: lead.stage },
        messageCount: msgs.length,
        messages: msgs,
      };
      break;
    }
    case 'list_followup_candidates': {
      const days = Number(args.minDaysSinceSent ?? 3);
      const due = getFollowUpCandidates(activeLeads, days);
      result = {
        waitDaysThreshold: days,
        dueCount: due.length,
        candidates: due.map((l) => ({
          id: l.id,
          name: l.name,
          store: l.storeName,
          daysSinceSent: l.daysSinceSent,
        })),
      };
      break;
    }
    case 'move_influencer_stage': {
      const leadId = Number(args.leadId || 202);
      const stage = (args.stage as Stage) || 'deal';
      const lead = activeLeads.find((l) => l.id === leadId);
      if (lead) moveLeadStage(lead.id, stage);
      result = {
        ok: Boolean(lead),
        leadId,
        newStage: stage,
        audit: 'Stage updated via MCP JSON-RPC 2.0 tool call',
      };
      break;
    }
    case 'draft_or_send_outreach': {
      const leadId = Number(args.leadId || 104);
      const lead = activeLeads.find((l) => l.id === leadId) ?? activeLeads[0];
      result = {
        phase: 'DRAFT_PREVIEW_REQUIRED',
        safetyGate: '2-Phase HMAC confirmation required before live dispatch',
        recipient: lead.email,
        store: lead.storeName,
        transport: st.mailConnection.provider,
        previewSubject: `${lead.name.split(' ')[0]} — ${lead.storeName} creator collab`,
      };
      break;
    }
    case 'trigger_n8n_event': {
      const leadId = Number(args.leadId || 101);
      const lead = activeLeads.find((l) => l.id === leadId) ?? activeLeads[0];
      result = {
        dispatched: true,
        event: String(args.event || 'deal.signed'),
        endpoint: 'POST /api/n8n/webhook',
        signatureHeader: 'x-irm-signature-256: sha256=demo_hmac_verified',
        payload: {
          store: lead.storeName,
          creator: `@${lead.username}`,
          shopifyDiscountCode: lead.shopifyDiscountCode || 'CREATOR15',
          dealValue: lead.dealValue || 1450,
        },
      };
      break;
    }
    default:
      result = { error: `Unknown tool: ${toolName}` };
  }

  return {
    request: {
      jsonrpc: '2.0',
      id: `req_${Date.now().toString().slice(-4)}`,
      method: 'tools/call',
      params: { name: toolName, arguments: args },
    },
    response: {
      jsonrpc: '2.0',
      id: `req_${Date.now().toString().slice(-4)}`,
      result: {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      },
    },
  };
}
