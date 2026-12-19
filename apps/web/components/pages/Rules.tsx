'use client';

import Link from 'next/link';
import { dealPlan } from '@pp/engine';
import { AdSlot } from '@/components/bits';
import { Rich, useT } from '@/lib/i18n';

import { ico } from '@/lib/icons';
const B = ({ k }: { k: string }) => {
  const t = useT();
  return <Rich text={t(k)} />;
};

export function Rules() {
  const t = useT();
  const li = (keys: string[]) =>
    keys.map((k) => (
      <li key={k}>
        <B k={k} />
      </li>
    ));
  return (
    <>
      <article className="prose panel">
        <h1 className="page-title">{ico(t('📖 Cómo jugar a ParesPeste'))}</h1>
        <p>
          <B k="Un juego de cartas para 2 a 8 personas. Todos los calcetines vienen en pares, menos **La Peste** 🪰: en cada ronda hay **2 Pestes** y ninguna se puede guardar, ni siquiera juntas" />
        </p>
        <p className="rules-goal">
          <B k="🎯 **Objetivo:** quedarte sin calcetines. El último que tenga calcetines, normalmente con La Peste, **pierde**" />
        </p>

        <h2>{t('1. Guarda tus pares')}</h2>
        <ul>
          {li([
            'Todos reciben los mismos calcetines. Los que sobran van a la **lavadora** 🫧',
            'Todos buscan a la vez: toca **dos calcetines iguales** para colgarlos en el tendedero',
            'Cuando no te queden pares, pulsa **¡Listo!**',
          ])}
        </ul>

        <h2>{t('2. ¿Quién empieza?')}</h2>
        <ul>
          {li([
            'Empieza quien tenga **menos** calcetines',
            'Y le roba al vecino que tenga **más** calcetines',
            'Si hay empate, deciden los dados 🎲',
          ])}
        </ul>

        <h2>{t('3. Tu turno')}</h2>
        <ol>
          {li([
            '**Roba** un calcetín a tu vecino. No ves cuál es',
            '¿Hace par con uno tuyo? **Guárdalo**',
            '¿No hace par? **Saca uno de la lavadora.** Si ese hace par, también lo guardas',
            'Cuando ya no te queda nada por hacer, pulsa **¡Listo!**. Ahora tu otro vecino te roba a ti',
          ])}
        </ol>
        <p className="muted">{t('Solo puedes guardar pares en tu turno, después de robar')}</p>
        <p className="muted">
          <B k="Con un par en tu cesto no puedes seguir: ni **¡Listo!**, ni la lavadora, ni pasar el turno. Si se acaba el tiempo, se guardan solos" />
        </p>
        <p className="muted">
          <B k="Antes de cada robo, a quien van a robar le dan unos segundos (**15** si la sala no dice otra cosa) para acomodar su **mano**. Sus calcetines salen a la mesa cuando pulsa **Poner en la mesa** (o se acaba el tiempo) y solo entonces se puede robar. En los últimos **5 segundos** de tu turno el celular pita y vibra para que te apures" />
        </p>

        <h2>{t('4. Fin de la ronda')}</h2>
        <ul>
          {li([
            'Si te quedas sin calcetines, **sales** y ya estás a salvo',
            'El último con calcetines **pierde**',
            'Si sales justo después de robar, quien te iba a robar se salta su turno',
            'Si alguien abandona, sus calcetines se reparten entre los demás',
          ])}
        </ul>

        <h2>{t('Ayudas en la partida')}</h2>
        <ul>
          {li([
            '**👁️ Mi mano:** tus calcetines tal como los ve quien te roba. Elige una forma y arrastra un calcetín para cambiarlo de lugar, o pasa a **Libre** para moverlos y girarlos a gusto (sin amontonarlos: todos tienen que verse). También puedes **🔀 barajarlos** (cambian los calcetines, no los lugares) u **🎣 ofrecer** uno para despistar',
            '**🧺 Auto:** guarda tus pares en cuanto puedes juntar',
            '**🙈 Esconder:** tus calcetines solo se ven al mantenerlos pulsados',
          ])}
        </ul>

        <h2>{t('Consejos')}</h2>
        <ul>
          {li([
            'Si tienes La Peste, déjala en un sitio tentador para quien te roba',
            'El calcetín marcado **¡Nuevo!** es el que acabas de recibir',
          ])}
        </ul>

        <h2>{t('¿Cuántos calcetines recibe cada uno?')}</h2>
        <p>
          <B k="Depende de los jugadores y del ajuste **Pares en el mazo** de la sala. En automático:" />
        </p>
        <table>
          <thead>
            <tr>
              <th>{t('Jugadores')}</th>
              <th>{t('Calcetines c/u')}</th>
              <th>{t('En la lavadora')}</th>
            </tr>
          </thead>
          <tbody>
            {[2, 3, 4, 5, 6, 7, 8].map((n) => {
              const d = dealPlan(n);
              return (
                <tr key={n}>
                  <td>{n}</td>
                  <td>{d.hand}</td>
                  <td>{d.pile}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <p>
          <Link href="/" className="btn">
            {ico(t('🎮 ¡A jugar!'))}
          </Link>
        </p>
      </article>
      <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />
    </>
  );
}
