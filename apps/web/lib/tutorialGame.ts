// Partida del tutorial: el mismo motor que las salas, pero en el navegador y con un reparto fijo,
// para que cada robo del guion salga siempre igual. Sin relojes: nadie juega hasta que toca.

import { Game, PESTE_ID, type Card, type Cosmetics } from '@pp/engine';

export const ME = 'me';
export const LANA = 'bot-lana';
export const HILO = 'bot-hilo';

/** Los calcetines del reparto (siempre los mismos). */
const K = {
  a: 'fresita',
  b: 'dino',
  c: 'gatito',
  d: 'pizza',
  e: 'rana',
  f: 'abeja',
  g: 'panda',
  h: 'aguacate',
  i: 'donut',
  j: 'nube',
  m: 'pinguino',
  n: 'tortuga',
  x: 'cohete',
} as const;
type Key = keyof typeof K | 'P';

/** El calcetín que Hilo le roba a Lana en el primer turno (hace par con el suyo). */
export const FIRST_STEAL = K.x;

/**
 * Reparto pensado para el guion:
 * - tú guardas 2 pares, te quedas con La Peste y 3 sueltos;
 * - Hilo empieza (le quedan menos) y le roba a Lana justo su pareja;
 * - nada de lo que le robes a Hilo te hace par, así que vas a la lavadora… y sale tu pareja;
 * - Lana te roba La Peste que le ofreces, saca de la lavadora y le sale su pareja.
 * Desde ahí la partida sigue libre (la otra Peste espera en la lavadora).
 */
const DEAL: Record<string, Key[]> = {
  [ME]: ['a', 'c', 'b', 'P', 'd', 'a', 'e', 'b'],
  [LANA]: ['h', 'x', 'd', 'h', 'm', 'f', 'g'],
  [HILO]: ['i', 'x', 'j', 'm', 'i', 'n', 'j'],
};
const PILE: Key[] = ['c', 'f', 'n', 'P', 'e', 'g'];

export function createTutorialGame(me: { name: string; avatar: string; cosmetics: Cosmetics }): Game {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const g = new Game('TUTO', rand);
  g.join({ id: ME, name: me.name, avatar: me.avatar, cosmetics: me.cosmetics });
  g.join({ id: LANA, name: 'Bot Lana', avatar: '@sheep', bot: true, layout: 'abanico', cosmetics: { back: 'cesto', frame: 'none', peste: 'clasica' } });
  g.join({ id: HILO, name: 'Bot Hilo', avatar: '🦔', bot: true, layout: 'fila', cosmetics: { back: 'cesto', frame: 'none', peste: 'clasica' } });
  g.s.settings.randomSeats = false;
  g.start(ME);

  let n = 0;
  const card = (k: Key): Card => ({ id: `t${++n}`, kind: k === 'P' ? PESTE_ID : K[k] });
  for (const p of g.s.players) {
    p.hand = DEAL[p.id].map(card);
    for (const c of p.hand) if (c.kind === PESTE_ID) c.skin = p.cosmetics.peste || 'clasica';
  }
  g.s.pile = PILE.map(card);
  calm(g);
  return g;
}

/** Sin prisas: el tutorial no tiene tiempo de turno ni cuenta atrás para robar. */
export function calm(g: Game) {
  g.s.deadline = null;
  g.s.stealAt = null;
  g.s.holdUntil = null;
}
