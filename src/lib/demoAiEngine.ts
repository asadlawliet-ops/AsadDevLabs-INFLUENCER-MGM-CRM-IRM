import {
  formatMoney,
  getFollowUpCandidates,
  getIrmState,
  moveLeadStage,
  updateLead,
} from '@/data/store';
import type { AiChatMessage } from '@/data/types';

/**
 * Executes a prompt against either the client's BYOK LLM (/api/ai/agent)
 * or the built-in zero-key Interactive Portfolio Sandbox engine.
 */
export async function runIrmAiAgentPrompt(prompt: string): Promise<AiChatMessage> {
  const st = getIrmState();
  const trimmed = prompt.trim();

  // If user configured a live BYOK provider + API key, attempt real Vercel API route first
  if (st.aiConfig.provider !== 'demo' && st.aiConfig.apiKey.trim()) {
    try {
      const res = await fetch('/api/ai/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: st.aiConfig.provider,
          model: st.aiConfig.model,
          apiKey: st.aiConfig.apiKey.trim(),
          prompt: trimmed,
          context: {
            stores: st.stores,
            campaigns: st.campaigns.filter((c) => !c.archived),
            leads: st.leads.filter((l) => !l.archived).map((l) => ({
              id: l.id,
              name: l.name,
              username: l.username,
              storeName: l.storeName,
              campaign: l.campaign,
              stage: l.stage,
              replyStatus: l.replyStatus,
              compensation: l.compensation,
              dealValue: l.dealValue,
              daysSinceSent: l.daysSinceSent,
              reply: l.reply,
              email: l.email,
            })),
          },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          reply?: string;
          toolTrace?: Array<{ tool: string; summary: string }>;
          pendingDraft?: AiChatMessage['pendingDraft'];
        };
        if (data.reply) {
          return {
            id: `ai-${Date.now()}`,
            role: 'assistant',
            timestamp: 'Just now',
            content: data.reply,
            toolTrace: data.toolTrace,
            pendingDraft: data.pendingDraft,
          };
        }
      }
    } catch {
      // Static GitHub Pages or offline mode gracefully falls back to deterministic sandbox
    }
  }

  return runDeterministicSandboxAgent(trimmed);
}

function runDeterministicSandboxAgent(prompt: string): AiChatMessage {
  const st = getIrmState();
  const q = prompt.toLowerCase();
  const activeLeads = st.leads.filter((l) => !l.archived);

  // 1. Draft reply / counter-offer for a creator
  if (
    q.includes('draft') ||
    q.includes('reply') ||
    q.includes('counter') ||
    q.includes('email') ||
    q.includes('mia') ||
    q.includes('elena')
  ) {
    const targetLead =
      activeLeads.find(
        (l) =>
          q.includes(l.name.toLowerCase().split(' ')[0]) ||
          q.includes(l.username.toLowerCase())
      ) ||
      activeLeads.find((l) => l.replyStatus === 'needs_reply') ||
      activeLeads[0];

    const first = targetLead.name.split(' ')[0];
    const draftBody =
      targetLead.id === 102
        ? `Hi ${first},\n\nThanks for getting back to us so quickly! We would love to move forward for Velour Botanicals.\n\nCould we meet at $850 flat fee for 1 IG Reel + 1 TikTok (30-day organic usage) plus a personal 15% Shopify affiliate code (${first.toUpperCase()}15) tracked automatically on every order?\n\nIf that works, I can send over the 1-page brief today.\n\nBest,\n${st.mailConnection.userName}`
        : `Hi ${first},\n\nAppreciate your message about ${targetLead.storeName}! I have attached our full ingredient breakdown and creator brief.\n\nFor 2 IG Reels with 30-day usage rights, our target budget is $1,200 + a 12% custom Shopify discount code. Would you like me to lock in a slot for next week?\n\nBest,\n${st.mailConnection.userName}`;

    return {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      timestamp: 'Just now',
      toolTrace: [
        { tool: 'get_conversation_thread', summary: `Loaded thread for @${targetLead.username}` },
        { tool: 'draft_creator_reply', summary: `Prepared 2-phase approval draft (${targetLead.storeName})` },
      ],
      content: `I inspected @${targetLead.username}'s latest reply under ${targetLead.storeName} and prepared a personalized response below. Review the draft and click Approve & Send to dispatch via ${st.mailConnection.provider.toUpperCase()}.`,
      pendingDraft: {
        leadId: targetLead.id,
        leadName: targetLead.name,
        recipientEmail: targetLead.email,
        subject: `Re: ${first} — ${targetLead.storeName} creator partnership`,
        body: draftBody,
      },
    };
  }

  // 2. Move lead stage mutation
  if (q.includes('move') || q.includes('deal') && (q.includes('@') || q.includes('elena') || q.includes('freya') || q.includes('mia'))) {
    const targetLead =
      activeLeads.find(
        (l) =>
          q.includes(l.name.toLowerCase().split(' ')[0]) ||
          q.includes(l.username.toLowerCase())
      ) || activeLeads.find((l) => l.stage === 'responded');

    if (targetLead) {
      const amountMatch = prompt.match(/\$?(\d{3,5})/);
      const dealValue = amountMatch ? Number(amountMatch[1]) : 1200;
      moveLeadStage(targetLead.id, 'deal');
      updateLead(targetLead.id, {
        dealValue,
        dealStatus: 'partnership',
        compensation: `$${dealValue.toLocaleString()} + 15% Code`,
        shopifyDiscountCode: `${targetLead.name.split(' ')[0].toUpperCase()}15`,
      });
      return {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        timestamp: 'Just now',
        toolTrace: [
          { tool: 'move_influencer_stage', summary: `@${targetLead.username} → Deal (${formatMoney(dealValue)})` },
          { tool: 'trigger_n8n_event', summary: `Queued deal.signed webhook for ${targetLead.storeName}` },
        ],
        content: `Done — moved ${targetLead.name} (@${targetLead.username}) in ${targetLead.storeName} to Deal (Active Partnership) at ${formatMoney(dealValue)} and assigned Shopify code ${targetLead.name.split(' ')[0].toUpperCase()}15.`,
      };
    }
  }

  // 3. Follow-ups audit
  if (q.includes('follow') || q.includes('due') || q.includes('unanswered')) {
    const due = getFollowUpCandidates(activeLeads, st.mailConnection.followupWaitDays);
    const listText = due
      .map(
        (l) =>
          `• ${l.name} (@${l.username}) — ${l.storeName} · Sent ${l.daysSinceSent}d ago`
      )
      .join('\n');
    return {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      timestamp: 'Just now',
      toolTrace: [
        { tool: 'search_influencers', summary: `stage=sent & daysSinceSent>=${st.mailConnection.followupWaitDays}` },
      ],
      content:
        due.length > 0
          ? `Found ${due.length} creators ready for their 3-day follow-up wave:\n\n${listText}\n\nSay "Draft follow-up for ${due[0].name.split(' ')[0]}" or launch the Follow-Up Wave modal.`
          : 'All sent leads are within the 3-day waiting window — zero overdue follow-ups right now.',
    };
  }

  // 4. Default multi-store executive summary
  const byStore = st.stores.map((store) => {
    const sLeads = activeLeads.filter((l) => l.storeId === store.id);
    const waiting = sLeads.filter((l) => l.replyStatus === 'needs_reply').length;
    const dealsVal = sLeads.reduce((acc, l) => acc + (l.dealValue || 0), 0);
    return `• ${store.name} (${store.domain}): ${sLeads.length} creators · ${waiting} awaiting reply · ${formatMoney(dealsVal)} active deals`;
  });

  return {
    id: `ai-${Date.now()}`,
    role: 'assistant',
    timestamp: 'Just now',
    toolTrace: [
      { tool: 'list_stores_and_campaigns', summary: `${st.stores.length} Shopify stores queried` },
      { tool: 'search_influencers', summary: `Aggregated ${activeLeads.length} active creator records` },
    ],
    content: `Here is your live multi-store IRM snapshot:\n\n${byStore.join('\n')}\n\nNext highest-leverage actions: reply to Mia Takahashi (Velour Botanicals, $950 proposal) and Elena Morales (Atelier Solis, requesting budget for 2 Reels).`,
  };
}
