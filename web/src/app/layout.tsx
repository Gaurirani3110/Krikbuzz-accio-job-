import type { Metadata, Viewport } from 'next';
import './globals.css';
import Providers from '@/components/Providers';

export const metadata: Metadata = {
  title: 'Krikbuzz Live',
  description: 'Live cricket scores, ball-by-ball updates, predictions, chat, and match Q&A.',
  applicationName: 'Krikbuzz Live',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Krikbuzz' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/icon-192.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#f6f8f6',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-reduce-motion="false">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
