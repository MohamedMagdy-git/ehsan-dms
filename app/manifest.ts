import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/researcher',
    name: 'منظومة إحسان — الباحث الميداني',
    short_name: 'إحسان',
    description:
      'تطبيق الباحث الميداني لمتابعة الحالات وإجراء البحوث والعمل أوفلاين ضمن منظومة إحسان.',
    start_url: '/researcher',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    dir: 'rtl',
    lang: 'ar',
    theme_color: '#005756',
    background_color: '#F8FAFC',
    icons: [
      {
        src: '/api/pwa-icon?size=192&purpose=any&v=3',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/api/pwa-icon?size=512&purpose=any&v=3',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/api/pwa-icon?size=192&purpose=maskable&v=3',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/api/pwa-icon?size=512&purpose=maskable&v=3',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon.svg?v=2',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
