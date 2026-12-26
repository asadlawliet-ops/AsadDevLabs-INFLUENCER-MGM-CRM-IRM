<div align="center">

<img src="public/logo.png" alt="AsadDevLabs Logo" width="64" height="64" />

# AsadDevLabs Multi-Store Influencer CRM / IRM

**Production Influencer Relationship Management (IRM) platform for multi-store Shopify brands — built with Next.js 15, Google Material Design 3, 3-Way Self-Serve Mail Auth (Google Cloud, Microsoft Entra ID, Custom SMTP/IMAP), a Built-In BYOK AI Agent, a Custom Streamable HTTP MCP Server, and an HMAC-Verified n8n Automation Bridge.**

Built and maintained by **[AsadDevLabs](https://www.asaddevlabs.site/)** · MIT License

![Next.js 15](https://img.shields.io/badge/Next.js-15.5-0E0E0E?logo=nextdotjs&logoColor=FFFBF0)
![Deploy on Vercel](https://img.shields.io/badge/Deploy-Vercel-0E0E0E?logo=vercel&logoColor=FFFBF0)
![Google Material 3](https://img.shields.io/badge/Design-Google_Material_3-DE9763)
![MCP 2025-06-18](https://img.shields.io/badge/MCP-Streamable_HTTP-7E4D2D)
![n8n Ready](https://img.shields.io/badge/Automation-n8n_Webhooks-D06328)
![License](https://img.shields.io/badge/License-MIT-141413)

**[Live Interactive Demo →](https://asadlawliet-ops.github.io/AsadDevLabs-INFLUENCER-MGM-CRM-IRM/)** · **[AsadDevLabs](https://www.asaddevlabs.site/)**

</div>

<br/>

### Live Interaction Preview

![Interactive walkthrough of AsadDevLabs Multi-Store IRM](preview/demo-dark.gif)

> **Try it live in seconds:** Open the **[Live Interactive Demo](https://asadlawliet-ops.github.io/AsadDevLabs-INFLUENCER-MGM-CRM-IRM/)** (zero login or API keys required) to test multi-store filtering, creator negotiation threads, the built-in AI Agent, the JSON-RPC 2.0 MCP Playground, and the 3-way OAuth onboarding flow.

---

## Visual Gallery

| Multi-Store Executive Dashboard (Dark) | Store-Isolated Shopify Campaigns |
| :---: | :---: |
| ![Multi-Store Executive Dashboard](preview/dashboard-dark.png) | ![Multi-Store Shopify Campaigns](preview/campaigns-multistore-dark.png) |

| Creator Pipeline & Negotiation Drawer | Built-In BYOK AI Agent (2-Phase Approval) |
| :---: | :---: |
| ![Pipeline and Creator Drawer](preview/pipeline-drawer-dark.png) | ![Built-in BYOK AI Agent](preview/ai-agent-dark.png) |

| Custom Streamable HTTP MCP & n8n Hub | 3-Way Self-Serve Mail Onboarding |
| :---: | :---: |
| ![MCP and n8n Hub](preview/mcp-n8n-hub-dark.png) | ![3-Way Self-Serve Auth](preview/login-3way-auth-dark.png) |

| Warm Alabaster Light Mode (Material 3) |
| :---: |
| ![Light Theme Dashboard](preview/dashboard-light.png) |

---

## What It Solves

- **Multi-Store Shopify Chaos:** Brands running 2+ Shopify storefronts (e.g., skincare + body care) no longer mix creator sheets, templates, or affiliate codes. One workspace isolates campaigns, KPIs, and outreach pipelines cleanly per store.
- **Zero-Friction Client Mail Onboarding:** Instead of locking clients into one email vendor, users sign in and send outreach immediately via **Google Cloud Console OAuth (Gmail API)**, **Microsoft Entra ID OAuth (Outlook / M365 Graph)**, or **Custom Business SMTP / IMAP**.
- **Human-Safe AI & 24/7 Deterministic Ops:** Non-technical brand managers talk directly to their IRM using their own **Google AI Studio (Gemini)**, **Anthropic (Claude)**, or **OpenAI (GPT)** API key — while developers and power users connect **Claude / Antigravity / Cursor** via `/api/mcp` and run `$0`-LLM-cost background workflows in **n8n**.

---

## Features

| Capability | Details |
| :--- | :--- |
| **Multi-Store Shopify IRM** | Register unlimited Shopify storefronts, run separate creator campaigns per store, and track every creator through `Outreach → Sent → Responded → Deal` with negotiated rates, agreement links, video deliverables, and affiliate codes. |
| **3-Way Self-Serve Mail Auth** | Native Next.js Vercel API routes for **Google Cloud OAuth 2.0** (`/api/auth/google/*`), **Microsoft Entra ID** (`/api/auth/microsoft/*`), and **Custom SMTP / IMAP** (`nodemailer`) with humanized 60–120s anti-spam jitter. |
| **Built-In BYOK AI Agent** | Client-configured **Google Gemini**, **Anthropic Claude**, or **OpenAI GPT** agent (`/api/ai/agent`) that queries store pipelines, advances deal stages, and drafts creator counter-offers behind a strict **2-phase human approval lock** (plus zero-key Demo Sandbox). |
| **Custom Streamable HTTP MCP** | Standards-compliant **MCP 2025-06-18 / JSON-RPC 2.0** endpoint (`POST /api/mcp`) with timing-safe Bearer auth and 7 least-privilege IRM tools (`0` destructive deletes). |
| **n8n Automation Bridge** | HMAC-SHA256 verified webhook endpoint (`/api/n8n/webhook`) plus 2 importable workflow JSONs (`n8n-workflows/`) for auto-creating Shopify discount codes on `deal.signed` and syncing Apify creator discovery batches. |
| **Google Material Design 3 UI** | Built with official **`@material/web` v2.5.0** and Material 3 tonal CSS tokens styled in AsadDevLabs' Swiss-Bauhaus **Obsidian (`#0E0E0E`) & Sandstone (`#DE9763`)** Dark Theme + Warm Alabaster Light Mode, `Outfit` Bold/ExtraBold headings, and M3 Single-Select Segmented Buttons. |

---

## Architecture

```mermaid
flowchart LR
    subgraph Stores["Multi-Store Shopify Brands"]
        S1["Velour Botanicals"]
        S2["Atelier Solis"]
    end

    subgraph App["Next.js 15 App Router on Vercel (Google Material Design 3)"]
        UI["Multi-Store Dashboard · Campaigns · Pipeline"]
        Auth["3-Way Mail Auth: Google Cloud · Entra ID · SMTP/IMAP"]
        AI["Built-In BYOK AI Agent (Gemini · Claude · GPT)"]
    end

    subgraph API["Vercel Serverless Route Handlers"]
        Mail["/api/mail/send & /api/mail/sync"]
        MCP["/api/mcp (Streamable HTTP JSON-RPC 2.0)"]
        Hook["/api/n8n/webhook (HMAC-SHA256)"]
    end

    subgraph Ecosystem["Connected Client Stack"]
        Clients["Claude · Antigravity · Cursor"]
        N8N["n8n Workflows (Shopify Codes · Apify Discovery)"]
        DB["Supabase PostgreSQL (irm_* Schema)"]
    end

    Stores --> UI
    UI --> Auth --> Mail
    UI --> AI --> MCP
    Clients <--> MCP
    N8N <--> Hook
    N8N <--> MCP
    API <--> DB
```

---

## File Structure

```text
AsadDevLabs-INFLUENCER-MGM-CRM-IRM/
├── src/
│   ├── app/
│   │   ├── layout.tsx                      # Google Fonts (Outfit, Roboto, JetBrains Mono) + M3 root
│   │   ├── page.tsx                        # Interactive Multi-Store IRM entry
│   │   └── api/
│   │       ├── auth/google/{start,callback}/route.ts
│   │       ├── auth/microsoft/{start,callback}/route.ts
│   │       ├── mail/{send,sync}/route.ts   # Gmail API + MS Graph + Nodemailer SMTP
│   │       ├── ai/agent/route.ts           # BYOK Gemini / Claude / OpenAI router
│   │       ├── mcp/route.ts                # Streamable HTTP MCP 2025-06-18 server
│   │       └── n8n/webhook/route.ts        # HMAC-SHA256 n8n webhook bridge
│   ├── components/
│   │   ├── IrmWorkspace.tsx                # M3 Navigation Drawer + Multi-Store Top Bar
│   │   ├── LeadDrawer.tsx                  # Creator email thread + deal/deliverables side sheet
│   │   ├── AiAgentDrawer.tsx               # Built-in BYOK AI Agent chat + approval gate
│   │   ├── LaunchOutreachModal.tsx         # Jittered multi-store batch wave launcher
│   │   ├── m3/M3Primitives.tsx             # Official @material/web v2.5 + M3 segmented controls
│   │   └── pages/                          # Dashboard, Campaigns, Pipeline, AutomationHub, Settings, Login
│   ├── data/                               # Reactive store + multi-store demo seed
│   └── styles/                             # Official Material 3 Dark/Light tonal tokens
├── supabase/schema.sql                     # Clean production irm_* PostgreSQL schema + RLS
├── n8n-workflows/                          # Ready-to-import n8n JSON blueprints
├── scripts/build-pages.mjs                 # Static interactive demo export for GitHub Pages
├── vercel.json                             # Native Vercel Next.js serverless config
└── .env.example                            # Complete Vercel environment variable template
```

---

## Quick Start & Vercel Deployment

### 1. Run Locally (Zero Backend Required)
```bash
git clone https://github.com/asadlawliet-ops/AsadDevLabs-INFLUENCER-MGM-CRM-IRM.git
cd AsadDevLabs-INFLUENCER-MGM-CRM-IRM
npm install
npm run dev
```
Open `http://localhost:3000` — the app boots straight into the populated multi-store interactive demo workspace.

### 2. Deploy Full Production Stack to Vercel
1. Create a Supabase project and apply [`supabase/schema.sql`](supabase/schema.sql).
2. Import this repository into **[Vercel](https://vercel.com/)** (auto-detected as Next.js 15 via [`vercel.json`](vercel.json)).
3. Add environment variables from [`.env.example`](.env.example) in Vercel Project Settings:
   - `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - **Google Cloud Console:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (Redirect URI: `https://<your-app>.vercel.app/api/auth/google/callback`)
   - **Microsoft Entra ID:** `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID=common` (Redirect URI: `https://<your-app>.vercel.app/api/auth/microsoft/callback`)
   - **MCP & n8n:** `IRM_MCP_BEARER_TOKEN`, `N8N_WEBHOOK_SECRET`

### 3. Connect Claude / Antigravity / Cursor via MCP
```json
{
  "mcpServers": {
    "asaddevlabs-irm": {
      "serverUrl": "https://<your-app>.vercel.app/api/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_IRM_MCP_TOKEN>"
      }
    }
  }
}
```

---

## About AsadDevLabs

**[AsadDevLabs](https://www.asaddevlabs.site/)** builds custom Next.js + Vercel web applications, multi-store Shopify OS 2.0 themes, custom MCP servers, AI agent workflows, and n8n automation pipelines for e-commerce brands and agencies.

Want this Multi-Store IRM deployed and customized for your Shopify brands? **[Work with AsadDevLabs →](https://www.asaddevlabs.site/)**

## License

[MIT](LICENSE) © 2026 AsadDevLabs
