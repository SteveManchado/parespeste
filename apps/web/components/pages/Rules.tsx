'use client';

import Link from 'next/link';
import { AdSlot } from '@/components/bits';
import { Rich, useT } from '@/lib/i18n';

const B = ({ k }: { k: string }) => {
  const t = useT();
  return <Rich text={t(k)} />;
};

export function Rules() {
  const t = useT();
  const li = (keys: string[]) => keys.map((k) => <li key={k}><B k={k} /></li>);
  return (
    <>
      <article className="prose panel">
        <h1 className="page-title">{t('📖 Cómo jugar a ParesPeste')}</h1>
        <p>
          <B k="ParesPeste es un juego de cartas para 2 a 8 personas. Cada calcetín tiene un gemelo… excepto que nadie quiere los dos de **La Peste** 🪰. El objetivo es quedarte sin calcetines antes que los demás y, sobre todo, **no ser quien termine con La Peste**" />
        </p>
        <h2>{t('1. El reparto')}</h2>
        <ul>
          {li([
            'Cada modelo de calcetín sale dos veces. La Peste también sale dos veces, pero **nunca se puede guardar**',
            'Todos reciben el mismo número de calcetines, siempre impar, así que nadie puede salir en el reparto',
            'Sobra un calcetín por jugador: van a la **lavadora** 🫧',
          ])}
        </ul>
        <table>
          <thead>
            <tr>
              <th>{t('Jugadores')}</th>
              <th>{t('Calcetines c/u')}</th>
              <th>{t('En la lavadora')}</th>
            </tr>
          </thead>
          <tbody>
            {[
              [2, 13, 2],
              [3, 13, 3],
              [4, 11, 4],
              [5, 11, 5],
              [6, 9, 6],
              [7, 7, 7],
              [8, 7, 8],
            ].map(([a, b, c]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>{b}</td>
                <td>{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>{t('2. Buscar pares')}</h2>
        <p>
          <B k="Al empezar, todos buscan a la vez sus pares y los guardan en el cajón: toca dos calcetines iguales. ¡Ojo! El juego no los guarda por ti. Si se te pasa uno, sigue en tu cesto. Según los ajustes de la sala, tienes uno o más **avisos** por partida: si intentas pasar teniendo un par, el juego te avisa (y gastas el aviso)" />
        </p>
        <h2>{t('3. ¿Quién empieza y hacia dónde?')}</h2>
        <ul>
          {li([
            'Empieza quien tenga **menos** calcetines. Si hay empate, se tiran dados 🎲 y gana el número mayor',
            'Le roba al vecino que tenga **más** calcetines. Si los dos vecinos tienen los mismos, también deciden los dados',
          ])}
        </ul>
        <h2>{t('4. El turno')}</h2>
        <ol>
          {li([
            'Le robas un calcetín a ciegas a tu vecino. Él puede reordenar sus calcetines, cambiar la forma de mostrarlos o colocarlos a mano para despistarte',
            'Si el calcetín robado hace par con uno tuyo, lo guardas',
            'Si no, sacas otro calcetín de la lavadora, y si ese hace par, también lo guardas',
            'Terminas tu turno. Ahora **a ti te roba tu otro vecino**: el que roba es robado. El turno avanza en cadena',
          ])}
        </ol>
        <p>{t('Solo puedes guardar pares durante tu turno, después de robar')}</p>
        <h2>{t('5. Salir y perder')}</h2>
        <ul>
          {li([
            'Cuando te quedas sin calcetines, sales de la ronda y puedes seguir mirando y chateando',
            'Si sales justo después de robar, quien te iba a robar **pierde su turno de robar** y pasa a ser robado por el siguiente',
            'El último en quedarse con calcetines, normalmente con los dos de La Peste, **pierde**',
            'Si alguien abandona la partida, sus calcetines se reparten entre quienes siguen jugando',
          ])}
        </ul>
        <h2>{t('Consejos')}</h2>
        <ul>
          {li([
            'Cuando te toque ser robado y tengas La Peste, ponla en un sitio «tentador»',
            'Fíjate en el calcetín marcado como «¡Nuevo!»: es el que acabas de recibir',
            'No gastes tu aviso al principio: úsalo cuando la partida esté apretada',
            'Con la forma **Libre** ✋ colocas tus calcetines donde quieras, y el ladrón los ve igual',
            '¿Alguien mira tu pantalla? Pulsa **🙈 Tapar** y tus calcetines solo se ven al mantenerlos pulsados',
          ])}
        </ul>
        <p>
          <Link href="/" className="btn">
            {t('🎮 ¡A jugar!')}
          </Link>
        </p>
      </article>
      <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />
    </>
  );
}
