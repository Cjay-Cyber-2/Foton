import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './globals.css';
import '@/components/agents/avatars.css';
import '@/components/workspace/workspace.css';
import '@/components/landing/landing.css';
import { SettingsDialog } from '@/components/ui/Settings';
import { PwaRuntime } from '@/components/ui/Pwa';

export const metadata: Metadata = {
  title: 'Foton — See what one perspective misses',
  description: 'Two AI investigators research any Solana token from opposite angles with live CoinGecko and on-chain evidence, then reconcile what is supported, contested or unknown.',
  applicationName: 'Foton',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/brand/favicon-32.png', sizes: '32x32' }],
    apple: '/brand/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Foton', statusBarStyle: 'black-translucent' },
  openGraph: { title: 'Foton', description: 'Two perspectives. Evidence at the center.', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#0B1020', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">Skip to content</a>
        {children}
        <SettingsDialog />
        <PwaRuntime />
      </body>
    </html>
  );
}
