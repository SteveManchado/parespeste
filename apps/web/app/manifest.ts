import type { MetadataRoute } from 'next';

// Permite «instalar» ParesPeste como app (Añadir a pantalla de inicio).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ParesPeste',
    short_name: 'ParesPeste',
    description: 'Junta pares de calcetines y pásale La Peste a tus amigos',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fff6ea',
    theme_color: '#fff6ea',
    categories: ['games', 'entertainment'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
