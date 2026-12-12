import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Fredoka, Nunito } from 'next/font/google';
import { ClientRoot } from '@/components/ClientRoot';
import './globals.css';

const fredoka = Fredoka({ subsets: ['latin'], variable: '--font-fredoka', weight: ['500', '600', '700'] });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito', weight: ['600', '700', '800', '900'] });

const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'ParesPeste · ¡Nadie quiere los calcetines apestosos!', template: '%s · ParesPeste' },
  description:
    'Juego de cartas multijugador gratis en el navegador. Junta pares de calcetines, roba a tus amigos y no te quedes con La Peste. Salas privadas, sin descargas, en móvil o computador.',
  applicationName: 'ParesPeste',
  openGraph: {
    title: 'ParesPeste',
    description: 'Junta pares de calcetines y pásale La Peste a tus amigos. Multijugador gratis.',
    type: 'website',
  },
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fff6ea',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  return (
    <html lang="es" className={`${fredoka.variable} ${nunito.variable}`}>
      <body>
        {adClient && (
          <Script
            async
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`}
          />
        )}
        <ClientRoot>{children}</ClientRoot>
      </body>
    </html>
  );
}
