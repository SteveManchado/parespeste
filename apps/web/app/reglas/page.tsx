import type { Metadata } from 'next';
import Link from 'next/link';
import { AdSlot, Footer, TopNav } from '@/components/bits';

export const metadata: Metadata = {
  title: 'Cómo jugar',
  description: 'Reglas de ParesPeste: junta pares de calcetines, roba a tus vecinos y no te quedes con La Peste.',
};

export default function Reglas() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <article className="prose panel">
          <h1 style={{ fontSize: '2.2rem' }}>📖 Cómo jugar a ParesPeste</h1>
          <p>
            ParesPeste es un juego de cartas para 2 a 8 personas. Cada calcetín tiene un gemelo… excepto que nadie quiere los dos de <b>La Peste</b>{' '}
            🪰. El objetivo es quedarte sin calcetines antes que los demás y, sobre todo, <b>no ser quien termine con La Peste</b>.
          </p>

          <h2>1. El reparto</h2>
          <ul>
            <li>Cada modelo de calcetín sale dos veces. La Peste también sale dos veces, pero <b>nunca se puede guardar</b>.</li>
            <li>Todos reciben el mismo número de calcetines, siempre impar, así que nadie puede salir en el reparto.</li>
            <li>Sobra un calcetín por jugador: van a la <b>lavadora</b> 🫧.</li>
          </ul>
          <table>
            <thead>
              <tr>
                <th>Jugadores</th>
                <th>Calcetines c/u</th>
                <th>En la lavadora</th>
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

          <h2>2. Buscar pares</h2>
          <p>
            Al empezar, todos buscan a la vez sus pares y los guardan en el cajón: toca dos calcetines iguales. ¡Ojo! El juego no los guarda por ti. Si se te
            pasa uno, sigue en tu cesto. Según los ajustes de la sala, tienes uno o más <b>avisos</b> por partida: si intentas pasar teniendo un par, el
            juego te avisa (y gastas el aviso).
          </p>

          <h2>3. ¿Quién empieza y hacia dónde?</h2>
          <ul>
            <li>
              Empieza quien tenga <b>menos</b> calcetines. Si hay empate, se tiran dados 🎲 y gana el número mayor.
            </li>
            <li>
              Le roba al vecino que tenga <b>más</b> calcetines. Si los dos vecinos tienen los mismos, también deciden los dados.
            </li>
          </ul>

          <h2>4. El turno</h2>
          <ol>
            <li>Le robas un calcetín a ciegas a tu vecino. Él puede reordenar sus calcetines para despistarte.</li>
            <li>Si el calcetín robado hace par con uno tuyo, lo guardas.</li>
            <li>Si no, sacas otro calcetín de la lavadora, y si ese hace par, también lo guardas.</li>
            <li>Terminas tu turno. Ahora <b>a ti te roba tu otro vecino</b>: el que roba es robado. El turno avanza en cadena.</li>
          </ol>
          <p>Solo puedes guardar pares durante tu turno, después de robar.</p>

          <h2>5. Salir y perder</h2>
          <ul>
            <li>Cuando te quedas sin calcetines, sales de la ronda y puedes seguir mirando y chateando.</li>
            <li>
              Si sales justo después de robar, quien te iba a robar <b>pierde su turno de robar</b> y pasa a ser robado por el siguiente.
            </li>
            <li>
              El último en quedarse con calcetines, normalmente con los dos de La Peste, <b>pierde</b>.
            </li>
            <li>Si alguien abandona la partida, sus calcetines se reparten entre quienes siguen jugando.</li>
          </ul>

          <h2>Consejos</h2>
          <ul>
            <li>Cuando te toque ser robado y tengas La Peste, ponla en un sitio «tentador».</li>
            <li>Fíjate en el calcetín marcado como «¡Nuevo!»: es el que acabas de recibir.</li>
            <li>No gastes tu aviso al principio: úsalo cuando la partida esté apretada.</li>
          </ul>
          <p>
            <Link href="/" className="btn">
              🎮 ¡A jugar!
            </Link>
          </p>
        </article>
        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />
      </main>
      <Footer />
    </>
  );
}
