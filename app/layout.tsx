import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ServiceWorkerRegister } from '@/components/common/service-worker-register';
import { ToastProvider } from '@/context/toast-context';

export const viewport: Viewport = {
  themeColor: '#005756',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'منظومة إحسان | إدارة الحالات وتخصيص المساعدات',
  description: 'منصة شاملة لإدارة حالات المستحقين، والبحث الميداني الدوري، وإدارة التبرعات، وتخصيص الميزانية الشهرية المتغيرة وفق معايير الاحتياج والأولوية.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'إحسان',
  },
  icons: {
    icon: [
      { url: '/icon.svg?v=2', type: 'image/svg+xml' },
      { url: '/api/pwa-icon?size=192&v=2', sizes: '192x192', type: 'image/png' },
      { url: '/api/pwa-icon?size=512&v=2', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/api/pwa-icon?size=180&v=2', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'منظومة إحسان | إدارة الحالات وتخصيص المساعدات',
    description: 'منصة شاملة لإدارة حالات المستحقين، والبحث الميداني الدوري، وإدارة التبرعات، وتخصيص الميزانية الشهرية المتغيرة.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'منظومة إحسان | إدارة الحالات وتخصيص المساعدات',
    description: 'منصة شاملة لإدارة حالات المستحقين، والبحث الميداني الدوري، وإدارة التبرعات، وتخصيص الميزانية الشهرية المتغيرة.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className="h-full overflow-x-hidden" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#005756" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="color-scheme" content="light" />
      </head>
      <body className="h-full bg-[var(--app-canvas)] text-slate-900 antialiased selection:bg-[var(--brand-primary)] selection:text-white overflow-x-hidden w-full" suppressHydrationWarning>
        <ToastProvider>
          <ServiceWorkerRegister />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}

