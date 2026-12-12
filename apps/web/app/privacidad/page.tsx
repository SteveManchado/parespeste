import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';

export const metadata: Metadata = { title: 'Privacidad' };

export default function Privacidad() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <article className="prose panel">
          <h1>Política de privacidad</h1>
          <p className="muted">Última actualización: {new Date().getFullYear()}. Revisa y adapta este texto antes de publicar.</p>
          <h2>Qué datos guardamos</h2>
          <ul>
            <li>Tu nombre de jugador, avatar y progreso se guardan en tu propio navegador (almacenamiento local).</li>
            <li>Durante una partida, el servidor guarda temporalmente tu nombre, tus cartas y los mensajes del chat de la sala. Se borran cuando la sala se cierra.</li>
            <li>Si compras un paquete premium, el proveedor de pagos procesa tus datos de pago; nosotros no vemos ni guardamos tu tarjeta.</li>
          </ul>
          <h2>Publicidad y cookies</h2>
          <p>
            Usamos Google AdSense para mostrar anuncios. Google y sus socios pueden usar cookies para mostrar anuncios basados en tus visitas a este y otros
            sitios. Puedes desactivar la publicidad personalizada en{' '}
            <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">
              la configuración de anuncios de Google
            </a>
            . Más información en{' '}
            <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer">
              policies.google.com/technologies/ads
            </a>
            .
          </p>
          <h2>Menores</h2>
          <p>El juego es apto para todo público. No pedimos datos personales para jugar.</p>
          <h2>Contacto</h2>
          <p>Para cualquier duda sobre tus datos, escríbenos desde la página de contacto.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
