'use client';

import Link from 'next/link';
import { dealPlan } from '@pp/engine';
import { AdSlot } from '@/components/bits';
import { ArcadeArt, ITEM_NAME, ITEM_TEXT } from '@/components/Arcade';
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
              <th>{t('Arcade')}</th>
            </tr>
          </thead>
          <tbody>
            {[2, 3, 4, 5, 6, 7, 8].map((n) => {
              const d = dealPlan(n);
              const a = dealPlan(n, 0, true);
              return (
                <tr key={n}>
                  <td>{n}</td>
                  <td>{d.hand}</td>
                  <td>{d.pile}</td>
                  <td>
                    {a.hand} · {a.pile}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <h2 id="arcade" className="rules-arcade-title">
          <ArcadeArt name="bottle" />
          {t('Modo arcade')}
        </h2>
        <p>
          <B k="El anfitrión lo elige en los ajustes de la sala. Se juega igual, pero cada uno recibe **2 calcetines menos**, que van a la lavadora, y de ella salen **suavizantes** con poderes" />
        </p>
        <ul>
          {li([
            'Cada vez que sacas un calcetín de la lavadora puede venir con un **suavizante**. Va a tu **ranura**, fuera del cesto: todos ven que lo tienes, pero solo tú sabes cuál es',
            'El anfitrión elige cuántos salen: **Normal** (1 de cada 4 calcetines), **Muchos** (1 de cada 2) o **Siempre** (todos traen uno)',
            'Solo cabe uno: si ya tienes uno, el nuevo se derrama',
            'Llega **recién lavado**: lo puedes usar desde tu próximo turno y, mientras se seca, nadie te lo puede robar',
            '**Usarlo gasta tu turno:** al empezar tu turno lo usas en lugar de robar un calcetín',
            '**Robarlo también:** si tu ranura está vacía, puedes llevarte el suavizante de quien te toca robar en lugar de un calcetín',
            'Si te quedas sin calcetines, sales y tu suavizante se pierde',
            'Por ahora **no cuenta para el ranking ni los retos**: solo ganas pelusas',
          ])}
        </ul>
        <ul className="rules-items">
          {(['gancho', 'duende', 'ciclo', 'centrifugado', 'genio'] as const).map((k) => (
            <li key={k}>
              <ArcadeArt name={k} />
              <span>
                <b>{t(ITEM_NAME[k])}</b>
                {k === 'genio' && <small className="muted"> · {t('muy raro')}</small>}
                <br />
                {t(ITEM_TEXT[k])}
                {k === 'genio' && <small className="muted"> · {t('Necesitas al menos 3 calcetines que no sean La Peste. Puede dejarte sin calcetines')}</small>}
                {k === 'gancho' && (
                  <small className="muted">
                    {' '}
                    · {t('Arma de doble filo: tienes que llevarte uno aunque ninguno te sirva, incluso La Peste. Quien recibe el Gancho solo ve cuál se va; los demás ven los dos cestos boca abajo')}
                  </small>
                )}
                {k === 'duende' && (
                  <small className="muted"> · {t('El duende no mira a quién ayuda: si a quien lo recibe le hace par, se le guarda. Si das tu último calcetín, sales')}</small>
                )}
                {k === 'ciclo' && <small className="muted"> · {t('Solo con 3 jugadores o más. Empieza ya: tu víctima te roba en el turno siguiente')}</small>}
                {k === 'centrifugado' && <small className="muted"> · {t('Es al azar: te puede volver algo que ya tenías, o La Peste')}</small>}
              </span>
            </li>
          ))}
        </ul>

        <p className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <Link href="/" className="btn">
            {ico(t('🎮 ¡A jugar!'))}
          </Link>
          <Link href="/tutorial" className="btn ghost">
            {ico(t('🎓 Tutorial guiado →'))}
          </Link>
          <Link href="/tutorial/arcade" className="btn ghost">
            {ico(t('🎓 Tutorial arcade →'))}
          </Link>
        </p>
      </article>
      <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />
    </>
  );
}
