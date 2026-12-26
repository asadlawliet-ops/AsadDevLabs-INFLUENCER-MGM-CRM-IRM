'use client';

import { useSyncExternalStore } from 'react';
import {
  DEMO_AI_CONFIG,
  DEMO_CAMPAIGNS,
  DEMO_EVENTS,
  DEMO_LEADS,
  DEMO_MAIL_CONNECTION,
  DEMO_MESSAGES,
  DEMO_STORES,
  DEMO_TASKS,
  DEMO_TEAM,
  DEMO_TEMPLATES,
} from './demoSeed';
import type {
  AiAgentConfig,
  AiChatMessage,
  CalEvent,
  Campaign,
  EmailMessage,
  Lead,
  MailConnectionState,
  ShopifyStoreBrand,
  Stage,
  TaskItem,
  TeamMember,
  Template,
} from './types';

export interface IrmStoreState {
  stores: ShopifyStoreBrand[];
  campaigns: Campaign[];
  leads: Lead[];
  messages: EmailMessage[];
  templates: Template[];
  tasks: TaskItem[];
  events: CalEvent[];
  mailConnection: MailConnectionState;
  aiConfig: AiAgentConfig;
  aiChat: AiChatMessage[];
  team: TeamMember[];
  activeStoreId: string; // 'all' or storeId
}

let state: IrmStoreState = {
  stores: structuredClone(DEMO_STORES),
  campaigns: structuredClone(DEMO_CAMPAIGNS),
  leads: structuredClone(DEMO_LEADS),
  messages: structuredClone(DEMO_MESSAGES),
  templates: structuredClone(DEMO_TEMPLATES),
  tasks: structuredClone(DEMO_TASKS),
  events: structuredClone(DEMO_EVENTS),
  mailConnection: structuredClone(DEMO_MAIL_CONNECTION),
  aiConfig: structuredClone(DEMO_AI_CONFIG),
  aiChat: [
    {
      id: 'welcome-ai',
      role: 'assistant',
      timestamp: 'Just now',
      content:
        'Ready across Velour Botanicals and Atelier Solis. Ask me to audit replies, summarize deal value, move creators between stages, or draft a personalized negotiation reply (all sends pause for your approval).',
    },
  ],
  team: structuredClone(DEMO_TEAM),
  activeStoreId: 'all',
};

const listeners = new Set<() => void>();

function emit() {
  state = { ...state };
  listeners.forEach((fn) => fn());
}

export function getIrmState(): IrmStoreState {
  return state;
}

export function useIrmStore(): IrmStoreState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state
  );
}

export function setActiveStoreFilter(storeId: string) {
  state = { ...state, activeStoreId: storeId };
  emit();
}

export function addShopifyStore(store: Omit<ShopifyStoreBrand, 'id' | 'active'>) {
  const created: ShopifyStoreBrand = {
    ...store,
    id: `store-${Date.now()}`,
    active: true,
  };
  state = { ...state, stores: [...state.stores, created] };
  emit();
  return created;
}

export function createCampaign(input: {
  storeId: string;
  name: string;
  nicheTag: string;
  template: string;
  color: string;
}) {
  const store = state.stores.find((s) => s.id === input.storeId) ?? state.stores[0];
  const created: Campaign = {
    id: `camp-${Date.now()}`,
    storeId: store.id,
    storeName: store.name,
    name: input.name,
    color: input.color,
    status: 'active',
    nicheTag: input.nicheTag,
    template: input.template,
    startedAt: 'Just now',
    lastSentIndex: 0,
  };
  state = { ...state, campaigns: [created, ...state.campaigns] };
  emit();
  return created;
}

export function toggleCampaignStatus(campaignId: string) {
  state = {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? { ...c, status: c.status === 'active' ? 'paused' : 'active' }
        : c
    ),
  };
  emit();
}

export function archiveCampaign(campaignId: string) {
  state = {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId ? { ...c, archived: true, archivedAt: 'Just now' } : c
    ),
    leads: state.leads.map((l) =>
      l.campaignId === campaignId ? { ...l, archived: true } : l
    ),
  };
  emit();
}

export function addLead(lead: Omit<Lead, 'id' | 'seqNumber' | 'autoMoved'>) {
  const nextId = Math.max(0, ...state.leads.map((l) => l.id)) + 1;
  const nextSeq = Math.max(0, ...state.leads.map((l) => l.seqNumber)) + 1;
  const created: Lead = {
    ...lead,
    id: nextId,
    seqNumber: nextSeq,
    autoMoved: false,
  };
  state = { ...state, leads: [created, ...state.leads] };
  emit();
  return created;
}

export function updateLead(leadId: number, patch: Partial<Lead>) {
  state = {
    ...state,
    leads: state.leads.map((l) => (l.id === leadId ? { ...l, ...patch } : l)),
  };
  emit();
}

export function moveLeadStage(leadId: number, stage: Stage) {
  state = {
    ...state,
    leads: state.leads.map((l) => {
      if (l.id !== leadId) return l;
      const next: Lead = { ...l, stage };
      if (stage === 'sent' && !next.sentAt) {
        next.sentAt = 'Just now';
        next.daysSinceSent = 0;
      }
      if (stage === 'deal' && !next.dealStatus) {
        next.dealStatus = 'negotiating';
      }
      return next;
    }),
  };
  emit();
}

export function appendEmailMessage(msg: Omit<EmailMessage, 'id' | 'createdAt'>) {
  const created: EmailMessage = {
    ...msg,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  state = {
    ...state,
    messages: [...state.messages, created],
    mailConnection:
      msg.direction === 'outbound'
        ? {
            ...state.mailConnection,
            sentToday: state.mailConnection.sentToday + 1,
          }
        : state.mailConnection,
  };
  emit();
  return created;
}

export function updateMailConnection(patch: Partial<MailConnectionState>) {
  state = {
    ...state,
    mailConnection: { ...state.mailConnection, ...patch },
  };
  emit();
}

export function updateAiConfig(patch: Partial<AiAgentConfig>) {
  state = {
    ...state,
    aiConfig: { ...state.aiConfig, ...patch },
  };
  emit();
}

export function appendAiChatMessage(msg: AiChatMessage) {
  state = { ...state, aiChat: [...state.aiChat, msg] };
  emit();
}

export function markAiDraftApproved(messageId: string) {
  state = {
    ...state,
    aiChat: state.aiChat.map((m) =>
      m.id === messageId && m.pendingDraft
        ? { ...m, pendingDraft: { ...m.pendingDraft, approved: true } }
        : m
    ),
  };
  emit();
}

export function toggleTaskStatus(taskId: number) {
  state = {
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === taskId
        ? { ...t, status: t.status === 'done' ? 'todo' : 'done' }
        : t
    ),
  };
  emit();
}

export function addTask(input: Omit<TaskItem, 'id'>) {
  const nextId = Math.max(0, ...state.tasks.map((t) => t.id)) + 1;
  state = { ...state, tasks: [{ ...input, id: nextId }, ...state.tasks] };
  emit();
}

export function addTemplate(input: Omit<Template, 'id' | 'sent' | 'openRate' | 'replyRate' | 'updated'>) {
  const created: Template = {
    ...input,
    id: `tpl-${Date.now()}`,
    sent: 0,
    openRate: 0,
    replyRate: 0,
    updated: 'Just now',
  };
  state = { ...state, templates: [created, ...state.templates] };
  emit();
}

export function formatFollowers(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

export function formatMoney(n?: number): string {
  if (!n) return '$0';
  return `$${n.toLocaleString('en-US')}`;
}

export function fillTemplate(
  text: string,
  lead: Lead,
  senderName: string
): string {
  const firstName = lead.name.split(' ')[0] || lead.name;
  return text
    .replace(/\{\{first_name\}\}/g, firstName)
    .replace(/\{\{name\}\}/g, lead.name)
    .replace(/\{\{username\}\}/g, lead.username)
    .replace(/\{\{niche\}\}/g, lead.niche)
    .replace(/\{\{store_name\}\}/g, lead.storeName)
    .replace(/\{\{campaign\}\}/g, lead.campaign)
    .replace(/\{\{sender_name\}\}/g, senderName);
}

export function getFollowUpCandidates(leads: Lead[], waitDays = 3): Lead[] {
  return leads.filter(
    (l) => !l.archived && l.stage === 'sent' && (l.daysSinceSent ?? 0) >= waitDays
  );
}
