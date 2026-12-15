import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './globals.css';
import '@/components/agents/avatars.css';
import '@/components/brand/brand.css';
import '@/components/workspace/workspace.css';
import '@/components/landing/landing.css';
import { SettingsDialog } from '@/components/ui/Settings';
import { PwaRuntime } from '@/components/ui/Pwa';
import { BOOT_SCRIPT } from '@/lib/boot';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://foton-web.vercel.app'),
  title: 'Foton — See what one perspective misses',
  description: 'Two AI investigators research any Solana token from opposite angles with live CoinGecko and on-chain evidence, then reconcile what is supported, contested or unknown.',
  applicationName: 'Foton',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/brand/favicon-32.png', sizes: '32x32' }],
    apple: '/brand/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Foton', statusBarStyle: 'black-translucent' },
  openGraph: {
    title: 'Foton — See what one perspective misses',
    description: 'Two AI investigators. Opposite angles. One evidence-backed report on any Solana token.',
    type: 'website',
    images: [{ url: '/assets/og-image.png', width: 1200, height: 630, alt: 'Foton: two investigators, Lens and Probe, converging on one aperture.' }],
  },
  twitter: { card: 'summary_large_image', title: 'Foton — See what one perspective misses', images: ['/assets/og-image.png'] },
};

export const viewport: Viewport = { themeColor: '#0B1020', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Before paint: enables reveal motion only when JS runs, applies the saved motion setting, pauses loops in hidden tabs. */}
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        {children}
        <SettingsDialog />
        <PwaRuntime />
      </body>
    </html>
  );
}
