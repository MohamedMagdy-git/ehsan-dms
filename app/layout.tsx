import type { Metadata, Viewport } from 'next';
import { Amiri, Amiri_Quran, Aref_Ruqaa, Vazirmatn } from 'next/font/google';
import './globals.css';
import { ServiceWorkerRegister } from '@/components/common/service-worker-register';
import { ToastProvider } from '@/context/toast-context';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

const amiriQuran = Amiri_Quran({
  subsets: ['arabic'],
  weight: '400',
  variable: '--font-amiri-quran',
  display: 'swap',
});

const arefRuqaa = Aref_Ruqaa({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-aref-ruqaa',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#005756',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://ehsan-dms.vercel.app'),
  title: 'منظومة إحسان — إدارة المساعدات الإنسانية',
  description:
    '﴿ هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ ﴾ — منظومة متكاملة لإدارة المساعدات الإنسانية والبحث الميداني.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'إحسان',
  },
  icons: {
    icon: [
      { url: '/icon.svg?v=2', type: 'image/svg+xml' },
      { url: '/api/pwa-icon?size=192&purpose=any&v=3', sizes: '192x192', type: 'image/png' },
      { url: '/api/pwa-icon?size=512&purpose=any&v=3', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/api/pwa-icon?size=180&purpose=any&v=3', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'منظومة إحسان — إدارة المساعدات الإنسانية',
    description:
      '﴿ هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ ﴾ — منظومة متكاملة لإدارة المساعدات الإنسانية والبحث الميداني.',
    url: 'https://ehsan-dms.vercel.app',
    siteName: 'منظومة إحسان',
    locale: 'ar_EG',
    type: 'website',
    images: [
      {
        url: '/og-image.jpeg',
        width: 1200,
        height: 630,
        alt: 'منظومة إحسان',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'منظومة إحسان — إدارة المساعدات الإنسانية',
    description:
      '﴿ هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ ﴾ — منظومة متكاملة لإدارة المساعدات الإنسانية والبحث الميداني.',
    images: ['/og-image.jpeg'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${vazirmatn.variable} ${amiri.variable} ${amiriQuran.variable} ${arefRuqaa.variable} h-full overflow-x-hidden`}
      suppressHydrationWarning
    >
      <head>
        <meta name="theme-color" content="#005756" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="color-scheme" content="light" />
      </head>
      <body
        className="h-full bg-[var(--app-canvas)] text-slate-900 antialiased selection:bg-[var(--brand-primary)] selection:text-white overflow-x-hidden w-full"
        suppressHydrationWarning
      >
        <ToastProvider>
          <ServiceWorkerRegister />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
