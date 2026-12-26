'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  Plus,
  Rocket,
  Search,
  Sparkles,
  Store,
  Tag,
} from 'lucide-react';
import {
  addLead,
  formatFollowers,
  formatMoney,
  getFollowUpCandidates,
  moveLeadStage,
  useIrmStore,
} from '@/data/store';
import type { Lead, Stage } from '@/data/types';
import { M3Avatar, M3Chip, M3Segmented } from '../m3/M3Primitives';

const STAGE_TITLES: Record<Stage | 'followups', { title: string; sub: string }> = {
  outreach: {
    title: 'Outreach Queue',
    sub: 'Uncontacted creators segmented by Shopify store campaign, ready for jittered dispatch.',
  },
  sent: {
    title: 'Emails Sent',
    sub: 'Delivered pitches tracked across Gmail API, Microsoft Graph, and custom SMTP/IMAP.',
  },
  responded: {
    title: 'Responded & Negotiation',
    sub: 'Auto-triaged creator replies with extracted rates, agreements, and AI draft assist.',
  },
  deal: {
    title: 'Active Deals & Partnerships',
    sub: 'Signed collaborations, deliverable links, and n8n-generated Shopify affiliate codes.',
  },
  followups: {
    title: 'Follow-Ups Due',
    sub: 'Sent creators who have not replied past your automated waiting window.',
  },
};

export function PipelineView({
  viewMode,
  onOpenLead,
  onLaunch,
  onToast,
  onAskAi,
}: {
  viewMode: Stage | 'followups';
  onOpenLead: (lead: Lead) => void;
  onLaunch: (mode: 'outreach' | 'followup') => void;
  onToast: (msg: string) => void;
  onAskAi: (prompt: string) => void;
}) {
  const st = useIrmStore();
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [niche, setNiche] = useState('Skincare');
  const [campaignId, setCampaignId] = useState(st.campaigns[0]?.id || '');

  const rows = useMemo(() => {
    const base =
      viewMode === 'followups'
        ? getFollowUpCandidates(st.leads, st.mailConnection.followupWaitDays)
        : st.leads.filter((l) => !l.archived && l.stage === viewMode);

    return base.filter((l) => {
      if (st.activeStoreId !== 'all' && l.storeId !== st.activeStoreId) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        l.username.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.storeName.toLowerCase().includes(q) ||
        l.niche.toLowerCase().includes(q)
      );
    });
  }, [st.leads, st.activeStoreId, st.mailConnection.followupWaitDays, viewMode, query]);

  const handleAddCreator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const camp = st.campaigns.find((c) => c.id === campaignId) ?? st.campaigns[0];
    const cleanHandle = username.trim().replace(/^@/, '') || name.toLowerCase().replace(/\s+/g, '.');
    addLead({
      storeId: camp.storeId,
      storeName: camp.storeName,
      campaignId: camp.id,
      campaign: camp.name,
      name: name.trim(),
      username: cleanHandle,
      igUrl: `https://instagram.com/${cleanHandle}`,
      ttUrl: `https://tiktok.com/@${cleanHandle}`,
      igFollowers: 85000,
      ttFollowers: 120000,
      email: email.trim(),
      phone: '+1 (555) 010-2040',
      niche: niche.trim() || camp.nicheTag,
      stage: viewMode === 'followups' ? 'sent' : viewMode,
      followUps: 0,
      daysSinceSent: viewMode === 'followups' ? 4 : undefined,
    });
    setName('');
    setUsername('');
    setEmail('');
    setShowAdd(false);
    onToast(`Added ${name.trim()} to ${camp.storeName} (${camp.name})`);
  };

  const handleExportCsv = () => {
    const header = ['Name', 'Handle', 'Email', 'Store', 'Campaign', 'Stage', 'DealValue', 'Code'];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          `"${r.name}"`,
          `"@${r.username}"`,
          r.email,
          `"${r.storeName}"`,
          `"${r.campaign}"`,
          r.stage,
          r.dealValue || 0,
          r.shopifyDiscountCode || '',
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `asaddevlabs-irm-${viewMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(`Exported ${rows.length} creator(s) to CSV`);
  };

  const meta = STAGE_TITLES[viewMode];

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">{meta.title}</h1>
          <p className="page-sub">{meta.sub}</p>
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="m3-btn tonal" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
          <button type="button" className="m3-btn tonal" onClick={() => setShowAdd((v) => !v)}>
            <Plus size={14} /> Add Creator
          </button>
          <button
            type="button"
            className="m3-btn filled"
            onClick={() => onLaunch(viewMode === 'followups' ? 'followup' : 'outreach')}
          >
            <Rocket size={14} />
            {viewMode === 'followups' ? 'Send Follow-Up Wave' : 'Launch Outreach'}
          </button>
        </div>
      </div>

      {showAdd && (
        <form className="m3-card m3-card-pad stack" onSubmit={handleAddCreator}>
          <h3 style={{ fontSize: 16 }}>Add Influencer to Store Campaign</h3>
          <div className="grid-3">
            <div>
              <label className="m3-field-label">Creator Name</label>
              <input
                className="m3-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Maya Lin"
                required
              />
            </div>
            <div>
              <label className="m3-field-label">Handle (@username)</label>
              <input
                className="m3-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="@mayalin.skin"
              />
            </div>
            <div>
              <label className="m3-field-label">Email</label>
              <input
                className="m3-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maya@lincreative.example.com"
                required
              />
            </div>
          </div>
          <div className="grid-2">
            <div>
              <label className="m3-field-label">Store & Campaign</label>
              <select
                className="m3-select"
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
              >
                {st.campaigns
                  .filter((c) => !c.archived)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.storeName} — {c.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="m3-field-label">Niche</label>
              <input
                className="m3-input"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
              />
            </div>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="m3-btn" onClick={() => setShowAdd(false)}>
              Cancel
            </button>
            <button type="submit" className="m3-btn filled">
              Save Creator
            </button>
          </div>
        </form>
      )}

      <div className="m3-card">
        <div className="m3-card-head" style={{ flexWrap: 'wrap' }}>
          <label className="m3-searchbar" style={{ width: 320 }}>
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search creator, @handle, store, niche..."
            />
          </label>
          <div className="row">
            <M3Chip>{rows.length} creator(s)</M3Chip>
            <button
              type="button"
              className="m3-btn primary-tonal sm"
              onClick={() =>
                onAskAi(
                  viewMode === 'followups'
                    ? 'Which creators are due for a 3-day follow-up?'
                    : 'Summarize multi-store deal pipeline value'
                )
              }
            >
              <Sparkles size={13} /> Analyze with AI
            </button>
          </div>
        </div>

        <div className="m3-table-wrap">
          <table className="m3-table">
            <thead>
              <tr>
                <th>Creator</th>
                <th>Shopify Store / Campaign</th>
                <th>IG / TikTok Reach</th>
                <th>Status / Notes</th>
                <th>Value / Code</th>
                <th>Quick Move</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 28 }} className="faint">
                    No creators in this view for the selected store filter.
                  </td>
                </tr>
              ) : (
                rows.map((lead) => (
                  <tr key={lead.id} onClick={() => onOpenLead(lead)}>
                    <td>
                      <div className="row">
                        <M3Avatar name={lead.name} size={34} />
                        <div>
                          <strong>{lead.name}</strong>
                          <div className="faint" style={{ fontSize: 12 }}>
                            @{lead.username} · {lead.niche}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="stack" style={{ gap: 4 }}>
                        <M3Chip tone="primary">
                          <Store size={11} /> {lead.storeName}
                        </M3Chip>
                        <span className="faint" style={{ fontSize: 12 }}>
                          {lead.campaign}
                        </span>
                      </div>
                    </td>
                    <td className="num">
                      <div>IG {formatFollowers(lead.igFollowers)}</div>
                      <div className="faint" style={{ fontSize: 12 }}>
                        TT {formatFollowers(lead.ttFollowers)}
                      </div>
                    </td>
                    <td style={{ maxWidth: 280 }}>
                      {lead.reply ? (
                        <div className="muted" style={{ fontSize: 12.5 }}>
                          “{lead.reply.slice(0, 78)}
                          {lead.reply.length > 78 ? '…' : ''}”
                        </div>
                      ) : lead.daysSinceSent !== undefined ? (
                        <M3Chip tone="warning">{lead.daysSinceSent}d since pitch</M3Chip>
                      ) : (
                        <M3Chip>Ready for outreach</M3Chip>
                      )}
                    </td>
                    <td>
                      <div className="stack" style={{ gap: 4 }}>
                        <strong className="num">
                          {lead.dealValue ? formatMoney(lead.dealValue) : lead.compensation || '—'}
                        </strong>
                        {lead.shopifyDiscountCode && (
                          <M3Chip tone="success">
                            <Tag size={11} /> {lead.shopifyDiscountCode}
                          </M3Chip>
                        )}
                      </div>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <M3Segmented
                        value={lead.stage}
                        onChange={(next) => {
                          moveLeadStage(lead.id, next);
                          onToast(`Moved ${lead.name} -> ${next.toUpperCase()}`);
                        }}
                        options={[
                          { value: 'outreach', label: 'Out' },
                          { value: 'sent', label: 'Sent' },
                          { value: 'responded', label: 'Rep' },
                          { value: 'deal', label: 'Deal' },
                        ]}
                        ariaLabel={`Stage for ${lead.name}`}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
