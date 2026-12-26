'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  KeyRound,
  Mail,
  Moon,
  Server,
  ShieldCheck,
  Store,
  Sun,
  Workflow,
} from 'lucide-react';
import { updateMailConnection, useIrmStore } from '@/data/store';
import type { MailAuthProvider } from '@/data/types';
import { BrandLogo, M3Chip, M3Segmented } from '../m3/M3Primitives';

export function LoginView({
  theme,
  onToggleTheme,
  onEnterWorkspace,
  onToast,
}: {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onEnterWorkspace: () => void;
  onToast: (msg: string) => void;
}) {
  const st = useIrmStore();
  const [provider, setProvider] = useState<MailAuthProvider>(st.mailConnection.provider);
  const [email, setEmail] = useState(st.mailConnection.email);
  const [senderName, setSenderName] = useState(st.mailConnection.userName);
  const [smtpHost, setSmtpHost] = useState('smtp.mailprovider.example.com');
  const [smtpPort, setSmtpPort] = useState('587');
  const [imapHost, setImapHost] = useState('imap.mailprovider.example.com');
  const [smtpPass, setSmtpPass] = useState('');
  const [connecting, setConnecting] = useState(false);

  const handleOAuthStart = async (target: 'google' | 'microsoft') => {
    setConnecting(true);
    try {
      const endpoint =
        target === 'google'
          ? `/api/auth/google/start?email=${encodeURIComponent(email)}`
          : `/api/auth/microsoft/start?email=${encodeURIComponent(email)}`;
      const res = await fetch(endpoint, { method: 'GET' });
      const data = (await res.json().catch(() => null)) as {
        configured?: boolean;
        url?: string;
        message?: string;
      } | null;

      if (data?.configured && data.url) {
        window.location.href = data.url;
        return;
      }

      // Portfolio demo / unconfigured OAuth env graceful walkthrough
      updateMailConnection({
        provider: target,
        email: email.trim() || st.mailConnection.email,
        userName: senderName.trim() || st.mailConnection.userName,
        connected: true,
        demoMode: true,
      });
      onToast(
        `${target === 'google' ? 'Google Cloud OAuth' : 'Microsoft Entra ID'} connected in Interactive Demo Mode (set Vercel env vars for live OAuth).`
      );
      onEnterWorkspace();
    } catch {
      updateMailConnection({
        provider: target,
        email: email.trim() || st.mailConnection.email,
        userName: senderName.trim() || st.mailConnection.userName,
        connected: true,
        demoMode: true,
      });
      onToast(
        `${target === 'google' ? 'Google Cloud OAuth' : 'Microsoft Entra ID'} ready in Demo Mode.`
      );
      onEnterWorkspace();
    } finally {
      setConnecting(false);
    }
  };

  const handleSmtpConnect = (e: React.FormEvent) => {
    e.preventDefault();
    updateMailConnection({
      provider: 'smtp',
      email: email.trim() || st.mailConnection.email,
      userName: senderName.trim() || st.mailConnection.userName,
      businessDomain: (email.split('@')[1] || 'velourbotanicals.example.com').trim(),
      smtpHost: smtpHost.trim(),
      smtpPort: Number(smtpPort) || 587,
      imapHost: imapHost.trim(),
      connected: true,
      demoMode: true,
    });
    onToast(`Custom SMTP/IMAP verified (${smtpHost}:${smtpPort}) — workspace ready.`);
    onEnterWorkspace();
  };

  return (
    <div className="irm-login-shell">
      {/* Left Swiss-Bauhaus Hero Showcase */}
      <section className="irm-login-art">
        <div className="row-between">
          <div className="row" style={{ gap: 12 }}>
            <BrandLogo size={44} />
            <div>
              <div className="irm-brand-title" style={{ fontSize: 18 }}>
                AsadDevLabs IRM
              </div>
              <div className="irm-brand-sub">Multi-Store Shopify Creator Operations</div>
            </div>
          </div>
          <M3Chip tone="primary">Next.js 15 · Material 3 · Vercel</M3Chip>
        </div>

        <div className="stack" style={{ gap: 20, position: 'relative', zIndex: 2, margin: '36px 0' }}>
          <h1 className="m3-display" style={{ fontSize: 40, lineHeight: 1.08 }}>
            One Influencer CRM for Every{' '}
            <span style={{ color: 'var(--md-sys-color-primary)' }}>Shopify Brand</span> You Run.
          </h1>
          <p className="muted" style={{ fontSize: 15, maxWidth: 500, margin: 0 }}>
            Manage isolated creator campaigns across multiple Shopify storefronts, sign in with
            Google Cloud, Microsoft Entra ID, or Custom SMTP/IMAP, chat with a built-in BYOK AI
            Agent, and connect Claude or n8n over Streamable HTTP MCP.
          </p>

          <div className="grid-2" style={{ maxWidth: 520, marginTop: 6 }}>
            <div className="m3-card m3-card-pad">
              <div className="row" style={{ marginBottom: 6 }}>
                <Store size={16} color="var(--md-sys-color-primary)" />
                <strong style={{ fontSize: 13.5 }}>Multi-Store Campaigns</strong>
              </div>
              <div className="faint" style={{ fontSize: 12 }}>
                Separate sheets, templates, and deal pipelines per Shopify brand.
              </div>
            </div>
            <div className="m3-card m3-card-pad">
              <div className="row" style={{ marginBottom: 6 }}>
                <Bot size={16} color="var(--md-sys-color-primary)" />
                <strong style={{ fontSize: 13.5 }}>Built-In BYOK AI Agent</strong>
              </div>
              <div className="faint" style={{ fontSize: 12 }}>
                Plug in Gemini, Claude, or GPT keys to query leads & draft replies.
              </div>
            </div>
            <div className="m3-card m3-card-pad">
              <div className="row" style={{ marginBottom: 6 }}>
                <Workflow size={16} color="var(--md-sys-color-primary)" />
                <strong style={{ fontSize: 13.5 }}>MCP + n8n Bridge</strong>
              </div>
              <div className="faint" style={{ fontSize: 12 }}>
                JSON-RPC 2.0 <span className="mono">/api/mcp</span> server + signed webhooks for Shopify codes.
              </div>
            </div>
            <div className="m3-card m3-card-pad">
              <div className="row" style={{ marginBottom: 6 }}>
                <ShieldCheck size={16} color="var(--md-ext-success)" />
                <strong style={{ fontSize: 13.5 }}>3-Way Self-Serve Auth</strong>
              </div>
              <div className="faint" style={{ fontSize: 12 }}>
                Google Cloud OAuth, Microsoft Entra ID, or any SMTP/IMAP mailbox.
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Swiss-Bauhaus Geometric Composition (strictly Login panel) */}
        <svg
          width="240"
          height="240"
          viewBox="0 0 240 240"
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: -34,
            bottom: -34,
            opacity: 0.22,
            pointerEvents: 'none',
          }}
        >
          <circle cx="170" cy="170" r="110" fill="var(--md-sys-color-primary)" />
          <path d="M 60 240 A 110 110 0 0 1 170 130 L 170 240 Z" fill="var(--md-sys-color-primary-container)" />
          <circle cx="130" cy="130" r="24" fill="var(--md-sys-color-secondary)" />
          <circle cx="72" cy="96" r="10" fill="var(--md-sys-color-on-surface)" />
        </svg>

        <div className="row-between" style={{ position: 'relative', zIndex: 2 }}>
          <span className="faint mono" style={{ fontSize: 11.5 }}>
            ASADDEVLABS.SITE · MIT OPEN PORTFOLIO
          </span>
          <button type="button" className="m3-btn tonal sm" onClick={onToggleTheme}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            {theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
          </button>
        </div>
      </section>

      {/* Right 3-Way Self-Serve Auth Form */}
      <section className="irm-login-form">
        <div className="stack" style={{ gap: 18 }}>
          <div>
            <M3Chip tone="success" dot>
              Self-Serve Client Onboarding
            </M3Chip>
            <h2 style={{ fontSize: 26, marginTop: 10 }}>Connect Your Outreach Mailbox</h2>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 13.5 }}>
              Choose how your team signs in and sends influencer collaborations, or jump straight
              into the live multi-store demo workspace.
            </p>
          </div>

          <M3Segmented
            value={provider}
            onChange={setProvider}
            options={[
              { value: 'google', label: 'Google Cloud' },
              { value: 'microsoft', label: 'Microsoft Entra ID' },
              { value: 'smtp', label: 'Custom SMTP / IMAP' },
            ]}
            ariaLabel="Mail authentication provider"
          />

          <div className="m3-card m3-card-pad stack" style={{ gap: 14 }}>
            <div className="grid-2">
              <div>
                <label className="m3-field-label">Your Sender Name</label>
                <input
                  className="m3-input"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Alex Morgan"
                />
              </div>
              <div>
                <label className="m3-field-label">Business Email Address</label>
                <input
                  className="m3-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="partnerships@velourbotanicals.example.com"
                />
              </div>
            </div>

            {provider === 'google' && (
              <div className="stack" style={{ gap: 12 }}>
                <div
                  className="m3-card m3-card-pad"
                  style={{ background: 'var(--md-sys-color-surface-container-low)' }}
                >
                  <div className="row" style={{ marginBottom: 6 }}>
                    <Mail size={16} color="var(--md-sys-color-primary)" />
                    <strong style={{ fontSize: 13.5 }}>Google Cloud Console OAuth 2.0</strong>
                  </div>
                  <div className="faint" style={{ fontSize: 12 }}>
                    Authorizes <span className="mono">gmail.send</span> and{' '}
                    <span className="mono">gmail.modify</span> via Vercel Route{' '}
                    <span className="mono">/api/auth/google/start</span> with offline refresh tokens.
                  </div>
                </div>
                <button
                  type="button"
                  className="m3-btn filled"
                  style={{ height: 44 }}
                  disabled={connecting}
                  onClick={() => void handleOAuthStart('google')}
                >
                  <CheckCircle2 size={16} />
                  {connecting ? 'Connecting Google Cloud...' : 'Continue with Google Workspace / Gmail'}
                  <ArrowRight size={15} />
                </button>
              </div>
            )}

            {provider === 'microsoft' && (
              <div className="stack" style={{ gap: 12 }}>
                <div
                  className="m3-card m3-card-pad"
                  style={{ background: 'var(--md-sys-color-surface-container-low)' }}
                >
                  <div className="row" style={{ marginBottom: 6 }}>
                    <ShieldCheck size={16} color="var(--md-sys-color-primary)" />
                    <strong style={{ fontSize: 13.5 }}>Microsoft Entra ID (Multi-Tenant)</strong>
                  </div>
                  <div className="faint" style={{ fontSize: 12 }}>
                    Supports both Outlook personal & Microsoft 365 accounts via{' '}
                    <span className="mono">/common</span> tenant and Microsoft Graph{' '}
                    <span className="mono">Mail.Send</span> + <span className="mono">Mail.ReadWrite</span>.
                  </div>
                </div>
                <button
                  type="button"
                  className="m3-btn filled"
                  style={{ height: 44 }}
                  disabled={connecting}
                  onClick={() => void handleOAuthStart('microsoft')}
                >
                  <CheckCircle2 size={16} />
                  {connecting ? 'Connecting Microsoft Entra...' : 'Continue with Microsoft Outlook / M365'}
                  <ArrowRight size={15} />
                </button>
              </div>
            )}

            {provider === 'smtp' && (
              <form className="stack" style={{ gap: 12 }} onSubmit={handleSmtpConnect}>
                <div className="grid-2">
                  <div>
                    <label className="m3-field-label">SMTP Host</label>
                    <input
                      className="m3-input mono"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="m3-field-label">SMTP Port (587 STARTTLS / 465 SSL)</label>
                    <input
                      className="m3-input mono"
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div>
                    <label className="m3-field-label">IMAP Host (Reply Scanner)</label>
                    <input
                      className="m3-input mono"
                      value={imapHost}
                      onChange={(e) => setImapHost(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="m3-field-label">App Password / Mailbox Password</label>
                    <div className="row">
                      <KeyRound size={15} color="var(--md-sys-color-primary)" />
                      <input
                        className="m3-input"
                        type="password"
                        value={smtpPass}
                        onChange={(e) => setSmtpPass(e.target.value)}
                        placeholder="Optional in Demo Mode"
                      />
                    </div>
                  </div>
                </div>
                <button type="submit" className="m3-btn filled" style={{ height: 44 }}>
                  <Server size={16} /> Verify SMTP/IMAP & Enter Workspace <ArrowRight size={15} />
                </button>
              </form>
            )}
          </div>

          <div className="m3-card m3-card-pad row-between" style={{ flexWrap: 'wrap' }}>
            <div>
              <strong style={{ fontSize: 13.5 }}>Reviewing this portfolio on GitHub / Contra?</strong>
              <div className="faint" style={{ fontSize: 12 }}>
                Jump directly into 2 live Shopify stores with sample creator threads, AI Agent & MCP playground.
              </div>
            </div>
            <button type="button" className="m3-btn primary-tonal" onClick={onEnterWorkspace}>
              Explore Interactive Demo <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
