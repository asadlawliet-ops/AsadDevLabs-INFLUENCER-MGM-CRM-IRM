export type Stage = 'outreach' | 'sent' | 'responded' | 'deal';
export type ReplyStatus =
  | 'needs_reply'
  | 'interested'
  | 'negotiating'
  | 'not_interested'
  | 'awaiting_them';
export type DealStatus = 'negotiating' | 'partnership' | 'completed';
export type MailAuthProvider = 'google' | 'microsoft' | 'smtp';
export type AiProviderId = 'demo' | 'gemini' | 'claude' | 'openai';
export type TeamRole = 'admin' | 'developer' | 'editor';
export type AgreementType = 'google_doc' | 'ms_word' | 'pdf';

export type NavPage =
  | 'dashboard'
  | 'campaigns'
  | 'outreach'
  | 'sent'
  | 'responded'
  | 'deal'
  | 'followups'
  | 'templates'
  | 'tasks'
  | 'calendar'
  | 'ai-agent'
  | 'automation'
  | 'settings'
  | 'login';

export interface ShopifyStoreBrand {
  id: string;
  name: string;
  domain: string;
  category: string;
  accent: string;
  senderEmail: string;
  active: boolean;
}

export interface Campaign {
  id: string;
  storeId: string;
  storeName: string;
  name: string;
  color: string;
  status: 'active' | 'paused' | 'draft';
  nicheTag: string;
  template: string;
  startedAt: string;
  lastSentIndex: number;
  archived?: boolean;
  archivedAt?: string;
}

export interface Lead {
  id: number;
  seqNumber: number;
  storeId: string;
  storeName: string;
  campaignId: string;
  campaign: string;
  name: string;
  username: string;
  igUrl?: string;
  ttUrl?: string;
  igFollowers: number;
  ttFollowers: number;
  email: string;
  phone: string;
  niche: string;
  stage: Stage;
  sentAt?: string;
  followUps: number;
  daysSinceSent?: number;
  reply?: string;
  replyStatus?: ReplyStatus;
  repliedAgo?: string;
  dealStatus?: DealStatus;
  dealValue?: number;
  compensation?: string;
  deliverables?: string;
  deliverableUrl?: string;
  deliverableStatus?: 'draft_received' | 'revision_requested' | 'approved_live';
  agreementUrl?: string;
  agreementType?: AgreementType;
  agreementTitle?: string;
  shopifyDiscountCode?: string;
  autoMoved: boolean;
  archived?: boolean;
}

export interface EmailMessage {
  id: string;
  leadId: number;
  storeId: string;
  campaign: string;
  direction: 'outbound' | 'inbound';
  senderName: string;
  senderEmail: string;
  recipientEmail: string;
  subject: string;
  body: string;
  sentLabel: string;
  providerTransport: MailAuthProvider;
  createdAt: string;
}

export interface Template {
  id: string;
  storeId: string;
  name: string;
  type: 'outreach' | 'followup';
  step?: number;
  subject: string;
  body: string;
  sent: number;
  openRate: number;
  replyRate: number;
  updated: string;
}

export interface TaskItem {
  id: number;
  storeId: string;
  title: string;
  due: string;
  priority: 'high' | 'medium' | 'low';
  status: 'todo' | 'progress' | 'done';
  tag: string;
  leadName?: string;
}

export interface CalEvent {
  id: number;
  storeId: string;
  day: number;
  month: number;
  title: string;
  time: string;
  type: 'launch' | 'deliverable' | 'followup' | 'call';
}

export interface MailConnectionState {
  provider: MailAuthProvider;
  connected: boolean;
  demoMode: boolean;
  userName: string;
  email: string;
  businessDomain: string;
  smtpHost: string;
  smtpPort: number;
  imapHost: string;
  imapPort: number;
  dailyLimit: number;
  sentToday: number;
  jitterEnabled: boolean;
  jitterMinSeconds: number;
  jitterMaxSeconds: number;
  followupWaitDays: number;
  autoMoveOnReply: boolean;
  stopSequenceOnReply: boolean;
  ignoreOutOfOffice: boolean;
  lastSyncLabel: string;
}

export interface AiAgentConfig {
  provider: AiProviderId;
  model: string;
  apiKey: string;
  autoDraftReplies: boolean;
  requireHumanApprovalBeforeSend: boolean;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  toolTrace?: Array<{
    tool: string;
    summary: string;
  }>;
  pendingDraft?: {
    leadId: number;
    leadName: string;
    recipientEmail: string;
    subject: string;
    body: string;
    approved?: boolean;
  };
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  status: 'active' | 'invited';
  isOwner: boolean;
}
