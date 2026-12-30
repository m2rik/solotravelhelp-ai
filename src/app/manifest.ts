import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'solotravelhelp.ai',
    short_name: 'SoloTravelHelp',
    description:
      'Offline-first solo travel triage, Tier 0 emergency contacts, verified city workarounds, and live local volunteer help.',
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
