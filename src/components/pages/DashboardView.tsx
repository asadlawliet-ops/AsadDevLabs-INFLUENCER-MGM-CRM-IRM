'use client';

import React from 'react';
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  DollarSign,
  Handshake,
  MessageSquareReply,
  Repeat2,
  Rocket,
  Send,
  Sparkles,
  Store,
} from 'lucide-react';
import {
  formatMoney,
  getFollowUpCandidates,
  setActiveStoreFilter,
  toggleTaskStatus,
  useIrmStore,
} from '@/data/store';
import type { Lead, NavPage } from '@/data/types';
import { M3Avatar, M3Chip, M3Progress, M3Sparkline } from '../m3/M3Primitives';

export function DashboardView({
  onNavigate,
  onOpenLead,
  onLaunch,
  onOpenAi,
}: {
  onNavigate: (page: NavPage) => void;
  onOpenLead: (lead: Lead) => void;
  onLaunch: (mode: 'outreach' | 'followup') => void;
  onOpenAi: (prompt?: string) => void;
}) {
  const st = useIrmStore();
  const activeLeads = st.leads.filter(
    (l) => !l.archived && (st.activeStoreId === 'all' || l.storeId === st.activeStoreId)
  );
  const activeCampaigns = st.campaigns.filter(
    (c) => !c.archived && (st.activeStoreId === 'all' || c.storeId === st.activeStoreId)
  );
  const scopedTasks = st.tasks.filter(
    (t) => st.activeStoreId === 'all' || t.storeId === st.activeStoreId
  );

  const sentCount = activeLeads.filter((l) => l.stage !== 'outreach').length;
  const repliedCount = activeLeads.filter(
    (l) => l.stage === 'responded' || l.stage === 'deal'
  ).length;
  const needsReply = activeLeads.filter((l) => l.replyStatus === 'needs_reply');
  const dueFollowUps = getFollowUpCandidates(activeLeads, st.mailConnection.followupWaitDays);
  const totalDealValue = activeLeads.reduce((sum, l) => sum + (l.dealValue || 0), 0);
  const dealsCount = activeLeads.filter((l) => l.stage === 'deal').length;

  const kpis = [
    {
      label: 'Active Deal Pipeline',
      value: formatMoney(totalDealValue),
      sub: `${dealsCount} signed partnerships`,
      icon: DollarSign,
      spark: [450, 820, 1100, 1450, 2200, 2900, 3550],
      target: 'deal' as NavPage,
    },
    {
      label: 'Awaiting Your Reply',
      value: String(needsReply.length),
      sub: 'Live inbox intelligence active',
      icon: MessageSquareReply,
      spark: [1, 2, 1, 3, 2, 3, needsReply.length],
      target: 'responded' as NavPage,
    },
    {
      label: 'Follow-Ups Due',
      value: String(dueFollowUps.length),
      sub: `>= ${st.mailConnection.followupWaitDays}d since initial pitch`,
      icon: Repeat2,
      spark: [4, 3, 5, 2, 4, 3, dueFollowUps.length],
      target: 'followups' as NavPage,
    },
    {
      label: 'Creators Contacted',
      value: String(sentCount),
      sub: `${repliedCount} replied (${sentCount ? Math.round((repliedCount / sentCount) * 100) : 0}% reply rate)`,
      icon: Send,
      spark: [2, 3, 5, 6, 7, 8, sentCount],
      target: 'sent' as NavPage,
    },
  ];

  const funnelStages = [
    { label: 'Outreach Queue', count: activeLeads.filter((l) => l.stage === 'outreach').length },
    { label: 'Emails Sent', count: activeLeads.filter((l) => l.stage === 'sent').length },
    { label: 'Responded / Triage', count: activeLeads.filter((l) => l.stage === 'responded').length },
    { label: 'Signed Deals', count: dealsCount },
  ];

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">
            Good evening, {st.mailConnection.userName}
          </h1>
          <p className="page-sub">
            Unified multi-store Shopify influencer operations across{' '}
            <strong>
              {st.activeStoreId === 'all'
                ? `${st.stores.length} Shopify storefronts`
                : st.stores.find((s) => s.id === st.activeStoreId)?.name}
            </strong>
            .
          </p>
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="m3-btn tonal"
            onClick={() => onOpenAi('Summarize multi-store deal pipeline value')}
          >
            <Bot size={15} color="var(--md-sys-color-primary)" /> Ask IRM Agent
          </button>
          <button
            type="button"
            className="m3-btn contrast"
            onClick={() => onLaunch('outreach')}
          >
            <Rocket size={15} /> Launch Outreach Wave
          </button>
        </div>
      </div>

      {/* 4 M3 Tonal KPI Cards (strictly zero decorative top bars) */}
      <div className="grid-kpis">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              className="m3-card m3-card-pad"
              onClick={() => onNavigate(k.target)}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div className="row-between">
                <span className="row muted" style={{ fontSize: 12.5, fontWeight: 500 }}>
                  <Icon size={15} color="var(--md-sys-color-primary)" />
                  {k.label}
                </span>
                <ArrowUpRight size={14} className="faint" />
              </div>
              <div className="row-between" style={{ alignItems: 'flex-end' }}>
                <div className="m3-heading num" style={{ fontSize: 30, lineHeight: 1 }}>
                  {k.value}
                </div>
                <M3Sparkline data={k.spark} />
              </div>
              <div className="faint" style={{ fontSize: 12 }}>
                {k.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Multi-Store Shopify Brand Overview */}
      <div className="grid-2">
        {st.stores.map((store) => {
          const sLeads = st.leads.filter((l) => !l.archived && l.storeId === store.id);
          const sDeals = sLeads.filter((l) => l.stage === 'deal');
          const sVal = sLeads.reduce((a, l) => a + (l.dealValue || 0), 0);
          const sCamps = st.campaigns.filter((c) => !c.archived && c.storeId === store.id);
          const isSelected = st.activeStoreId === store.id;

          return (
            <div
              key={store.id}
              className="m3-card m3-card-pad stack"
              style={{
                borderColor: isSelected
                  ? 'var(--md-sys-color-primary)'
                  : 'var(--md-sys-color-outline-variant)',
              }}
            >
              <div className="row-between">
                <div className="row">
                  <M3Avatar name={store.name} size={38} accent={store.accent} />
                  <div>
                    <h3 style={{ fontSize: 16 }}>{store.name}</h3>
                    <div className="faint mono" style={{ fontSize: 11.5 }}>
                      {store.domain} · {store.category}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`m3-btn sm ${isSelected ? 'primary-tonal' : 'tonal'}`}
                  onClick={() =>
                    setActiveStoreFilter(isSelected ? 'all' : store.id)
                  }
                >
                  <Store size={13} />
                  {isSelected ? 'Scoped' : 'Filter Store'}
                </button>
              </div>
              <div className="row-between" style={{ fontSize: 12.5 }}>
                <span className="muted">
                  <strong style={{ color: 'var(--md-sys-color-on-surface)' }}>
                    {sCamps.length}
                  </strong>{' '}
                  active campaign ·{' '}
                  <strong style={{ color: 'var(--md-sys-color-on-surface)' }}>
                    {sLeads.length}
                  </strong>{' '}
                  creators
                </span>
                <M3Chip tone="success">
                  <Handshake size={11} /> {sDeals.length} Deals ({formatMoney(sVal)})
                </M3Chip>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Inbox Replies & Pipeline Funnel */}
      <div className="grid-2-1">
        <div className="m3-card">
          <div className="m3-card-head">
            <div>
              <div className="row" style={{ gap: 8 }}>
                <h3 style={{ fontSize: 16 }}>Replied — Waiting on You</h3>
                <M3Chip tone="warning" dot>
                  {needsReply.length} action needed
                </M3Chip>
              </div>
              <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>
                Real-time inbox scanner via {st.mailConnection.provider.toUpperCase()} ·{' '}
                <span className="mono">{st.mailConnection.email}</span>
              </div>
            </div>
            <button
              type="button"
              className="m3-btn tonal sm"
              onClick={() => onNavigate('responded')}
            >
              View All
            </button>
          </div>
          <div style={{ padding: 14 }} className="stack">
            {needsReply.length === 0 ? (
              <div className="faint" style={{ padding: 18, textAlign: 'center' }}>
                Inbox zero for active creator replies.
              </div>
            ) : (
              needsReply.map((lead) => (
                <div
                  key={lead.id}
                  className="m3-card m3-card-pad"
                  style={{
                    background: 'var(--md-sys-color-surface-container-low)',
                    cursor: 'pointer',
                  }}
                  onClick={() => onOpenLead(lead)}
                >
                  <div className="row-between" style={{ marginBottom: 6 }}>
                    <div className="row">
                      <M3Avatar name={lead.name} size={32} />
                      <div>
                        <strong style={{ fontSize: 13.5 }}>{lead.name}</strong>
                        <span className="faint" style={{ fontSize: 12, marginLeft: 8 }}>
                          @{lead.username}
                        </span>
                      </div>
                    </div>
                    <div className="row">
                      <M3Chip tone="primary">{lead.storeName}</M3Chip>
                      <span className="faint mono" style={{ fontSize: 11.5 }}>
                        {lead.repliedAgo}
                      </span>
                    </div>
                  </div>
                  <p className="muted" style={{ margin: '0 0 10px', fontSize: 13 }}>
                    “{lead.reply}”
                  </p>
                  <div className="row-between">
                    <M3Chip tone="info">{lead.compensation || 'Rate Inquiry'}</M3Chip>
                    <button
                      type="button"
                      className="m3-btn primary-tonal sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAi(`Draft a counter-offer reply for ${lead.name}`);
                      }}
                    >
                      <Sparkles size={12} /> Draft AI Reply
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Funnel + Tasks */}
        <div className="stack">
          <div className="m3-card m3-card-pad stack">
            <div className="row-between">
              <h3 style={{ fontSize: 16 }}>Pipeline Funnel</h3>
              <M3Chip>{activeCampaigns.length} Active Campaigns</M3Chip>
            </div>
            {funnelStages.map((fs) => {
              const pct = activeLeads.length
                ? Math.round((fs.count / activeLeads.length) * 100)
                : 0;
              return (
                <div key={fs.label} className="stack" style={{ gap: 5 }}>
                  <div className="row-between" style={{ fontSize: 12.5 }}>
                    <span className="muted">{fs.label}</span>
                    <strong className="num">
                      {fs.count} <span className="faint">({pct}%)</span>
                    </strong>
                  </div>
                  <M3Progress value={pct} />
                </div>
              );
            })}
          </div>

          <div className="m3-card m3-card-pad stack">
            <div className="row-between">
              <h3 style={{ fontSize: 16 }}>Creator Ops Tasks</h3>
              <button
                type="button"
                className="m3-btn tonal sm"
                onClick={() => onNavigate('tasks')}
              >
                All Tasks
              </button>
            </div>
            {scopedTasks.slice(0, 4).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTaskStatus(t.id)}
                className="row-between"
                style={{
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  background: 'var(--md-sys-color-surface-container-low)',
                  borderRadius: 12,
                  padding: '10px 12px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div className="row" style={{ gap: 9 }}>
                  <CheckCircle2
                    size={16}
                    color={
                      t.status === 'done'
                        ? 'var(--md-ext-success)'
                        : 'var(--md-sys-color-on-surface-muted)'
                    }
                  />
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        textDecoration: t.status === 'done' ? 'line-through' : 'none',
                        opacity: t.status === 'done' ? 0.6 : 1,
                      }}
                    >
                      {t.title}
                    </div>
                    <div className="faint" style={{ fontSize: 11.5 }}>
                      {t.due} · {t.tag}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
