'use client';

import { Rich, useLang, useT } from '@/lib/i18n';
import Link from 'next/link';
import { ConsentLink } from '@/components/bits';
import { ADS_ON, LEGAL_COUNTRY, LEGAL_OWNER, STUDIO } from '@/lib/config';

import { Icon, ico } from '@/lib/icons';

/** Fecha de la última revisión de los textos legales: cámbiala al editarlos. */
const LEGAL_UPDATED = '2026-12-16';

/** «Última actualización: 15 de diciembre de 2026», con el formato de fecha de cada idioma. */
function Updated() {
  const t = useT();
  const lang = useLang();
  const y = new Date(`${LEGAL_UPDATED}T12:00:00Z`).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return <p className="muted">{t('Última actualización: {y}', { y })}</p>;
}
export function Privacy() {
  const t = useT();
  return (
    <article className="prose panel">
      <h1>{t('Política de privacidad')}</h1>
      <Updated />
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
      {!ADS_ON && <p>{t('Por ahora el juego no muestra anuncios ni usa cookies de publicidad')}</p>}
      {ADS_ON && (
      <>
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
      </>
      )}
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
      <p>
        <Rich text={t('ParesPeste es un juego de **{studio}**, operado por **{owner}** ({country})', { studio: STUDIO, owner: LEGAL_OWNER, country: t(LEGAL_COUNTRY) })} />
      </p>
      <h2>{t('Compras')}</h2>
      <p>
        {t(
          'Nuestro proceso de pedidos lo gestiona nuestro revendedor en línea Paddle.com. Paddle.com es el comerciante registrado (Merchant of Record) de todos nuestros pedidos. Paddle atiende las consultas de atención al cliente sobre pagos y gestiona las devoluciones',
        )}
      </p>
      <p>
        {t('Al comprar aceptas también los términos de Paddle para compradores:')}{' '}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms" target="_blank" rel="noreferrer">
          paddle.com/legal/checkout-buyer-terms
        </a>
        . {t('Consulta nuestra')} <Link href="/reembolsos">{t('política de reembolsos')}</Link>.
      </p>
      <h2>{t('Uso del juego')}</h2>
      <ul>
        {[
          'ParesPeste es gratuito. Los cosméticos son solo visuales y no dan ventaja en el juego',
          'Las compras premium son pagos únicos (sin suscripción) que dan acceso a contenido digital dentro del juego, ligado a tu cuenta',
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
      <h2>{t('Contacto')}</h2>
      <p>
        {t('Para cualquier duda sobre estos términos, escríbenos desde la')} <Link href="/contacto">{t('página de contacto')}</Link>.
      </p>
    </article>
  );
}

export function Refunds() {
  const t = useT();
  return (
    <article className="prose panel">
      <h1>{t('Política de reembolsos')}</h1>
      <p>
        {t(
          'Los pagos de ParesPeste los procesa Paddle.com, nuestro revendedor y comerciante registrado (Merchant of Record). Todas las compras son pagos únicos de contenido digital; no hay suscripciones',
        )}
      </p>
      <h2>{t('Plazo')}</h2>
      <ul>
        {[
          'Puedes pedir el reembolso completo de cualquier compra dentro de los **14 días** siguientes a la fecha de compra, sin tener que dar explicaciones',
          'Si te cobraron dos veces o el paquete no llegó a tu cuenta, te devolvemos el dinero aunque hayan pasado los 14 días',
        ].map((k) => (
          <li key={k}>
            <Rich text={t(k)} />
          </li>
        ))}
      </ul>
      <h2>{t('Cómo pedirlo')}</h2>
      <ul>
        <li>
          {t('Responde al correo de recibo que te envió Paddle, o entra en')}{' '}
          <a href="https://paddle.net" target="_blank" rel="noreferrer">
            paddle.net
          </a>{' '}
          {t('con el correo que usaste al pagar')}
        </li>
        <li>
          {t('O escríbenos desde la')} <Link href="/contacto">{t('página de contacto')}</Link> {t('indicando el correo de la compra y el paquete')}
        </li>
      </ul>
      <h2>{t('Qué pasa después')}</h2>
      <ul>
        {[
          'El dinero vuelve al mismo medio de pago. Según tu banco, puede tardar de 5 a 10 días hábiles en verse',
          'Al reembolsarse, el paquete y sus cosméticos se retiran de tu cuenta',
        ].map((k) => (
          <li key={k}>
            <Rich text={t(k)} />
          </li>
        ))}
      </ul>
      <p className="muted">{t('Esta política no limita los derechos que te dé la ley de tu país como consumidor')}</p>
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
            <Icon name="invite" /> {email}
          </a>
        </p>
      ) : (
        <p className="muted">{ico(t('Muy pronto pondremos aquí un correo de contacto. Mientras tanto, ¡nos vemos en las salas! 🧦'))}</p>
      )}
    </article>
  );
}
