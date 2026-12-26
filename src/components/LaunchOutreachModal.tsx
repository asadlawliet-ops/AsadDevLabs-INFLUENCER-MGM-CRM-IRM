'use client';

import React, { useState } from 'react';
import { CheckCircle2, Rocket, ShieldCheck, Shuffle, Store, X } from 'lucide-react';
import {
  appendEmailMessage,
  fillTemplate,
  getFollowUpCandidates,
  moveLeadStage,
  useIrmStore,
} from '@/data/store';
import { M3Chip, M3Segmented, M3Switch } from './m3/M3Primitives';

export function LaunchOutreachModal({
  initialMode = 'outreach',
  onClose,
  onToast,
}: {
  initialMode?: 'outreach' | 'followup';
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const st = useIrmStore();
  const [mode, setMode] = useState<'outreach' | 'followup'>(initialMode);
  const activeCampaigns = st.campaigns.filter((c) => !c.archived);
  const [campaignId, setCampaignId] = useState(activeCampaigns[0]?.id || '');
  const [jitterOn, setJitterOn] = useState(st.mailConnection.jitterEnabled);

  const selectedCamp = activeCampaigns.find((c) => c.id === campaignId) ?? activeCampaigns[0];
  const templates = st.templates.filter((t) => t.type === mode);
  const [templateId, setTemplateId] = useState(templates[0]?.id || st.templates[0]?.id || '');
  const selectedTpl =
    st.templates.find((t) => t.id === templateId) ?? templates[0] ?? st.templates[0];

  const targets =
    mode === 'outreach'
      ? st.leads.filter(
          (l) => !l.archived && l.stage === 'outreach' && l.campaignId === selectedCamp?.id
        )
      : getFollowUpCandidates(st.leads, st.mailConnection.followupWaitDays).filter(
          (l) => !selectedCamp || l.campaignId === selectedCamp.id
        );

  const previewLead = targets[0] ?? st.leads[0];

  const handleDispatch = () => {
    if (targets.length === 0) {
      onToast('No eligible creators in this campaign batch right now.');
      return;
    }
    targets.forEach((lead) => {
      appendEmailMessage({
        leadId: lead.id,
        storeId: lead.storeId,
        campaign: lead.campaign,
        direction: 'outbound',
        senderName: `${st.mailConnection.userName} · ${lead.storeName}`,
        senderEmail: st.mailConnection.email,
        recipientEmail: lead.email,
        subject: fillTemplate(selectedTpl.subject, lead, st.mailConnection.userName),
        body: fillTemplate(selectedTpl.body, lead, st.mailConnection.userName),
        sentLabel: 'Just now',
        providerTransport: st.mailConnection.provider,
      });
      if (mode === 'outreach') {
        moveLeadStage(lead.id, 'sent');
      }
    });
    onToast(
      `Dispatched ${targets.length} ${mode} email(s) for ${selectedCamp?.storeName} with ${jitterOn ? '60–120s anti-spam jitter' : 'direct queue'}.`
    );
    onClose();
  };

  return (
    <div className="m3-scrim center" onClick={onClose}>
      <div className="m3-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="m3-card-head">
          <div className="row">
            <Rocket size={18} color="var(--md-sys-color-primary)" />
            <h3 style={{ fontSize: 18 }}>Launch Multi-Store Outreach Wave</h3>
          </div>
          <button type="button" className="m3-icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: 20, overflowY: 'auto' }} className="stack">
          <div className="row-between" style={{ flexWrap: 'wrap' }}>
            <M3Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'outreach', label: 'First Outreach' },
                { value: 'followup', label: '3-Day Follow-Up' },
              ]}
              ariaLabel="Wave mode"
            />
            <M3Chip tone="success" dot>
              Transport: {st.mailConnection.provider.toUpperCase()}
            </M3Chip>
          </div>

          <div className="grid-2">
            <div>
              <label className="m3-field-label">Target Store Campaign</label>
              <select
                className="m3-select"
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
              >
                {activeCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.storeName} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="m3-field-label">Email Template</label>
              <select
                className="m3-select"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                {st.templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className="m3-card m3-card-pad row-between"
            style={{ background: 'var(--md-sys-color-surface-container-low)' }}
          >
            <div className="row">
              <Shuffle size={16} color="var(--md-sys-color-primary)" />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>
                  Humanized 60–120s Send Jitter
                </div>
                <div className="faint" style={{ fontSize: 12 }}>
                  Protects sender reputation across Gmail API, Microsoft Graph, and custom SMTP.
                </div>
              </div>
            </div>
            <M3Switch
              checked={jitterOn}
              onChange={setJitterOn}
              ariaLabel="Toggle anti-spam jitter"
            />
          </div>

          {previewLead && selectedTpl && (
            <div className="m3-card m3-card-pad stack">
              <div className="row-between">
                <span className="row" style={{ fontSize: 12.5, fontWeight: 600 }}>
                  <Store size={14} color="var(--md-sys-color-primary)" />
                  Live Merge Preview ({previewLead.name} · @{previewLead.username})
                </span>
                <M3Chip tone="primary">{targets.length} eligible</M3Chip>
              </div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--md-sys-color-primary)' }}>
                Subject: {fillTemplate(selectedTpl.subject, previewLead, st.mailConnection.userName)}
              </div>
              <div
                style={{
                  whiteSpace: 'pre-wrap',
                  fontSize: 12.5,
                  color: 'var(--md-sys-color-on-surface-variant)',
                  background: 'var(--md-sys-color-surface-container-lowest)',
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid var(--md-sys-color-outline-variant)',
                }}
              >
                {fillTemplate(selectedTpl.body, previewLead, st.mailConnection.userName)}
              </div>
            </div>
          )}
        </div>

        <div
          className="row-between"
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--md-sys-color-outline-variant)',
            background: 'var(--md-sys-color-surface-container-low)',
          }}
        >
          <span className="row faint" style={{ fontSize: 12 }}>
            <ShieldCheck size={14} color="var(--md-ext-success)" />
            Daily cap: {st.mailConnection.sentToday}/{st.mailConnection.dailyLimit} used
          </span>
          <div className="row">
            <button type="button" className="m3-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="m3-btn filled"
              disabled={targets.length === 0}
              onClick={handleDispatch}
            >
              <CheckCircle2 size={14} /> Send {targets.length} Creator Email(s)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
