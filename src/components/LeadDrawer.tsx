'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  DollarSign,
  ExternalLink,
  FileCheck2,
  Mail,
  Send,
  Sparkles,
  Store,
  Tag,
  Video,
  X,
} from 'lucide-react';
import {
  appendEmailMessage,
  formatFollowers,
  formatMoney,
  moveLeadStage,
  updateLead,
  useIrmStore,
} from '@/data/store';
import type { Lead, Stage } from '@/data/types';
import { M3Avatar, M3Chip, M3Segmented } from './m3/M3Primitives';

const STAGES: Array<{ value: Stage; label: string }> = [
  { value: 'outreach', label: 'Outreach' },
  { value: 'sent', label: 'Sent' },
  { value: 'responded', label: 'Replied' },
  { value: 'deal', label: 'Deal' },
];

export function LeadDrawer({
  lead,
  onClose,
  onToast,
  onAskAi,
}: {
  lead: Lead;
  onClose: () => void;
  onToast: (msg: string) => void;
  onAskAi: (prompt: string) => void;
}) {
  const st = useIrmStore();
  const [replyBody, setReplyBody] = useState('');
  const [tab, setTab] = useState<'thread' | 'deal'>('thread');

  const thread = st.messages.filter((m) => m.leadId === lead.id);

  const handleSendReply = () => {
    if (!replyBody.trim()) return;
    appendEmailMessage({
      leadId: lead.id,
      storeId: lead.storeId,
      campaign: lead.campaign,
      direction: 'outbound',
      senderName: `${st.mailConnection.userName} · ${lead.storeName}`,
      senderEmail: st.mailConnection.email,
      recipientEmail: lead.email,
      subject: `Re: ${lead.name.split(' ')[0]} — ${lead.storeName} collaboration`,
      body: replyBody.trim(),
      sentLabel: 'Just now',
      providerTransport: st.mailConnection.provider,
    });
    if (lead.stage === 'outreach') {
      moveLeadStage(lead.id, 'sent');
    } else if (lead.replyStatus === 'needs_reply') {
      updateLead(lead.id, { replyStatus: 'awaiting_them' });
    }
    setReplyBody('');
    onToast(
      `Reply queued via ${st.mailConnection.provider.toUpperCase()} to ${lead.email}`
    );
  };

  return (
    <div className="m3-scrim" onClick={onClose}>
      <aside className="m3-side-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="m3-card-head">
          <div className="row" style={{ minWidth: 0 }}>
            <M3Avatar name={lead.name} size={42} />
            <div style={{ minWidth: 0 }}>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: 18 }}>{lead.name}</h3>
                <M3Chip tone="primary">
                  <Store size={11} /> {lead.storeName}
                </M3Chip>
              </div>
              <div className="faint" style={{ fontSize: 12.5 }}>
                @{lead.username} · {lead.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="m3-icon-btn"
            onClick={onClose}
            aria-label="Close creator drawer"
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--md-sys-color-outline-variant)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div className="row-between" style={{ flexWrap: 'wrap' }}>
            <M3Segmented
              value={lead.stage}
              onChange={(next) => {
                moveLeadStage(lead.id, next);
                onToast(`Moved ${lead.name} to ${next.toUpperCase()}`);
              }}
              options={STAGES}
              ariaLabel="Creator stage"
            />
            <button
              type="button"
              className="m3-btn primary-tonal sm"
              onClick={() =>
                onAskAi(`Draft a warm negotiation reply for ${lead.name} (@${lead.username})`)
              }
            >
              <Sparkles size={13} /> Draft with AI
            </button>
          </div>

          <div className="row-between" style={{ flexWrap: 'wrap' }}>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <M3Chip>IG {formatFollowers(lead.igFollowers)}</M3Chip>
              <M3Chip>TT {formatFollowers(lead.ttFollowers)}</M3Chip>
              <M3Chip>{lead.niche}</M3Chip>
              {lead.shopifyDiscountCode && (
                <M3Chip tone="success">
                  <Tag size={11} /> Code: {lead.shopifyDiscountCode}
                </M3Chip>
              )}
            </div>
            <M3Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'thread', label: `Email Thread (${thread.length})` },
                { value: 'deal', label: 'Deal & Assets' },
              ]}
              ariaLabel="Drawer section"
            />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
          {tab === 'thread' ? (
            <div className="stack">
              {thread.length === 0 ? (
                <div className="m3-card m3-card-pad" style={{ textAlign: 'center' }}>
                  <Mail size={22} color="var(--md-sys-color-primary)" />
                  <p className="muted" style={{ margin: '8px 0 0', fontSize: 13 }}>
                    No messages sent yet. Use the composer below or launch a campaign batch.
                  </p>
                </div>
              ) : (
                thread.map((m) => (
                  <div
                    key={m.id}
                    className="m3-card m3-card-pad"
                    style={{
                      background:
                        m.direction === 'inbound'
                          ? 'var(--md-sys-color-surface-container-high)'
                          : 'var(--md-sys-color-surface-container-low)',
                    }}
                  >
                    <div className="row-between" style={{ marginBottom: 8 }}>
                      <div className="row" style={{ gap: 8 }}>
                        <M3Chip tone={m.direction === 'inbound' ? 'info' : 'primary'}>
                          {m.direction === 'inbound' ? 'Creator Reply' : 'Outbound'}
                        </M3Chip>
                        <strong style={{ fontSize: 13 }}>{m.senderName}</strong>
                      </div>
                      <span className="faint mono" style={{ fontSize: 11.5 }}>
                        {m.sentLabel} · {m.providerTransport.toUpperCase()}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        marginBottom: 8,
                        color: 'var(--md-sys-color-on-surface)',
                      }}
                    >
                      {m.subject}
                    </div>
                    <div
                      style={{
                        whiteSpace: 'pre-wrap',
                        fontSize: 13,
                        color: 'var(--md-sys-color-on-surface-variant)',
                      }}
                    >
                      {m.body}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="stack">
              <div className="m3-card m3-card-pad stack">
                <div className="row-between">
                  <span className="muted">Agreed Compensation</span>
                  <strong className="num">{lead.compensation || 'Not finalized'}</strong>
                </div>
                <div className="row-between">
                  <span className="muted">Deal Value</span>
                  <strong className="num">{formatMoney(lead.dealValue)}</strong>
                </div>
                <div className="row-between">
                  <span className="muted">Deliverables</span>
                  <span>{lead.deliverables || '1 IG Reel + 1 TikTok'}</span>
                </div>
                <div className="row-between">
                  <span className="muted">Shopify Affiliate Code (n8n)</span>
                  <span className="mono">{lead.shopifyDiscountCode || 'Pending deal.signed'}</span>
                </div>
              </div>

              <div className="m3-card m3-card-pad stack">
                <h4 style={{ fontSize: 14 }}>Auto-Extracted Links</h4>
                <div className="row-between">
                  <span className="row" style={{ fontSize: 13 }}>
                    <FileCheck2 size={15} color="var(--md-sys-color-primary)" />
                    {lead.agreementTitle || 'No agreement URL detected yet'}
                  </span>
                  {lead.agreementUrl && (
                    <M3Chip tone="success">
                      <CheckCircle2 size={11} /> Linked
                    </M3Chip>
                  )}
                </div>
                <div className="row-between">
                  <span className="row" style={{ fontSize: 13 }}>
                    <Video size={15} color="var(--md-sys-color-primary)" />
                    {lead.deliverableUrl ? 'Creator draft / live post attached' : 'Awaiting video deliverable'}
                  </span>
                  {lead.deliverableStatus && (
                    <M3Chip tone="info">{lead.deliverableStatus.replace('_', ' ')}</M3Chip>
                  )}
                </div>
              </div>

              <div className="m3-card m3-card-pad stack">
                <h4 style={{ fontSize: 14 }}>Quick Deal Value Update</h4>
                <div className="row">
                  <DollarSign size={16} color="var(--md-sys-color-primary)" />
                  <input
                    type="number"
                    className="m3-input num"
                    defaultValue={lead.dealValue || 1000}
                    onBlur={(e) => {
                      const val = Number(e.target.value) || 0;
                      updateLead(lead.id, {
                        dealValue: val,
                        compensation: `$${val.toLocaleString()} + 15% Affiliate`,
                      });
                      onToast(`Updated deal value for ${lead.name} to ${formatMoney(val)}`);
                    }}
                  />
                </div>
                <div className="row" style={{ gap: 8 }}>
                  {lead.igUrl && (
                    <a
                      href={lead.igUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="m3-btn tonal sm"
                      style={{ textDecoration: 'none' }}
                    >
                      Instagram <ExternalLink size={12} />
                    </a>
                  )}
                  {lead.ttUrl && (
                    <a
                      href={lead.ttUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="m3-btn tonal sm"
                      style={{ textDecoration: 'none' }}
                    >
                      TikTok <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--md-sys-color-outline-variant)',
            background: 'var(--md-sys-color-surface-container-low)',
          }}
        >
          <textarea
            className="m3-textarea"
            rows={3}
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder={`Write a direct reply to ${lead.name} via ${st.mailConnection.provider.toUpperCase()}...`}
          />
          <div className="row-between" style={{ marginTop: 10 }}>
            <span className="faint" style={{ fontSize: 12 }}>
              Sending from <span className="mono">{st.mailConnection.email}</span>
            </span>
            <button
              type="button"
              className="m3-btn filled sm"
              disabled={!replyBody.trim()}
              onClick={handleSendReply}
            >
              <Send size={13} /> Send Reply
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
