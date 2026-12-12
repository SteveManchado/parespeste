'use client';

import { Rich, useT } from '@/lib/i18n';
import { ConsentLink } from '@/components/bits';

export function Privacy() {
  const t = useT();
  return (
    <article className="prose panel">
      <h1>{t('Política de privacidad')}</h1>
      <p className="muted">{t('Última actualización: {y}', { y: new Date().getFullYear() })}</p>
      <h2>{t('Qué datos guardamos')}</h2>
      <ul>
        <li>{t('Si juegas como invitado, tu nombre de jugador, avatar y progreso se guardan solo en tu navegador (almacenamiento local)')}</li>
        <li>
          {t('Si creas una cuenta, guardamos tu correo, tu nombre de jugador y tu progreso (nivel, pelusas, cosméticos) para que puedas usarlos en otros dispositivos. Las cuentas funcionan con Supabase')}
        </li>
        <li>{t('Durante una partida, el servidor guarda temporalmente tu nombre, tus cartas y los mensajes del chat de la sala. Se borran cuando la sala se cierra')}</li>
        <li>{t('Si compras un paquete premium, el proveedor de pagos procesa tus datos de pago; nosotros no vemos ni guardamos tu tarjeta')}</li>
        <li>{t('Puedes pedir que borremos tu cuenta y tus datos escribiéndonos desde la página de contacto')}</li>
      </ul>
      <h2>{t('Publicidad y cookies')}</h2>
      <p>
        {t('Usamos Google AdSense para mostrar anuncios. Google y sus socios pueden usar cookies para mostrar anuncios basados en tus visitas a este y otros sitios')}{' '}
        <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">
          {t('Configuración de anuncios de Google')}
        </a>{' '}
        ·{' '}
        <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer">
          policies.google.com/technologies/ads
        </a>
      </p>
      <p>
        {t('Si estás en el Espacio Económico Europeo, el Reino Unido o Suiza, te pedimos permiso antes de usar cookies para anuncios personalizados. Si no aceptas, verás anuncios no personalizados. Puedes cambiar tu decisión cuando quieras')}
      </p>
      <p>
        <ConsentLink className="btn ghost small" />
      </p>
      <p>
        {t('Además, el juego guarda en tu navegador tus ajustes (idioma, tema, sonido) y tu progreso de invitado. Eso es necesario para que funcione y no se usa para publicidad')}
      </p>
      <h2>{t('Menores')}</h2>
      <p>{t('El juego es apto para todo público. Para jugar no hace falta dar datos personales')}</p>
      <h2>{t('Contacto')}</h2>
      <p>{t('Para cualquier duda sobre tus datos, escríbenos desde la página de contacto')}</p>
    </article>
  );
}

export function Terms() {
  const t = useT();
  return (
    <article className="prose panel">
      <h1>{t('Términos de uso')}</h1>
      <ul>
        {[
          'ParesPeste es gratuito. Los cosméticos son solo visuales y no dan ventaja en el juego',
          'Las compras premium dan acceso a contenido digital. Por ser contenido digital entregado de inmediato, se rigen por la política de reembolsos del proveedor de pagos',
          'Eres responsable de tu cuenta y de mantener segura tu contraseña',
          'No está permitido usar el chat para insultar, acosar, hacer spam o compartir contenido inapropiado. Podemos sacar a quien no respete esto',
          'No está permitido hacer trampa, automatizar jugadas ni atacar el servicio',
          'El servicio se ofrece «tal cual» y puede cambiar o interrumpirse',
        ].map((k) => (
          <li key={k}>
            <Rich text={t(k)} />
          </li>
        ))}
      </ul>
    </article>
  );
}

export function Contact({ email }: { email?: string }) {
  const t = useT();
  return (
    <article className="prose panel">
      <h1>{t('Contacto')}</h1>
      <p>{t('¿Encontraste un error, tienes una idea para un calcetín nuevo o quieres colaborar? ¡Escríbenos!')}</p>
      {email ? (
        <p>
          <a className="btn" href={`mailto:${email}`}>
            ✉️ {email}
          </a>
        </p>
      ) : (
        <p className="muted">{t('Muy pronto pondremos aquí un correo de contacto. Mientras tanto, ¡nos vemos en las salas! 🧦')}</p>
      )}
    </article>
  );
}
