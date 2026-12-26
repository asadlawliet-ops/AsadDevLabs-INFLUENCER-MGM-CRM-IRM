'use client';

import React, { useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  KeyRound,
  Mail,
  Moon,
  Plus,
  ShieldCheck,
  Store,
  Sun,
} from 'lucide-react';
import {
  addTask,
  addTemplate,
  toggleTaskStatus,
  updateAiConfig,
  updateMailConnection,
  useIrmStore,
} from '@/data/store';
import type { AiProviderId, MailAuthProvider } from '@/data/types';
import { M3Chip, M3Segmented, M3Switch } from '../m3/M3Primitives';

export function TemplatesView({ onToast }: { onToast: (msg: string) => void }) {
  const st = useIrmStore();
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [storeId, setStoreId] = useState(st.stores[0]?.id || '');

  const visible = st.templates.filter(
    (t) => st.activeStoreId === 'all' || t.storeId === st.activeStoreId
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim()) return;
    addTemplate({
      storeId: storeId || st.stores[0].id,
      name: name.trim(),
      type: 'outreach',
      subject: subject.trim(),
      body: body.trim() || 'Hi {{first_name}},\n\nLove your content!\n\n{{sender_name}}',
    });
    setName('');
    setSubject('');
    setBody('');
    setShowNew(false);
    onToast(`Saved template "${name.trim()}"`);
  };

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Outreach & Follow-Up Templates</h1>
          <p className="page-sub">
            Store-specific creator email sequences with dynamic merge variables (
            <span className="mono">{'{{first_name}}'}</span>,{' '}
            <span className="mono">{'{{store_name}}'}</span>,{' '}
            <span className="mono">{'{{niche}}'}</span>).
          </p>
        </div>
        <button type="button" className="m3-btn filled" onClick={() => setShowNew((v) => !v)}>
          <Plus size={14} /> New Template
        </button>
      </div>

      {showNew && (
        <form className="m3-card m3-card-pad stack" onSubmit={handleSave}>
          <div className="grid-2">
            <div>
              <label className="m3-field-label">Template Name</label>
              <input
                className="m3-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VIP Creator Ambassador Invite"
                required
              />
            </div>
            <div>
              <label className="m3-field-label">Shopify Store</label>
              <select
                className="m3-select"
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
              >
                {st.stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="m3-field-label">Subject Line</label>
            <input
              className="m3-input"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="{{first_name}} — paid partner invite from {{store_name}}"
              required
            />
          </div>
          <div>
            <label className="m3-field-label">Email Body</label>
            <textarea
              className="m3-textarea"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Hi {{first_name}}..."
            />
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="m3-btn" onClick={() => setShowNew(false)}>
              Cancel
            </button>
            <button type="submit" className="m3-btn filled">
              Save Template
            </button>
          </div>
        </form>
      )}

      <div className="grid-2">
        {visible.map((tpl) => {
          const store = st.stores.find((s) => s.id === tpl.storeId);
          return (
            <div key={tpl.id} className="m3-card m3-card-pad stack">
              <div className="row-between">
                <div className="row">
                  <FileText size={16} color="var(--md-sys-color-primary)" />
                  <h3 style={{ fontSize: 16 }}>{tpl.name}</h3>
                </div>
                <div className="row">
                  {store && (
                    <M3Chip tone="primary">
                      <Store size={11} /> {store.name}
                    </M3Chip>
                  )}
                  <M3Chip>{tpl.type}</M3Chip>
                </div>
              </div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--md-sys-color-primary)' }}>
                Subject: {tpl.subject}
              </div>
              <div
                style={{
                  whiteSpace: 'pre-wrap',
                  fontSize: 12.5,
                  color: 'var(--md-sys-color-on-surface-variant)',
                  background: 'var(--md-sys-color-surface-container-low)',
                  padding: 12,
                  borderRadius: 12,
                }}
              >
                {tpl.body}
              </div>
              <div className="row-between faint num" style={{ fontSize: 12 }}>
                <span>Sent: {tpl.sent}</span>
                <span>Open Rate: {tpl.openRate}%</span>
                <span>Reply Rate: {tpl.replyRate}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TasksAndCalendarView({
  mode,
  onToast,
}: {
  mode: 'tasks' | 'calendar';
  onToast: (msg: string) => void;
}) {
  const st = useIrmStore();
  const [title, setTitle] = useState('');

  const scopedTasks = st.tasks.filter(
    (t) => st.activeStoreId === 'all' || t.storeId === st.activeStoreId
  );
  const scopedEvents = st.events.filter(
    (e) => st.activeStoreId === 'all' || e.storeId === st.activeStoreId
  );

  if (mode === 'calendar') {
    return (
      <div className="stack" style={{ gap: 16 }}>
        <div className="page-head" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Campaign & Deliverable Schedule</h1>
            <p className="page-sub">
              Upcoming outreach waves, 3-day follow-up batches, and creator Reel/TikTok go-live dates.
            </p>
          </div>
          <M3Chip tone="primary">
            <CalendarDays size={12} /> December 2026
          </M3Chip>
        </div>
        <div className="grid-2">
          {scopedEvents.map((ev) => {
            const store = st.stores.find((s) => s.id === ev.storeId);
            return (
              <div key={ev.id} className="m3-card m3-card-pad row-between">
                <div className="row" style={{ gap: 14 }}>
                  <div
                    className="m3-heading num"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 18,
                      background: 'var(--md-sys-color-primary-container)',
                      color: 'var(--md-sys-color-on-primary-container)',
                    }}
                  >
                    {ev.day}
                  </div>
                  <div>
                    <strong style={{ fontSize: 14.5 }}>{ev.title}</strong>
                    <div className="faint" style={{ fontSize: 12 }}>
                      {ev.time} · {store?.name}
                    </div>
                  </div>
                </div>
                <M3Chip tone={ev.type === 'deliverable' ? 'success' : 'info'}>{ev.type}</M3Chip>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Creator Ops Tasks</h1>
          <p className="page-sub">
            Track contract reviews, rate counter-offers, and n8n Shopify affiliate checks.
          </p>
        </div>
      </div>

      <form
        className="m3-card m3-card-pad row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          addTask({
            storeId: st.activeStoreId === 'all' ? st.stores[0].id : st.activeStoreId,
            title: title.trim(),
            due: 'Tomorrow · 11:00 AM',
            priority: 'medium',
            status: 'todo',
            tag: 'Creator Ops',
          });
          setTitle('');
          onToast('Added creator ops task');
        }}
      >
        <input
          className="m3-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a follow-up or deliverable check..."
        />
        <button type="submit" className="m3-btn filled">
          <Plus size={14} /> Add Task
        </button>
      </form>

      <div className="stack">
        {scopedTasks.map((task) => {
          const store = st.stores.find((s) => s.id === task.storeId);
          return (
            <div
              key={task.id}
              className="m3-card m3-card-pad row-between"
              style={{ cursor: 'pointer' }}
              onClick={() => toggleTaskStatus(task.id)}
            >
              <div className="row" style={{ gap: 12 }}>
                <CheckCircle2
                  size={18}
                  color={
                    task.status === 'done'
                      ? 'var(--md-ext-success)'
                      : 'var(--md-sys-color-on-surface-muted)'
                  }
                />
                <div>
                  <strong
                    style={{
                      fontSize: 14,
                      textDecoration: task.status === 'done' ? 'line-through' : 'none',
                      opacity: task.status === 'done' ? 0.6 : 1,
                    }}
                  >
                    {task.title}
                  </strong>
                  <div className="faint" style={{ fontSize: 12 }}>
                    {task.due} · {task.tag}
                  </div>
                </div>
              </div>
              <div className="row">
                {store && <M3Chip tone="primary">{store.name}</M3Chip>}
                <M3Chip tone={task.priority === 'high' ? 'warning' : 'neutral'}>
                  {task.priority}
                </M3Chip>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SettingsView({
  theme,
  onToggleTheme,
  onOpenLoginPreview,
  onToast,
}: {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenLoginPreview: () => void;
  onToast: (msg: string) => void;
}) {
  const st = useIrmStore();
  const [tab, setTab] = useState<'mail' | 'ai' | 'limits' | 'vercel'>('mail');

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Workspace Settings</h1>
          <p className="page-sub">
            Configure 3-way mail authentication, BYOK AI keys, anti-spam sending limits, and Vercel deployment.
          </p>
        </div>
        <M3Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'mail', label: '3-Way Mail Auth' },
            { value: 'ai', label: 'BYOK AI Agent' },
            { value: 'limits', label: 'Sending & Jitter' },
            { value: 'vercel', label: 'Vercel & Theme' },
          ]}
          ariaLabel="Settings section"
        />
      </div>

      {tab === 'mail' && (
        <div className="m3-card m3-card-pad stack" style={{ gap: 16 }}>
          <div className="row-between" style={{ flexWrap: 'wrap' }}>
            <div className="row">
              <Mail size={20} color="var(--md-sys-color-primary)" />
              <div>
                <h3 style={{ fontSize: 16 }}>Active Outreach Transport</h3>
                <div className="faint" style={{ fontSize: 12 }}>
                  Switch seamlessly between Google Cloud OAuth, Microsoft Entra ID, and Custom SMTP/IMAP.
                </div>
              </div>
            </div>
            <button type="button" className="m3-btn primary-tonal sm" onClick={onOpenLoginPreview}>
              Open 3-Way Login Screen
            </button>
          </div>

          <M3Segmented
            value={st.mailConnection.provider}
            onChange={(next: MailAuthProvider) => {
              updateMailConnection({ provider: next });
              onToast(`Switched active mail transport to ${next.toUpperCase()}`);
            }}
            options={[
              { value: 'google', label: 'Google Cloud (Gmail API)' },
              { value: 'microsoft', label: 'Microsoft Entra ID (Graph)' },
              { value: 'smtp', label: 'Custom SMTP / IMAP' },
            ]}
            ariaLabel="Mail provider"
          />

          <div className="grid-2">
            <div>
              <label className="m3-field-label">Sender Display Name</label>
              <input
                className="m3-input"
                value={st.mailConnection.userName}
                onChange={(e) => updateMailConnection({ userName: e.target.value })}
              />
            </div>
            <div>
              <label className="m3-field-label">Connected Business Email</label>
              <input
                className="m3-input mono"
                value={st.mailConnection.email}
                onChange={(e) => updateMailConnection({ email: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}

      {tab === 'ai' && (
        <div className="m3-card m3-card-pad stack" style={{ gap: 16 }}>
          <div className="row-between">
            <h3 style={{ fontSize: 16 }}>Built-In BYOK AI Agent Credentials</h3>
            <M3Chip tone="success" dot>
              Keys Never Stored in Git
            </M3Chip>
          </div>
          <M3Segmented
            value={st.aiConfig.provider}
            onChange={(next: AiProviderId) => updateAiConfig({ provider: next })}
            options={[
              { value: 'demo', label: 'Demo Sandbox' },
              { value: 'gemini', label: 'Google AI Studio' },
              { value: 'claude', label: 'Anthropic Claude' },
              { value: 'openai', label: 'OpenAI GPT' },
            ]}
            ariaLabel="BYOK AI Provider"
          />
          <div className="grid-2">
            <div>
              <label className="m3-field-label">Provider API Key (Client BYOK)</label>
              <div className="row">
                <KeyRound size={15} color="var(--md-sys-color-primary)" />
                <input
                  type="password"
                  className="m3-input"
                  value={st.aiConfig.apiKey}
                  onChange={(e) => updateAiConfig({ apiKey: e.target.value })}
                  placeholder="Enter Gemini, Claude, or OpenAI key"
                />
              </div>
            </div>
            <div>
              <label className="m3-field-label">Model Identifier</label>
              <input
                className="m3-input mono"
                value={st.aiConfig.model}
                onChange={(e) => updateAiConfig({ model: e.target.value })}
              />
            </div>
          </div>
          <div className="row-between">
            <div>
              <strong style={{ fontSize: 13.5 }}>Require Human Approval Before Sending</strong>
              <div className="faint" style={{ fontSize: 12 }}>
                Enforces 2-phase draft review before the AI Agent can send any creator email.
              </div>
            </div>
            <M3Switch
              checked={st.aiConfig.requireHumanApprovalBeforeSend}
              onChange={(v) => updateAiConfig({ requireHumanApprovalBeforeSend: v })}
              ariaLabel="Require human approval"
            />
          </div>
        </div>
      )}

      {tab === 'limits' && (
        <div className="m3-card m3-card-pad stack" style={{ gap: 14 }}>
          <h3 style={{ fontSize: 16 }}>Deliverability & Anti-Spam Jitter</h3>
          <div className="grid-3">
            <div>
              <label className="m3-field-label">Daily Send Cap</label>
              <input
                type="number"
                className="m3-input num"
                value={st.mailConnection.dailyLimit}
                onChange={(e) => updateMailConnection({ dailyLimit: Number(e.target.value) || 100 })}
              />
            </div>
            <div>
              <label className="m3-field-label">Random Jitter Min (sec)</label>
              <input
                type="number"
                className="m3-input num"
                value={st.mailConnection.jitterMinSeconds}
                onChange={(e) =>
                  updateMailConnection({ jitterMinSeconds: Number(e.target.value) || 60 })
                }
              />
            </div>
            <div>
              <label className="m3-field-label">Follow-Up Wait (days)</label>
              <input
                type="number"
                className="m3-input num"
                value={st.mailConnection.followupWaitDays}
                onChange={(e) =>
                  updateMailConnection({ followupWaitDays: Number(e.target.value) || 3 })
                }
              />
            </div>
          </div>
          <div className="row-between">
            <div>
              <strong style={{ fontSize: 13.5 }}>Auto-Move Creator to Responded on Reply</strong>
              <div className="faint" style={{ fontSize: 12 }}>
                Stops active follow-up sequence immediately and extracts rates & links.
              </div>
            </div>
            <M3Switch
              checked={st.mailConnection.autoMoveOnReply}
              onChange={(v) => updateMailConnection({ autoMoveOnReply: v })}
              ariaLabel="Auto-move on reply"
            />
          </div>
        </div>
      )}

      {tab === 'vercel' && (
        <div className="grid-2">
          <div className="m3-card m3-card-pad stack">
            <div className="row">
              <ShieldCheck size={18} color="var(--md-ext-success)" />
              <h3 style={{ fontSize: 16 }}>1-Click Vercel Production Deployment</h3>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Built natively on <strong>Next.js 15 App Router</strong> for <strong>Vercel</strong>.
              Set your Supabase, Google Cloud Console, Microsoft Entra ID, and MCP Bearer token in
              Vercel Project Environment Variables and deploy with zero extra servers.
            </p>
            <pre className="m3-code">{`vercel --prod\n# OAuth Callbacks:\n# https://<your-app>.vercel.app/api/auth/google/callback\n# https://<your-app>.vercel.app/api/auth/microsoft/callback`}</pre>
          </div>
          <div className="m3-card m3-card-pad stack">
            <h3 style={{ fontSize: 16 }}>Material Design 3 Appearance</h3>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Toggle between Swiss-Bauhaus <strong>Obsidian & Sandstone Dark</strong> (default) and{' '}
              <strong>Warm Alabaster Light</strong>.
            </p>
            <button type="button" className="m3-btn filled" onClick={onToggleTheme}>
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              Switch to {theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
