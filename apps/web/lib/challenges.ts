'use client';

// Retos: metas que se cumplen jugando. Cada uno se reclama una vez y da su premio
// (pelusas, un cosmético que solo se gana así o la versión especial de un calcetín).

import { COLLECTIBLE } from './calcepedia';
import { getItem } from './cosmetics';
import { checkedToday, currentStreak, getProfile, updateProfile, type Profile } from './profile';

export interface Prize {
  pelusas: number;
  /** cosmético (id de la tienda, con precio «reto») */
  item?: string;
  /** versión especial de un calcetín (id del calcetín) */
  special?: string;
  /** media legendaria (id del calcetín): entra a tu Calcepedia y puede salir en tus partidas */
  sock?: string;
  /** más cosméticos además de `item` (los retos más difíciles dan varios) */
  items?: string[];
}

/** Todos los cosméticos de un premio. */
export const prizeItems = (pr: Prize): string[] => [pr.item, ...(pr.items ?? [])].filter((x): x is string => !!x);

export interface Challenge {
  id: string;
  family: string;
  icon: string;
  /** nombre de la familia de retos */
  name: string;
  /** qué hay que hacer: {n} es la meta */
  desc: string;
  /** el mismo texto cuando la meta es 1 */
  one?: string;
  goal: number;
  /** nivel dentro de la familia (I, II, III…) */
  tier: number;
  prize: Prize;
  progress: (p: Profile) => number;
}

interface Family {
  id: string;
  icon: string;
  name: string;
  desc: string;
  one?: string;
  progress: (p: Profile) => number;
  tiers: [number, Prize][];
}

const FAMILIES: Family[] = [
  {
    id: 'primero',
    icon: '🥇',
    name: 'Al podio',
    desc: 'Sal de primero {n} veces',
    one: 'Sal de primero una vez',
    progress: (p) => p.stats.firsts,
    tiers: [
      [1, { pelusas: 100 }],
      [5, { pelusas: 250, special: 'cohete', sock: 'medalla' }],
      [25, { pelusas: 800, item: 'titulo:campeon', sock: 'corona' }],
      [100, { pelusas: 2000, item: 'efecto:dorado', special: 'unicornio', sock: 'trofeo' }],
      [250, { pelusas: 4000, item: 'efecto:rayos', items: ['titulo:rey-podio', 'frame:laurel'] }],
      [500, { pelusas: 8000, item: 'fondo:podio', items: ['back:corona-real'] }],
      [1000, { pelusas: 15000, item: 'frame:corona-real' }],
    ],
  },
  {
    id: 'partidas',
    icon: '🎮',
    name: 'Cliente frecuente',
    desc: 'Juega {n} partidas',
    progress: (p) => p.stats.games,
    tiers: [
      [10, { pelusas: 150 }],
      [50, { pelusas: 400, special: 'gamer', sock: 'fenix' }],
      [100, { pelusas: 600, item: 'titulo:incansable' }],
      [250, { pelusas: 1000, item: 'efecto:confeti', sock: 'lavadora-oro' }],
      [500, { pelusas: 3000, item: 'fondo:tendedero', items: ['titulo:fiel'] }],
      [1000, { pelusas: 8000, item: 'back:leyenda', items: ['frame:leyenda'] }],
    ],
  },
  {
    id: 'pares',
    icon: '🧦',
    name: 'Juntapares',
    desc: 'Guarda {n} pares',
    progress: (p) => p.stats.pairs,
    tiers: [
      [50, { pelusas: 150 }],
      [200, { pelusas: 400, special: 'pulpo' }],
      [500, { pelusas: 800, item: 'titulo:cazador', sock: 'diamante' }],
      [1000, { pelusas: 2500, item: 'efecto:calcetines', items: ['titulo:mil-pares'], sock: 'tesoro' }],
      [2000, { pelusas: 6000, item: 'back:dragon-oro' }],
    ],
  },
  {
    id: 'pestes',
    icon: '🪰',
    name: 'Imán de pestes',
    desc: 'Termina {n} veces con La Peste',
    progress: (p) => p.stats.pestes,
    tiers: [
      [3, { pelusas: 100 }],
      [10, { pelusas: 300, item: 'titulo:iman' }],
      [25, { pelusas: 600, item: 'fondo:peste' }],
      [50, { pelusas: 1000, item: 'peste:mosca-dorada' }],
      [100, { pelusas: 2000, item: 'efecto:peste', sock: 'escarabajo' }],
    ],
  },
  {
    id: 'racha',
    icon: '🔥',
    name: 'Racha',
    desc: 'Juega {n} días seguidos',
    progress: (p) => Math.max(p.streak?.best ?? 0, currentStreak(p)),
    tiers: [
      [3, { pelusas: 200 }],
      [7, { pelusas: 500, item: 'titulo:constante', special: 'arcoiris', sock: 'reloj' }],
      [30, { pelusas: 1500, item: 'fondo:aurora', sock: 'sol-luna' }],
      [60, { pelusas: 4000, item: 'efecto:llama' }],
      [100, { pelusas: 8000, item: 'back:fenix', items: ['frame:fenix'] }],
    ],
  },
  {
    id: 'registro',
    icon: '📅',
    name: 'Registro diario',
    desc: 'Regístrate {n} días',
    progress: (p) => p.checkin?.days ?? 0,
    tiers: [
      [3, { pelusas: 150 }],
      [7, { pelusas: 400, special: 'tortuga' }],
      [15, { pelusas: 700, item: 'titulo:puntual' }],
      [30, { pelusas: 1200, item: 'fondo:amanecer', sock: 'cometa' }],
      [60, { pelusas: 3000, item: 'efecto:hojas', special: 'nube' }],
      [100, { pelusas: 6000, item: 'fondo:eterno', items: ['titulo:centenario', 'back:constelacion'] }],
    ],
  },
  {
    id: 'calce',
    icon: '📖',
    name: 'Coleccionista',
    desc: 'Registra {n} calcetines distintos en la Calcepedia',
    progress: (p) => COLLECTIBLE.filter((k) => (p.socks?.[k] ?? 0) > 0).length,
    tiers: [
      [10, { pelusas: 200 }],
      [20, { pelusas: 400, sock: 'libro' }],
      [60, { pelusas: 1500, sock: 'pegaso' }],
      [COLLECTIBLE.length, { pelusas: 3000, item: 'titulo:enciclopedia', special: 'fantasma', sock: 'perdido' }],
    ],
  },
  {
    id: 'especial',
    icon: '✨',
    name: 'Medias especiales',
    desc: 'Consigue {n} medias especiales',
    one: 'Consigue tu primera media especial',
    progress: (p) => (p.specials ?? []).length,
    tiers: [
      [1, { pelusas: 300 }],
      [5, { pelusas: 800, sock: 'arcoiris-cosmico' }],
      [15, { pelusas: 2000, item: 'frame:vortice', sock: 'grifo' }],
      [30, { pelusas: 4000, item: 'efecto:prisma', items: ['titulo:brillante'] }],
    ],
  },
];

export const CHALLENGES: Challenge[] = FAMILIES.flatMap((f) =>
  f.tiers.map(([goal, prize], i) => ({
    id: `${f.id}-${goal}`,
    family: f.id,
    icon: f.icon,
    name: f.name,
    desc: f.desc,
    one: f.one,
    goal,
    tier: i + 1,
    prize,
    progress: f.progress,
  })),
);

export type ChallengeState = 'claimed' | 'ready' | 'open';

export function challengeState(p: Profile | null, c: Challenge): ChallengeState {
  if (!p) return 'open';
  if (p.claimed?.includes(c.id)) return 'claimed';
  return c.progress(p) >= c.goal ? 'ready' : 'open';
}

/** Retos listos para reclamar (para el aviso en la navegación). */
export const readyCount = (p: Profile | null) => CHALLENGES.filter((c) => challengeState(p, c) === 'ready').length + (p && !checkedToday(p) ? 1 : 0);

/** Cobra el premio de un reto cumplido. */
export function claimChallenge(id: string): boolean {
  const c = CHALLENGES.find((x) => x.id === id);
  if (!c || challengeState(getProfile(), c) !== 'ready') return false;
  updateProfile((p) => ({
    ...p,
    pelusas: p.pelusas + c.prize.pelusas,
    owned: [...new Set([...p.owned, ...prizeItems(c.prize).filter((id) => getItem(id))])],
    specials: c.prize.special && !(p.specials ?? []).includes(c.prize.special) ? [...(p.specials ?? []), c.prize.special] : p.specials,
    legends: c.prize.sock && !(p.legends ?? []).includes(c.prize.sock) ? [...(p.legends ?? []), c.prize.sock] : p.legends,
    claimed: [...(p.claimed ?? []), c.id],
  }));
  return true;
}

/** Cuántos retos se pueden anclar a la vez. */
export const MAX_PINS = 3;

/** Tus retos anclados que aún no cobraste, en el orden en que los anclaste. */
export function pinnedChallenges(p: Profile | null): Challenge[] {
  return (p?.pinned ?? [])
    .map((id) => CHALLENGES.find((c) => c.id === id))
    .filter((c): c is Challenge => !!c && challengeState(p, c) !== 'claimed')
    .slice(0, MAX_PINS);
}

/** Ancla o desancla un reto. Devuelve false si ya hay MAX_PINS anclados. */
export function togglePin(id: string): boolean {
  let ok = true;
  updateProfile((p) => {
    const cur = pinnedChallenges(p).map((c) => c.id);
    if (cur.includes(id)) return { ...p, pinned: cur.filter((x) => x !== id) };
    if (cur.length >= MAX_PINS) {
      ok = false;
      return p;
    }
    return { ...p, pinned: [...cur, id] };
  });
  return ok;
}

/** Un reto por su id (null si no existe). */
export const challengeById = (id: string | null | undefined): Challenge | null => (id ? (CHALLENGES.find((c) => c.id === id) ?? null) : null);

/** Tu logro favorito: solo cuenta si ese reto ya lo cobraste. */
export function favGoalOf(p: Profile | null): Challenge | null {
  const c = challengeById(p?.favGoal);
  return c && p?.claimed?.includes(c.id) ? c : null;
}

/** Marca un logro cobrado como favorito (o lo quita si ya lo era). */
export function toggleFavGoal(id: string) {
  updateProfile((p) => (!p.claimed?.includes(id) ? p : { ...p, favGoal: p.favGoal === id ? undefined : id }));
}

export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
