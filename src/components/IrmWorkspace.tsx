'use client';

import React, { useEffect, useState } from 'react';
import {
  Bot,
  CalendarDays,
  CheckSquare,
  FileText,
  Handshake,
  Inbox,
  LayoutDashboard,
  LogIn,
  Megaphone,
  MessageSquareReply,
  Moon,
  PanelLeft,
  Repeat2,
  Rocket,
  Search,
  Send,
  Settings,
  Store,
  Sun,
  Workflow,
  X,
} from 'lucide-react';
import {
  getFollowUpCandidates,
  setActiveStoreFilter,
  useIrmStore,
} from '@/data/store';
import type { Lead, NavPage } from '@/data/types';
import { AiAgentSurface } from './AiAgentDrawer';
import { LaunchOutreachModal } from './LaunchOutreachModal';
import { LeadDrawer } from './LeadDrawer';
import {
  BrandLogo,
  M3Chip,
  M3Progress,
  M3Segmented,
  useMaterialWebRegistry,
} from './m3/M3Primitives';
import { AutomationHubView } from './pages/AutomationHubView';
import { CampaignsView } from './pages/CampaignsView';
import { DashboardView } from './pages/DashboardView';
import { LoginView } from './pages/LoginView';
import { PipelineView } from './pages/PipelineView';
import {
  SettingsView,
  TasksAndCalendarView,
  TemplatesView,
} from './pages/TemplatesTasksSettingsViews';

export function IrmWorkspace() {
  useMaterialWebRegistry();
  const st = useIrmStore();

  const [page, setPage] = useState<NavPage>('dashboard');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [collapsed, setCollapsed] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [launchMode, setLaunchMode] = useState<'outreach' | 'followup' | null>(null);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiSeedPrompt, setAiSeedPrompt] = useState<string | undefined>(undefined);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(id);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);
  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const openAiWithPrompt = (prompt?: string) => {
    setAiSeedPrompt(prompt);
    setAiDrawerOpen(true);
  };

  if (page === 'login') {
    return (
      <>
        <LoginView
          theme={theme}
          onToggleTheme={toggleTheme}
          onEnterWorkspace={() => setPage('dashboard')}
          onToast={showToast}
        />
        {toast && <div className="m3-snackbar">{toast}</div>}
      </>
    );
  }

  const activeLeads = st.leads.filter(
    (l) => !l.archived && (st.activeStoreId === 'all' || l.storeId === st.activeStoreId)
  );
  const outreachCount = activeLeads.filter((l) => l.stage === 'outreach').length;
  const sentCount = activeLeads.filter((l) => l.stage === 'sent').length;
  const respondedCount = activeLeads.filter((l) => l.stage === 'responded').length;
  const dealCount = activeLeads.filter((l) => l.stage === 'deal').length;
  const followUpCount = getFollowUpCandidates(
    activeLeads,
    st.mailConnection.followupWaitDays
  ).length;
  const quotaPct = Math.min(
    100,
    Math.round((st.mailConnection.sentToday / Math.max(st.mailConnection.dailyLimit, 1)) * 100)
  );

  const selectedLead: Lead | null =
    selectedLeadId !== null
      ? st.leads.find((l) => l.id === selectedLeadId) || null
      : null;

  const searchHits = globalSearch.trim()
    ? st.leads
        .filter(
          (l) =>
            !l.archived &&
            (l.name.toLowerCase().includes(globalSearch.toLowerCase()) ||
              l.username.toLowerCase().includes(globalSearch.toLowerCase()) ||
              l.storeName.toLowerCase().includes(globalSearch.toLowerCase()))
        )
        .slice(0, 5)
    : [];

  const navItem = (
    target: NavPage,
    label: string,
    Icon: typeof LayoutDashboard,
    badge?: number | string,
    hot?: boolean
  ) => (
    <button
      type="button"
      className={`irm-nav-item ${page === target ? 'active' : ''}`}
      onClick={() => setPage(target)}
      title={label}
    >
      <Icon size={17} strokeWidth={1.9} />
      <span className="irm-nav-label">{label}</span>
      {badge !== undefined && (
        <span className={`irm-nav-badge ${hot ? 'hot' : ''}`}>{badge}</span>
      )}
    </button>
  );

  return (
    <div className={`irm-shell ${collapsed ? 'collapsed' : ''}`}>
      {/* Official Material 3 Navigation Drawer */}
      <aside className="irm-drawer">
        <div className="irm-brand">
          <button
            type="button"
            className="irm-brand-trigger"
            onClick={() => setPage('dashboard')}
          >
            <BrandLogo size={38} />
            <div className="irm-brand-text">
              <div className="irm-brand-title">AsadDevLabs</div>
              <div className="irm-brand-sub">Multi-Store IRM</div>
            </div>
          </button>
          <button
            type="button"
            className="m3-icon-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle navigation drawer"
          >
            <PanelLeft size={16} />
          </button>
        </div>

        <button
          type="button"
          className="m3-fab"
          onClick={() => setLaunchMode('outreach')}
        >
          <Rocket size={17} />
          <span className="irm-fab-label">Launch Outreach</span>
        </button>

        <div className="irm-nav-section">Workspace</div>
        {navItem('dashboard', 'Dashboard', LayoutDashboard)}
        {navItem(
          'campaigns',
          'Store Campaigns',
          Megaphone,
          st.campaigns.filter((c) => !c.archived).length
        )}

        <div className="irm-nav-section">Creator Pipeline</div>
        {navItem('outreach', 'Outreach Queue', Inbox, outreachCount)}
        {navItem('sent', 'Emails Sent', Send, sentCount)}
        {navItem('responded', 'Responded', MessageSquareReply, respondedCount, respondedCount > 0)}
        {navItem('deal', 'Deals & Codes', Handshake, dealCount)}
        {navItem('followups', 'Follow-Ups Due', Repeat2, followUpCount)}

        <div className="irm-nav-section">AI & Integrations</div>
        {navItem('ai-agent', 'BYOK AI Agent', Bot, 'AI')}
        {navItem('automation', 'MCP & n8n Hub', Workflow, '7')}

        <div className="irm-nav-section">Operations</div>
        {navItem('templates', 'Templates', FileText)}
        {navItem('tasks', 'Tasks', CheckSquare)}
        {navItem('calendar', 'Schedule', CalendarDays)}
        {navItem('settings', 'Settings', Settings)}

        <div className="irm-quota-card">
          <div className="row-between" style={{ marginBottom: 6, fontSize: 12 }}>
            <span className="muted">Daily Send Quota</span>
            <strong className="num">
              {st.mailConnection.sentToday}/{st.mailConnection.dailyLimit}
            </strong>
          </div>
          <M3Progress value={quotaPct} />
          <div className="faint mono" style={{ fontSize: 11, marginTop: 6 }}>
            {st.mailConnection.provider.toUpperCase()} · 60–120s Jitter
          </div>
        </div>
      </aside>

      {/* Main Content Region */}
      <div className="irm-main">
        <header className="irm-topbar">
          {/* Multi-Store Segmented Filter */}
          <M3Segmented
            value={st.activeStoreId}
            onChange={(next) => {
              setActiveStoreFilter(next);
              showToast(
                next === 'all'
                  ? 'Showing all Shopify stores'
                  : `Scoped workspace to ${st.stores.find((s) => s.id === next)?.name}`
              );
            }}
            options={[
              { value: 'all', label: 'All Stores', icon: <Store size={13} /> },
              ...st.stores.map((s) => ({ value: s.id, label: s.name })),
            ]}
            ariaLabel="Shopify store scope"
          />

          {/* Global Search */}
          <div style={{ position: 'relative', flex: 1, maxWidth: 320, marginLeft: 'auto' }}>
            <label className="m3-searchbar">
              <Search size={14} />
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search creators or stores..."
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </label>
            {searchHits.length > 0 && (
              <div
                className="m3-card-elevated stack"
                style={{
                  position: 'absolute',
                  top: 44,
                  left: 0,
                  right: 0,
                  padding: 8,
                  zIndex: 40,
                  gap: 4,
                }}
              >
                {searchHits.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className="irm-nav-item"
                    style={{ borderRadius: 10, padding: '8px 10px' }}
                    onClick={() => {
                      setSelectedLeadId(h.id);
                      setGlobalSearch('');
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{h.name}</div>
                      <div className="faint" style={{ fontSize: 11.5 }}>
                        @{h.username} · {h.storeName}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="m3-btn primary-tonal sm"
            onClick={() => setAiDrawerOpen(true)}
          >
            <Bot size={14} /> AI Agent
          </button>

          <button
            type="button"
            className="m3-btn tonal sm"
            onClick={() => setPage('login')}
            title="Preview 3-Way Self-Serve Auth Onboarding"
          >
            <LogIn size={14} /> 3-Way Auth
          </button>

          <button
            type="button"
            className="m3-icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle dark and light theme"
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </header>

        <main className="irm-content">
          {page === 'dashboard' && (
            <DashboardView
              onNavigate={setPage}
              onOpenLead={(l) => setSelectedLeadId(l.id)}
              onLaunch={(m) => setLaunchMode(m)}
              onOpenAi={openAiWithPrompt}
            />
          )}
          {page === 'campaigns' && (
            <CampaignsView
              onOpenLead={(l) => setSelectedLeadId(l.id)}
              onLaunch={(m) => setLaunchMode(m)}
              onToast={showToast}
            />
          )}
          {(page === 'outreach' ||
            page === 'sent' ||
            page === 'responded' ||
            page === 'deal' ||
            page === 'followups') && (
            <PipelineView
              viewMode={page}
              onOpenLead={(l) => setSelectedLeadId(l.id)}
              onLaunch={(m) => setLaunchMode(m)}
              onToast={showToast}
              onAskAi={openAiWithPrompt}
            />
          )}
          {page === 'ai-agent' && (
            <div className="stack" style={{ gap: 14 }}>
              <div className="page-head" style={{ marginBottom: 0 }}>
                <div>
                  <h1 className="page-title">Built-In BYOK AI Agent</h1>
                  <p className="page-sub">
                    Query multi-store creator pipelines, update stages, and draft replies using
                    Google AI Studio (Gemini), Claude, or OpenAI GPT.
                  </p>
                </div>
                <M3Chip tone="primary">Zero-Key Demo Sandbox Ready</M3Chip>
              </div>
              <AiAgentSurface initialPrompt={aiSeedPrompt} onToast={showToast} />
            </div>
          )}
          {page === 'automation' && <AutomationHubView onToast={showToast} />}
          {page === 'templates' && <TemplatesView onToast={showToast} />}
          {(page === 'tasks' || page === 'calendar') && (
            <TasksAndCalendarView mode={page} onToast={showToast} />
          )}
          {page === 'settings' && (
            <SettingsView
              theme={theme}
              onToggleTheme={toggleTheme}
              onOpenLoginPreview={() => setPage('login')}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Creator Thread & Deal Side Sheet */}
      {selectedLead && (
        <LeadDrawer
          lead={selectedLead}
          onClose={() => setSelectedLeadId(null)}
          onToast={showToast}
          onAskAi={(prompt) => {
            setSelectedLeadId(null);
            openAiWithPrompt(prompt);
          }}
        />
      )}

      {/* Built-in AI Agent Slide-Over Side Sheet */}
      {aiDrawerOpen && (
        <div className="m3-scrim" onClick={() => setAiDrawerOpen(false)}>
          <aside
            className="m3-side-sheet"
            style={{ width: 'min(640px, 95vw)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <AiAgentSurface
              compact
              initialPrompt={aiSeedPrompt}
              onToast={showToast}
              onClose={() => setAiDrawerOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Launch Outreach / Follow-Up Modal */}
      {launchMode && (
        <LaunchOutreachModal
          initialMode={launchMode}
          onClose={() => setLaunchMode(null)}
          onToast={showToast}
        />
      )}

      {/* Material 3 Snackbar */}
      {toast && <div className="m3-snackbar">{toast}</div>}
    </div>
  );
}
