'use client';

import React, { useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Megaphone,
  Pause,
  Play,
  Plus,
  Rocket,
  Store,
  Tag,
} from 'lucide-react';
import {
  addShopifyStore,
  archiveCampaign,
  createCampaign,
  formatFollowers,
  formatMoney,
  toggleCampaignStatus,
  useIrmStore,
} from '@/data/store';
import type { Lead, Stage } from '@/data/types';
import { M3Avatar, M3Chip, M3Progress, M3Segmented } from '../m3/M3Primitives';

export function CampaignsView({
  onOpenLead,
  onLaunch,
  onToast,
}: {
  onOpenLead: (lead: Lead) => void;
  onLaunch: (mode: 'outreach' | 'followup') => void;
  onToast: (msg: string) => void;
}) {
  const st = useIrmStore();
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState<'all' | Stage>('all');
  const [showArchived, setShowArchived] = useState<'active' | 'archived'>('active');
  const [showNewCamp, setShowNewCamp] = useState(false);
  const [showNewStore, setShowNewStore] = useState(false);

  const [campStoreId, setCampStoreId] = useState(st.stores[0]?.id || '');
  const [campName, setCampName] = useState('');
  const [campNiche, setCampNiche] = useState('Clean Beauty');

  const [storeName, setStoreName] = useState('');
  const [storeDomain, setStoreDomain] = useState('');
  const [storeCategory, setStoreCategory] = useState('Shopify Cosmetics');

  const visibleCampaigns = st.campaigns.filter((c) => {
    if (showArchived === 'active' && c.archived) return false;
    if (showArchived === 'archived' && !c.archived) return false;
    if (st.activeStoreId !== 'all' && c.storeId !== st.activeStoreId) return false;
    return true;
  });

  const selectedCampaign = st.campaigns.find((c) => c.id === selectedCampaignId) || null;

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campName.trim()) return;
    const created = createCampaign({
      storeId: campStoreId || st.stores[0].id,
      name: campName.trim(),
      nicheTag: campNiche.trim() || 'Skincare',
      template: st.templates[0]?.name || 'Warm Intro',
      color: '#DE9763',
    });
    setCampName('');
    setShowNewCamp(false);
    onToast(`Created isolated campaign "${created.name}" under ${created.storeName}`);
  };

  const handleCreateStore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim()) return;
    const slug = storeName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
    const created = addShopifyStore({
      name: storeName.trim(),
      domain: storeDomain.trim() || `${slug}.example.com`,
      category: storeCategory.trim() || 'Shopify Brand',
      accent: '#DE9763',
      senderEmail: `creators@${storeDomain.trim() || `${slug}.example.com`}`,
    });
    setCampStoreId(created.id);
    setStoreName('');
    setStoreDomain('');
    setShowNewStore(false);
    onToast(`Added Shopify Store "${created.name}" (${created.domain})`);
  };

  // Campaign Detail Sheet View
  if (selectedCampaign) {
    const campLeads = st.leads.filter((l) => l.campaignId === selectedCampaign.id);
    const filtered = campLeads.filter(
      (l) => stageFilter === 'all' || l.stage === stageFilter
    );

    return (
      <div className="stack" style={{ gap: 16 }}>
        <div className="page-head" style={{ marginBottom: 0 }}>
          <div>
            <div className="row" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="m3-btn tonal sm"
                onClick={() => setSelectedCampaignId(null)}
              >
                <ArrowLeft size={14} /> All Campaigns
              </button>
              <M3Chip tone="primary">
                <Store size={11} /> {selectedCampaign.storeName}
              </M3Chip>
              <M3Chip tone="success" dot>
                {selectedCampaign.status}
              </M3Chip>
            </div>
            <h1 className="page-title">{selectedCampaign.name}</h1>
            <p className="page-sub">
              Isolated Shopify brand campaign sheet · Niche: {selectedCampaign.nicheTag}
            </p>
          </div>
          <button
            type="button"
            className="m3-btn filled"
            onClick={() => onLaunch('outreach')}
          >
            <Rocket size={15} /> Send Next Batch
          </button>
        </div>

        <M3Segmented
          value={stageFilter}
          onChange={setStageFilter}
          options={[
            { value: 'all', label: 'All Creators', badge: campLeads.length },
            {
              value: 'outreach',
              label: 'Outreach',
              badge: campLeads.filter((l) => l.stage === 'outreach').length,
            },
            {
              value: 'sent',
              label: 'Sent',
              badge: campLeads.filter((l) => l.stage === 'sent').length,
            },
            {
              value: 'responded',
              label: 'Responded',
              badge: campLeads.filter((l) => l.stage === 'responded').length,
            },
            {
              value: 'deal',
              label: 'Deals',
              badge: campLeads.filter((l) => l.stage === 'deal').length,
            },
          ]}
          ariaLabel="Filter campaign creators by stage"
        />

        <div className="m3-card">
          <div className="m3-table-wrap">
            <table className="m3-table">
              <thead>
                <tr>
                  <th>Creator</th>
                  <th>Reach (IG / TT)</th>
                  <th>Stage</th>
                  <th>Compensation</th>
                  <th>Shopify Code</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((lead) => (
                  <tr key={lead.id} onClick={() => onOpenLead(lead)}>
                    <td>
                      <div className="row">
                        <M3Avatar name={lead.name} size={32} />
                        <div>
                          <strong>{lead.name}</strong>
                          <div className="faint" style={{ fontSize: 12 }}>
                            @{lead.username} · {lead.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="num">
                      {formatFollowers(lead.igFollowers)} / {formatFollowers(lead.ttFollowers)}
                    </td>
                    <td>
                      <M3Chip
                        tone={
                          lead.stage === 'deal'
                            ? 'success'
                            : lead.stage === 'responded'
                              ? 'warning'
                              : lead.stage === 'sent'
                                ? 'info'
                                : 'neutral'
                        }
                      >
                        {lead.stage}
                      </M3Chip>
                    </td>
                    <td className="num">{lead.compensation || '—'}</td>
                    <td className="mono">{lead.shopifyDiscountCode || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Multi-Store Shopify Campaigns</h1>
          <p className="page-sub">
            Separate influencer rosters, outreach templates, and deal values for every Shopify
            store you operate.
          </p>
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <M3Segmented
            value={showArchived}
            onChange={setShowArchived}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'archived', label: 'Archived' },
            ]}
            ariaLabel="Campaign archive filter"
          />
          <button
            type="button"
            className="m3-btn tonal"
            onClick={() => {
              setShowNewStore((v) => !v);
              setShowNewCamp(false);
            }}
          >
            <Store size={15} /> Add Shopify Store
          </button>
          <button
            type="button"
            className="m3-btn filled"
            onClick={() => {
              setShowNewCamp((v) => !v);
              setShowNewStore(false);
            }}
          >
            <Plus size={15} /> New Campaign
          </button>
        </div>
      </div>

      {showNewStore && (
        <form className="m3-card m3-card-pad stack" onSubmit={handleCreateStore}>
          <h3 style={{ fontSize: 16 }}>Register Another Shopify Store Brand</h3>
          <div className="grid-3">
            <div>
              <label className="m3-field-label">Store Brand Name</label>
              <input
                className="m3-input"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="e.g. Luma Botanics"
                required
              />
            </div>
            <div>
              <label className="m3-field-label">Storefront Domain</label>
              <input
                className="m3-input mono"
                value={storeDomain}
                onChange={(e) => setStoreDomain(e.target.value)}
                placeholder="lumabotanics.example.com"
              />
            </div>
            <div>
              <label className="m3-field-label">Category</label>
              <input
                className="m3-input"
                value={storeCategory}
                onChange={(e) => setStoreCategory(e.target.value)}
              />
            </div>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="m3-btn" onClick={() => setShowNewStore(false)}>
              Cancel
            </button>
            <button type="submit" className="m3-btn filled">
              Add Storefront
            </button>
          </div>
        </form>
      )}

      {showNewCamp && (
        <form className="m3-card m3-card-pad stack" onSubmit={handleCreateCampaign}>
          <h3 style={{ fontSize: 16 }}>Create Store-Isolated Campaign</h3>
          <div className="grid-3">
            <div>
              <label className="m3-field-label">Shopify Store</label>
              <select
                className="m3-select"
                value={campStoreId}
                onChange={(e) => setCampStoreId(e.target.value)}
              >
                {st.stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.domain})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="m3-field-label">Campaign Name</label>
              <input
                className="m3-input"
                value={campName}
                onChange={(e) => setCampName(e.target.value)}
                placeholder="e.g. Q3 Retinol Launch"
                required
              />
            </div>
            <div>
              <label className="m3-field-label">Creator Niche Tag</label>
              <input
                className="m3-input"
                value={campNiche}
                onChange={(e) => setCampNiche(e.target.value)}
              />
            </div>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="m3-btn" onClick={() => setShowNewCamp(false)}>
              Cancel
            </button>
            <button type="submit" className="m3-btn filled">
              Create Campaign
            </button>
          </div>
        </form>
      )}

      <div className="grid-2">
        {visibleCampaigns.map((camp) => {
          const cLeads = st.leads.filter((l) => l.campaignId === camp.id);
          const sent = cLeads.filter((l) => l.stage !== 'outreach').length;
          const replied = cLeads.filter(
            (l) => l.stage === 'responded' || l.stage === 'deal'
          ).length;
          const deals = cLeads.filter((l) => l.stage === 'deal').length;
          const value = cLeads.reduce((a, l) => a + (l.dealValue || 0), 0);
          const pct = cLeads.length ? Math.round((sent / cLeads.length) * 100) : 0;

          return (
            <div key={camp.id} className="m3-card m3-card-pad stack" style={{ gap: 14 }}>
              <div className="row-between">
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <M3Chip tone="primary">
                    <Store size={11} /> {camp.storeName}
                  </M3Chip>
                  <M3Chip tone={camp.status === 'active' ? 'success' : 'warning'} dot>
                    {camp.status}
                  </M3Chip>
                  <M3Chip>
                    <Tag size={11} /> {camp.nicheTag}
                  </M3Chip>
                </div>
                {!camp.archived && (
                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="m3-icon-btn"
                      title={camp.status === 'active' ? 'Pause campaign' : 'Resume campaign'}
                      onClick={() => {
                        toggleCampaignStatus(camp.id);
                        onToast(`Toggled status for ${camp.name}`);
                      }}
                    >
                      {camp.status === 'active' ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button
                      type="button"
                      className="m3-icon-btn"
                      title="Archive campaign"
                      onClick={() => {
                        archiveCampaign(camp.id);
                        onToast(`Archived ${camp.name}`);
                      }}
                    >
                      <Archive size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <div className="row" style={{ gap: 8 }}>
                  <Megaphone size={16} color="var(--md-sys-color-primary)" />
                  <h3 style={{ fontSize: 18 }}>{camp.name}</h3>
                </div>
                <div className="faint" style={{ fontSize: 12, marginTop: 3 }}>
                  Started {camp.startedAt} · Template: {camp.template}
                </div>
              </div>

              <div className="stack" style={{ gap: 6 }}>
                <div className="row-between" style={{ fontSize: 12.5 }}>
                  <span className="muted">Outreach Progress</span>
                  <strong className="num">
                    {sent}/{cLeads.length} contacted ({pct}%)
                  </strong>
                </div>
                <M3Progress value={pct} />
              </div>

              <div className="row-between" style={{ flexWrap: 'wrap' }}>
                <div className="row" style={{ gap: 14, fontSize: 12.5 }}>
                  <span className="muted">
                    <strong style={{ color: 'var(--md-sys-color-on-surface)' }}>{replied}</strong>{' '}
                    replied
                  </span>
                  <span className="muted">
                    <strong style={{ color: 'var(--md-sys-color-on-surface)' }}>{deals}</strong>{' '}
                    deals ({formatMoney(value)})
                  </span>
                </div>
                <button
                  type="button"
                  className="m3-btn primary-tonal sm"
                  onClick={() => setSelectedCampaignId(camp.id)}
                >
                  Open Campaign Sheet
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
