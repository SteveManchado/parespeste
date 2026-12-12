import { ADSENSE_CLIENT, ADSENSE_PUB, SITE_URL } from '@/lib/config';
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Fredoka, Nunito } from 'next/font/google';
import { ClientRoot } from '@/components/ClientRoot';
import './globals.css';

const fredoka = Fredoka({ subsets: ['latin'], variable: '--font-fredoka', weight: ['500', '600', '700'] });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito', weight: ['600', '700', '800', '900'] });

const site = SITE_URL;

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
  appleWebApp: { capable: true, title: 'ParesPeste', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  // verificación del sitio en AdSense
  other: { 'google-adsense-account': ADSENSE_PUB },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fff6ea',
  colorScheme: 'light dark',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // adsbygoogle.js también muestra el aviso de consentimiento de Google (Europa/Reino Unido/Suiza)
  // cuando está activado en AdSense › Privacidad y mensajes.
  const adClient = ADSENSE_CLIENT;
  return (
    <html lang="es" className={`${fredoka.variable} ${nunito.variable}`} suppressHydrationWarning>
      <head>
        {/* aplica el tema antes de pintar para que no parpadee */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var s=JSON.parse(localStorage.getItem('pp_settings_v1')||'{}');var t=s.theme||'auto';var n=t==='night'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=n?'night':'day';if(s.reducedMotion)document.documentElement.classList.add('reduced')}catch(e){}`,
          }}
        />
      </head>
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
