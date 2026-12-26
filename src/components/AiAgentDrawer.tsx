'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  KeyRound,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  appendAiChatMessage,
  appendEmailMessage,
  markAiDraftApproved,
  updateAiConfig,
  updateLead,
  useIrmStore,
} from '@/data/store';
import type { AiProviderId } from '@/data/types';
import { runIrmAiAgentPrompt } from '@/lib/demoAiEngine';
import { M3Chip, M3Segmented } from './m3/M3Primitives';

const QUICK_PROMPTS = [
  'Summarize multi-store deal pipeline value',
  'Draft a counter-offer reply for Mia Takahashi',
  'Which creators are due for a 3-day follow-up?',
  'Move @elena.solritual to Deal at $1200',
];

const DEFAULT_MODELS: Record<AiProviderId, string> = {
  demo: 'sandbox-deterministic-v1',
  gemini: 'gemini-2.5-flash',
  claude: 'claude-sonnet-4-5',
  openai: 'gpt-4.1-mini',
};

export function AiAgentSurface({
  initialPrompt,
  onToast,
  compact = false,
  onClose,
}: {
  initialPrompt?: string;
  onToast: (msg: string) => void;
  compact?: boolean;
  onClose?: () => void;
}) {
  const st = useIrmStore();
  const [input, setInput] = useState(initialPrompt || '');
  const [busy, setBusy] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialPrompt) setInput(initialPrompt);
  }, [initialPrompt]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [st.aiChat.length]);

  const sendPrompt = async (text?: string) => {
    const prompt = (text ?? input).trim();
    if (!prompt || busy) return;
    setInput('');
    appendAiChatMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      timestamp: 'Just now',
      content: prompt,
    });
    setBusy(true);
    const reply = await runIrmAiAgentPrompt(prompt);
    appendAiChatMessage(reply);
    setBusy(false);
  };

  const handleApproveDraft = (messageId: string) => {
    const msg = st.aiChat.find((m) => m.id === messageId);
    const draft = msg?.pendingDraft;
    if (!draft || draft.approved) return;
    const lead = st.leads.find((l) => l.id === draft.leadId);
    appendEmailMessage({
      leadId: draft.leadId,
      storeId: lead?.storeId || st.stores[0].id,
      campaign: lead?.campaign || 'General',
      direction: 'outbound',
      senderName: `${st.mailConnection.userName} · ${lead?.storeName || 'AsadDevLabs IRM'}`,
      senderEmail: st.mailConnection.email,
      recipientEmail: draft.recipientEmail,
      subject: draft.subject,
      body: draft.body,
      sentLabel: 'Just now',
      providerTransport: st.mailConnection.provider,
    });
    if (lead) {
      updateLead(lead.id, { replyStatus: 'awaiting_them' });
    }
    markAiDraftApproved(messageId);
    onToast(`Approved & sent AI draft to ${draft.leadName} (${draft.recipientEmail})`);
  };

  return (
    <div
      className={compact ? '' : 'm3-card'}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: compact ? '100%' : 'calc(100vh - 180px)',
        minHeight: 540,
      }}
    >
      <div className="m3-card-head" style={{ flexWrap: 'wrap' }}>
        <div className="row">
          <Bot size={20} color="var(--md-sys-color-primary)" />
          <div>
            <h3 style={{ fontSize: 17 }}>Built-In BYOK IRM AI Agent</h3>
            <div className="faint" style={{ fontSize: 12 }}>
              Talk to your CRM, move deal stages, and draft creator emails with your own API key
            </div>
          </div>
        </div>
        <div className="row">
          <M3Chip tone="success" dot>
            {st.aiConfig.provider === 'demo'
              ? 'Demo Sandbox Active'
              : `${st.aiConfig.provider.toUpperCase()} BYOK`}
          </M3Chip>
          {onClose && (
            <button type="button" className="m3-icon-btn" onClick={onClose} aria-label="Close AI drawer">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* BYOK Provider Bar */}
      <div
        style={{
          padding: '12px 18px',
          borderBottom: '1px solid var(--md-sys-color-outline-variant)',
          background: 'var(--md-sys-color-surface-container-low)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <M3Segmented
            value={st.aiConfig.provider}
            onChange={(next) =>
              updateAiConfig({ provider: next, model: DEFAULT_MODELS[next] })
            }
            options={[
              { value: 'demo', label: 'Demo Sandbox' },
              { value: 'gemini', label: 'Google AI Studio' },
              { value: 'claude', label: 'Claude' },
              { value: 'openai', label: 'OpenAI GPT' },
            ]}
            ariaLabel="AI Provider"
          />
          <span className="row faint" style={{ fontSize: 11.5 }}>
            <ShieldCheck size={13} color="var(--md-ext-success)" /> 2-Phase Send Approval Lock
          </span>
        </div>

        {st.aiConfig.provider !== 'demo' && (
          <div className="grid-2">
            <div className="row">
              <KeyRound size={15} color="var(--md-sys-color-primary)" />
              <input
                type="password"
                className="m3-input"
                value={st.aiConfig.apiKey}
                onChange={(e) => updateAiConfig({ apiKey: e.target.value })}
                placeholder={`Paste your ${st.aiConfig.provider.toUpperCase()} API key (kept in session only)`}
              />
            </div>
            <input
              type="text"
              className="m3-input mono"
              value={st.aiConfig.model}
              onChange={(e) => updateAiConfig({ model: e.target.value })}
              placeholder="Model ID"
            />
          </div>
        )}
      </div>

      {/* Chat Transcript */}
      <div ref={chatScrollRef} style={{ flex: 1, overflowY: 'auto', padding: 18 }} className="stack">
        {st.aiChat.map((msg) => (
          <div
            key={msg.id}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '88%',
              padding: '12px 15px',
              borderRadius: 16,
              background:
                msg.role === 'user'
                  ? 'var(--md-sys-color-primary-container)'
                  : 'var(--md-sys-color-surface-container-high)',
              color:
                msg.role === 'user'
                  ? 'var(--md-sys-color-on-primary-container)'
                  : 'var(--md-sys-color-on-surface)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            }}
          >
            {msg.toolTrace && msg.toolTrace.length > 0 && (
              <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {msg.toolTrace.map((tr, i) => (
                  <M3Chip key={`${msg.id}-tr-${i}`} tone="info">
                    <Wrench size={11} /> <span className="mono">{tr.tool}</span> · {tr.summary}
                  </M3Chip>
                ))}
              </div>
            )}
            <div style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{msg.content}</div>

            {msg.pendingDraft && (
              <div
                className="m3-card m3-card-pad stack"
                style={{
                  marginTop: 12,
                  background: 'var(--md-sys-color-surface-container-lowest)',
                }}
              >
                <div className="row-between">
                  <strong style={{ fontSize: 12.5 }}>
                    Draft Email to {msg.pendingDraft.leadName} ({msg.pendingDraft.recipientEmail})
                  </strong>
                  <M3Chip tone={msg.pendingDraft.approved ? 'success' : 'warning'}>
                    {msg.pendingDraft.approved ? 'Sent' : 'Awaiting Approval'}
                  </M3Chip>
                </div>
                <div className="mono" style={{ fontSize: 12, color: 'var(--md-sys-color-primary)' }}>
                  Subject: {msg.pendingDraft.subject}
                </div>
                <div
                  style={{
                    whiteSpace: 'pre-wrap',
                    fontSize: 12.5,
                    color: 'var(--md-sys-color-on-surface-variant)',
                  }}
                >
                  {msg.pendingDraft.body}
                </div>
                {!msg.pendingDraft.approved && (
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="m3-btn filled sm"
                      onClick={() => handleApproveDraft(msg.id)}
                    >
                      <CheckCircle2 size={13} /> Approve & Send via {st.mailConnection.provider.toUpperCase()}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="faint" style={{ fontSize: 12.5 }}>
            Running IRM agent tools...
          </div>
        )}
      </div>

      {/* Quick Prompts & Input */}
      <div
        style={{
          padding: '12px 18px 16px',
          borderTop: '1px solid var(--md-sys-color-outline-variant)',
          background: 'var(--md-sys-color-surface-container-low)',
        }}
        className="stack"
      >
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              className="m3-btn tonal sm"
              onClick={() => void sendPrompt(qp)}
            >
              <Sparkles size={12} color="var(--md-sys-color-primary)" /> {qp}
            </button>
          ))}
        </div>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt();
          }}
        >
          <input
            type="text"
            className="m3-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your IRM anything or draft a creator reply..."
          />
          <button type="submit" className="m3-btn filled" disabled={busy || !input.trim()}>
            <Send size={14} /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
