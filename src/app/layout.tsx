import type { Metadata } from 'next';
import { Outfit, Roboto, JetBrains_Mono } from 'next/font/google';
import '@/styles/m3-tokens.css';
import '@/styles/m3-app.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-outfit',
  display: 'swap',
});

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-roboto',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AsadDevLabs IRM — Multi-Store Shopify Influencer CRM & AI Ops',
  description:
    'Multi-Store Shopify Influencer CRM/IRM built with Next.js 15, Google Material Design 3, 3-Way Mail Auth (Google Cloud, Microsoft Entra ID, SMTP/IMAP), Built-in BYOK AI Agent, Streamable HTTP MCP Server, and n8n Automation Bridge.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${outfit.variable} ${roboto.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
