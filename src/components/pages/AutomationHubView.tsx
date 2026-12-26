'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Play,
  ShieldCheck,
  Terminal,
  Webhook,
  Workflow,
} from 'lucide-react';
import { IRM_MCP_TOOLS, simulateMcpRpcCall } from '@/lib/demoMcpEngine';
import { M3Chip, M3Segmented } from '../m3/M3Primitives';

export function AutomationHubView({ onToast }: { onToast: (msg: string) => void }) {
  const [section, setSection] = useState<'mcp' | 'n8n' | 'clients'>('mcp');
  const [selectedTool, setSelectedTool] = useState(IRM_MCP_TOOLS[0].name);
  const [rpcOutput, setRpcOutput] = useState(() =>
    simulateMcpRpcCall(IRM_MCP_TOOLS[0].name, IRM_MCP_TOOLS[0].sampleArgs)
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [n8nEventResult, setN8nEventResult] = useState<string | null>(null);

  const runTool = (toolName: string) => {
    const spec = IRM_MCP_TOOLS.find((t) => t.name === toolName) ?? IRM_MCP_TOOLS[0];
    setSelectedTool(spec.name);
    const res = simulateMcpRpcCall(spec.name, spec.sampleArgs);
    setRpcOutput(res);
    onToast(`Executed MCP tool "${spec.name}" (JSON-RPC 2.0)`);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast('Copied configuration snippet to clipboard');
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onToast('Select and copy the snippet manually');
    }
  };

  const claudeAntigravityConfig = JSON.stringify(
    {
      mcpServers: {
        'asaddevlabs-irm': {
          serverUrl: 'https://your-irm-app.vercel.app/api/mcp',
          headers: {
            Authorization: 'Bearer <YOUR_IRM_MCP_TOKEN>',
          },
        },
      },
    },
    null,
    2
  );

  const n8nWebhookSample = JSON.stringify(
    {
      event: 'deal.signed',
      store: 'Velour Botanicals',
      storeDomain: 'velourbotanicals.example.com',
      creator: {
        name: 'Claire Bennett',
        username: 'claire.skinlab',
        dealValue: 1450,
        requestedDiscountCode: 'CLAIRE15',
      },
      hmacHeader: 'x-irm-signature-256: sha256=9f4a...verified',
    },
    null,
    2
  );

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Custom MCP Server & n8n Bridge</h1>
          <p className="page-sub">
            Connect Claude, Antigravity, Cursor, and 24/7 n8n workflows directly into your
            multi-store Shopify IRM deployed on Vercel.
          </p>
        </div>
        <M3Segmented
          value={section}
          onChange={setSection}
          options={[
            { value: 'mcp', label: 'MCP Playground', icon: <Terminal size={14} /> },
            { value: 'n8n', label: 'n8n Webhooks', icon: <Workflow size={14} /> },
            { value: 'clients', label: 'Client Configs', icon: <ShieldCheck size={14} /> },
          ]}
          ariaLabel="Automation Hub section"
        />
      </div>

      {section === 'mcp' && (
        <div className="grid-2-1">
          <div className="m3-card">
            <div className="m3-card-head">
              <div>
                <h3 style={{ fontSize: 16 }}>7 Least-Privilege IRM MCP Tools</h3>
                <div className="faint mono" style={{ fontSize: 12 }}>
                  POST /api/mcp · MCP 2025-06-18 · Streamable HTTP
                </div>
              </div>
              <M3Chip tone="success" dot>
                0 Destructive Deletes
              </M3Chip>
            </div>
            <div style={{ padding: 14 }} className="stack">
              {IRM_MCP_TOOLS.map((tool) => {
                const active = tool.name === selectedTool;
                return (
                  <div
                    key={tool.name}
                    className="m3-card m3-card-pad row-between"
                    style={{
                      background: active
                        ? 'var(--md-sys-color-surface-container-high)'
                        : 'var(--md-sys-color-surface-container-low)',
                      borderColor: active
                        ? 'var(--md-sys-color-primary)'
                        : 'var(--md-sys-color-outline-variant)',
                    }}
                  >
                    <div>
                      <div className="row" style={{ gap: 8 }}>
                        <code style={{ fontWeight: 600, fontSize: 13 }}>{tool.name}</code>
                        <M3Chip
                          tone={
                            tool.mode === 'read'
                              ? 'info'
                              : tool.mode === 'gated'
                                ? 'warning'
                                : 'primary'
                          }
                        >
                          {tool.mode}
                        </M3Chip>
                      </div>
                      <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>
                        {tool.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="m3-btn primary-tonal sm"
                      onClick={() => runTool(tool.name)}
                    >
                      <Play size={12} /> Run
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="stack">
            <div className="m3-card m3-card-pad stack">
              <div className="row-between">
                <h3 style={{ fontSize: 15 }}>JSON-RPC 2.0 Request</h3>
                <M3Chip>POST /api/mcp</M3Chip>
              </div>
              <pre className="m3-code">{JSON.stringify(rpcOutput.request, null, 2)}</pre>
            </div>
            <div className="m3-card m3-card-pad stack">
              <div className="row-between">
                <h3 style={{ fontSize: 15 }}>Live Tool Response</h3>
                <M3Chip tone="success">200 OK</M3Chip>
              </div>
              <pre className="m3-code" style={{ maxHeight: 360 }}>
                {JSON.stringify(rpcOutput.response, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {section === 'n8n' && (
        <div className="grid-2">
          <div className="m3-card m3-card-pad stack">
            <div className="row-between">
              <div className="row">
                <Webhook size={18} color="var(--md-sys-color-primary)" />
                <h3 style={{ fontSize: 16 }}>Included n8n Workflow Blueprints</h3>
              </div>
              <M3Chip tone="primary">HMAC-SHA256</M3Chip>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Import the two ready-to-run JSON workflows from <span className="mono">n8n-workflows/</span>{' '}
              directly into n8n to bridge Shopify, Apify creator discovery, and this IRM:
            </p>
            <div
              className="m3-card m3-card-pad stack"
              style={{ background: 'var(--md-sys-color-surface-container-low)' }}
            >
              <strong style={{ fontSize: 13.5 }}>
                1. Deal Signed → Auto-Create Shopify Affiliate Discount Code
              </strong>
              <span className="faint" style={{ fontSize: 12 }}>
                Triggers when any creator moves to Deal stage. Verifies HMAC, creates a 15% code
                in the matching Shopify storefront, and updates the IRM record via MCP.
              </span>
              <span className="mono faint" style={{ fontSize: 11.5 }}>
                n8n-workflows/irm-deal-to-shopify-discount.json
              </span>
            </div>
            <div
              className="m3-card m3-card-pad stack"
              style={{ background: 'var(--md-sys-color-surface-container-low)' }}
            >
              <strong style={{ fontSize: 13.5 }}>
                2. Scheduled Apify Creator Discovery → IRM MCP Upsert
              </strong>
              <span className="faint" style={{ fontSize: 12 }}>
                Filters TikTok/Instagram creators deterministically (zero LLM cost) and pushes
                qualified leads into the target store campaign via <span className="mono">POST /api/mcp</span>.
              </span>
              <span className="mono faint" style={{ fontSize: 11.5 }}>
                n8n-workflows/apify-discovery-to-irm-mcp.json
              </span>
            </div>
            <button
              type="button"
              className="m3-btn filled"
              onClick={() => {
                setN8nEventResult(
                  JSON.stringify(
                    {
                      ok: true,
                      route: 'POST /api/n8n/webhook',
                      verifiedHmac: true,
                      event: 'deal.signed',
                      shopifyCodeCreated: 'CLAIRE15',
                      latencyMs: 42,
                    },
                    null,
                    2
                  )
                );
                onToast('Simulated signed n8n deal.signed webhook successfully');
              }}
            >
              <Play size={14} /> Fire Simulated Signed n8n Event
            </button>
          </div>

          <div className="stack">
            <div className="m3-card m3-card-pad stack">
              <h3 style={{ fontSize: 15 }}>Outbound Signed Payload</h3>
              <pre className="m3-code">{n8nWebhookSample}</pre>
            </div>
            {n8nEventResult && (
              <div className="m3-card m3-card-pad stack">
                <div className="row-between">
                  <h3 style={{ fontSize: 15 }}>n8n Verification Ack</h3>
                  <M3Chip tone="success">200 Verified</M3Chip>
                </div>
                <pre className="m3-code">{n8nEventResult}</pre>
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'clients' && (
        <div className="grid-2">
          <div className="m3-card m3-card-pad stack">
            <div className="row-between">
              <h3 style={{ fontSize: 16 }}>Claude Desktop / Antigravity / Cursor</h3>
              <button
                type="button"
                className="m3-btn tonal sm"
                onClick={() => void copyText('mcp', claudeAntigravityConfig)}
              >
                {copiedKey === 'mcp' ? <Check size={13} /> : <Copy size={13} />}
                {copiedKey === 'mcp' ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Deploy this Next.js IRM to <strong>Vercel</strong>, set{' '}
              <span className="mono">IRM_MCP_BEARER_TOKEN</span> in Vercel Environment Variables,
              and add this block to your AI client:
            </p>
            <pre className="m3-code">{claudeAntigravityConfig}</pre>
          </div>

          <div className="m3-card m3-card-pad stack">
            <h3 style={{ fontSize: 16 }}>Why Combine Built-in AI + External MCP + n8n?</h3>
            <div className="stack" style={{ gap: 10, fontSize: 13 }}>
              <div className="m3-card m3-card-pad" style={{ background: 'var(--md-sys-color-surface-container-low)' }}>
                <strong>Built-in BYOK AI Agent</strong>
                <div className="faint" style={{ marginTop: 3 }}>
                  Lives right inside the CRM for non-technical brand managers — paste a Gemini,
                  Claude, or OpenAI key and draft creator negotiations in 1 click.
                </div>
              </div>
              <div className="m3-card m3-card-pad" style={{ background: 'var(--md-sys-color-surface-container-low)' }}>
                <strong>Streamable HTTP MCP (/api/mcp)</strong>
                <div className="faint" style={{ marginTop: 3 }}>
                  Lets power users pull multi-store IRM data directly inside Claude, Antigravity,
                  or Cursor alongside Shopify & analytics tools.
                </div>
              </div>
              <div className="m3-card m3-card-pad" style={{ background: 'var(--md-sys-color-surface-container-low)' }}>
                <strong>n8n 24/7 Nervous System</strong>
                <div className="faint" style={{ marginTop: 3 }}>
                  Handles deterministic background automation at $0 LLM token cost — scheduled
                  Apify scraping, HMAC webhooks, and instant Shopify affiliate code provisioning.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
