import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'V-Inveztor',
    short_name: 'V-Inveztor',
    description: 'Funding and financing marketplace',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#2a4ab7',
    icons: [192, 512].map((size) => ({
      src: `/icons/app-${size}.png`,
      sizes: `${size}x${size}`,
      type: 'image/png',
    })),
  };
}
