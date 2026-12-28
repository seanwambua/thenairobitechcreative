import type { MetadataRoute } from 'next';
import { logo } from '@/lib/placeholder-images.json';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'The Nairobi Tech Creative',
    short_name: 'Nairobi Tech',
    description:
      'African solutions, global markets. Tech consulting, product development, DevOps and business systems from Nairobi.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#f97316',
    icons: [
      {
        src: logo.imageUrl,
        sizes: 'any',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
