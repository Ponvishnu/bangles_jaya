import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Jaya Bridal Bangles',
    short_name: 'Jaya Bangles',
    description: 'Handcrafted bridal bangles, hair accessories, custom designs, and online classes.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff9f5',
    theme_color: '#5b1837',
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
