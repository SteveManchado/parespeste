import { EPIC_SOCKS, LEGEND_SOCKS, PESTE_ID, SOCKS, getSock } from './socks';

// ---------- Tipos ----------

export type Phase = 'lobby' | 'prep' | 'turn' | 'over';
/** steal: toca robar · act: ya robó (pares, lavadora) · hook: con el Gancho, elige qué calcetín llevarse. */
export type Step = 'steal' | 'act' | 'hook';
export type Dir = 1 | -1;

/** Cómo le muestras tus calcetines (boca abajo) a quien te roba. */
export type Layout = 'fila' | 'abanico' | 'escalera' | 'circulo' | 'monton' | 'desorden' | 'libre';
export const LAYOUTS: Layout[] = ['fila', 'abanico', 'escalera', 'circulo', 'monton', 'desorden', 'libre'];
/** Posición libre de un calcetín: x, y entre 0 y 1 dentro del campo de su dueño (el centro de la carta)
 *  y, si la giró, el ángulo en grados (−180 a 180). */
export type FreePos = [number, number] | [number, number, number];

export interface Card {
  id: string;
  kind: string;
  /** Solo La Peste: estilo que eligió (con su cosmético) la primera persona que la recibió. Se queda toda la partida. */
  skin?: string;
}

export interface Cosmetics {
  back: string;
  frame: string;
  peste: string;
  /** fondo de la tarjeta de perfil (opcional: los clientes viejos no lo mandan) */
  fondo?: string;
  /** efecto de partículas sobre sus dorsos en la mesa (opcional) */
  efecto?: string;
}

export interface Settings {
  maxPlayers: number;
  turnSeconds: number;
  prepSeconds: number;
  isPublic: boolean;
  /** Pares de calcetines en el mazo (sin contar La Peste). 0 = automático según jugadores. */
  pairs: number;
  /** Tiempo de pausa que tiene cada jugador por ronda, en segundos (0 = sin pausas). */
  pauseSeconds: number;
  /** Asientos al azar en cada ronda; si no, el orden que deja el anfitrión en la sala. */
  randomSeats?: boolean;
  /** Cuenta atrás de 3 s antes de poder robar (false = se roba en cuanto empieza el turno).
   *  Lo reemplaza `arrangeSeconds`; se conserva para salas y clientes viejos. */
  stealWait?: boolean;
  /** Segundos que tiene quien va a ser robado para ordenar su mano antes de que le roben (termina antes
   *  si pulsa «Listo»). 0 = sin ventana: se roba en cuanto empieza el turno. */
  arrangeSeconds?: number;
  /** Se puede entrar solo a mirar (y, si la sala es pública, la partida en curso sale en la portada). */
  spectate?: boolean;
  /** Radio (presiona y habla): mensajes de voz cortos entre los jugadores. */
  radio?: boolean;
  /** Fondo de la sala: el mismo para todos (cada uno lo ve en su versión de día o de noche).
   *  «azar» = cada ronda uno distinto, elegido igual en todos los dispositivos. */
  scene?: string;
  /** Pares diferentes: cada diseño sale una sola vez (2 cartas). Si no, cada diseño trae 2 pares (4 cartas)
   *  y se usa la mitad de diseños: la partida es más rápida. */
  distinct?: boolean;
  /** El anfitrión eligió «Pares diferentes» a mano. Si no, se ajusta solo: activado con 4 jugadores o menos
   *  (partida corta igual) y desactivado con más (con tantos jugadores, la partida se haría muy larga). */
  distinctSet?: boolean;
  /** Modo de juego: «clasico» o «arcade» (suavizantes que salen de la lavadora). Sin él, clásico. */
  mode?: Mode;
  /** Arcade: de cada 100 calcetines que se sacan de la lavadora, cuántos traen suavizante (ITEM_RATE_OPTIONS). */
  itemRate?: number;
}

/** Modos de juego. */
export type Mode = 'clasico' | 'arcade';
export const MODES: Mode[] = ['clasico', 'arcade'];
export const isArcade = (st: Pick<Settings, 'mode'>) => st.mode === 'arcade';

// ---------- Suavizantes (modo arcade) ----------

/** Efectos de los suavizantes. */
export type ItemKind = 'genio' | 'centrifugado' | 'gancho' | 'duende' | 'ciclo';
export const ITEM_KINDS: ItemKind[] = ['gancho', 'duende', 'ciclo', 'centrifugado', 'genio'];
/** Peso de cada efecto al salir un suavizante (el Genio es muy raro). */
export const ITEM_WEIGHTS: Record<ItemKind, number> = { gancho: 6, duende: 5, ciclo: 4, centrifugado: 4, genio: 1 };
/** Probabilidad de que la carta que sacas de la lavadora traiga un suavizante (si el anfitrión no la cambia). */
export const ITEM_CHANCE = 0.25;
/** Cuántos suavizantes salen (en %): normal (1 de cada 4), más (1 de cada 2) o siempre (todos traen uno). */
export const ITEM_RATE_OPTIONS = [25, 50, 100];
/** La probabilidad de suavizante que eligió el anfitrión (0–1). */
export const itemChance = (st: Pick<Settings, 'itemRate'>) => (st.itemRate && ITEM_RATE_OPTIONS.includes(st.itemRate) ? st.itemRate / 100 : ITEM_CHANCE);
/** El Genio pide al menos estos calcetines (que no sean La Peste) en tu cesto. */
export const GENIO_MIN = 3;
/** Un suavizante en tu ranura: `fresh` («recién lavado») = aún no se puede usar ni robar. */
export interface HeldItem {
  kind: ItemKind;
  fresh: boolean;
}
/** Adónde manda el Duende el calcetín que eliges: a alguien al azar o a la lavadora. */
export type DuendeTo = 'player' | 'pile';
/** El Cambio de ciclo pide al menos estos jugadores en juego (con dos, el sentido no cambia nada). */
export const CICLO_MIN = 3;
/** ¿Se puede usar este suavizante con este cesto y estos jugadores en juego? (el Genio pide 3 calcetines
 *  que no sean La Peste; el Cambio de ciclo, 3 jugadores o más) */
export function itemUsable(kind: ItemKind, hand: { kind: string }[], playing = CICLO_MIN): boolean {
  if (kind === 'genio') return hand.filter((c) => c.kind !== PESTE_ID).length >= GENIO_MIN;
  if (kind === 'ciclo') return playing >= CICLO_MIN;
  return true;
}

/** Fondo de sala al azar (cambia en cada ronda). */
export const SCENE_RANDOM = 'azar';
/** Hasta cuántos jugadores «Pares diferentes» viene activado (si el anfitrión no lo cambia). */
export const DISTINCT_MAX_PLAYERS = 4;
export const DEFAULT_SETTINGS: Settings = {
  maxPlayers: 6,
  turnSeconds: 30,
  prepSeconds: 60,
  isPublic: true,
  pairs: 0,
  pauseSeconds: 120,
  randomSeats: false,
  stealWait: true,
  arrangeSeconds: 15,
  spectate: true,
  radio: true,
  scene: SCENE_RANDOM,
  distinct: false,
};

export const TURN_OPTIONS = [15, 20, 30, 45, 60];
export const PREP_OPTIONS = [30, 45, 60, 90, 120];
/** Cantidad de pares que puede elegir el anfitrión (0 = automático). */
export const PAIR_OPTIONS = [0, 10, 15, 20, 25, 31];
/** Tiempo de pausa por jugador que puede elegir el anfitrión (0 = sin pausas). */
export const PAUSE_OPTIONS = [0, 60, 120, 180, 300];
/** Tiempo para ordenar la mano antes de cada robo que puede elegir el anfitrión (0 = sin ventana). */
/** Revelación al empezar los turnos: quién tiene menos calcetines y a quién le robará. */
export const REVEAL_MS = 6000;
export const ARRANGE_OPTIONS = [0, 10, 15, 20, 30];
/** Pausas que puede pedir cada jugador por ronda. */
export const MAX_PAUSES = 3;
/** Cuenta regresiva antes de repartir (ms). */
export const START_COUNTDOWN_MS = 3000;
/** Máximo de calcetines por jugador al repartir (para que quepan en pantalla). */
export const MAX_HAND = 17;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
/** Cuánto dura en pantalla cada tirada de dados (ms). */
export const DICE_MS = 4200;
/** Cuenta atrás al empezar cada turno cuando el robado es un bot (o juega en automático):
 *  no ordena nada, pero se deja ver un momento a quién le toca. */
export const STEAL_WAIT_MS = 3000;
/** Tras usar un suavizante todos ven su escena: el turno siguiente no empieza a robar hasta que termina
 *  (si no, con dos jugadores el otro te robaba tapado por la escena y parecía que volvías a robar tú). */
export const ITEM_SCENE_MS = 7000;

/** Cartas por jugador (siempre impar) y cuántos calcetines distintos se usan.
 *  Siempre sobra 1 carta por jugador en la lavadora (mazo de restantes). */
export const DECK_TABLE: Record<number, { hand: number; kinds: number }> = {
  2: { hand: 13, kinds: 13 },
  3: { hand: 13, kinds: 20 },
  4: { hand: 11, kinds: 23 },
  5: { hand: 11, kinds: 29 },
  6: { hand: 9, kinds: 29 },
  7: { hand: 7, kinds: 27 },
  8: { hand: 7, kinds: 31 },
};

/**
 * Cómo se reparte según jugadores y pares elegidos.
 * Cada jugador recibe un número impar de calcetines y lo que sobra va a la lavadora
 * (al menos uno por jugador). Si hay pocos pares para tantos jugadores, se usan los mínimos.
 */
export function dealPlan(players: number, pairs = 0, arcade = false): { hand: number; kinds: number; pile: number } {
  const n = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, players));
  // arcade: 2 calcetines menos por jugador, que van a la lavadora (de ahí salen los suavizantes;
  // con 2 jugadores la lavadora clásica solo tendría 2 cartas)
  if (arcade) {
    const base = dealPlan(n, pairs);
    const hand = Math.max(3, base.hand - 2);
    return { hand, kinds: base.kinds, pile: (base.kinds + 1) * 2 - n * hand };
  }
  if (!pairs) {
    const t = DECK_TABLE[n];
    return { hand: t.hand, kinds: t.kinds, pile: (t.kinds + 1) * 2 - n * t.hand };
  }
  // mínimo: 3 calcetines por jugador + 1 en la lavadora por jugador
  const kinds = Math.max(2 * n - 1, Math.min(31, Math.round(pairs)));
  const total = (kinds + 1) * 2;
  let hand = Math.min(MAX_HAND, Math.floor((total - n) / n));
  if (hand % 2 === 0) hand -= 1;
  return { hand, kinds, pile: total - n * hand };
}

/** Diseño de cada par del mazo (sin La Peste). Con pares dobles, cada diseño se repite en 2 pares
 *  (si el número de pares es impar, uno sale una sola vez).
 *  Favoritos: cada uno tiene la mitad de probabilidad de entrar, y como mucho ocupan la mitad de los
 *  diseños, para que siempre salgan calcetines al azar (y se puedan descubrir nuevos). */
/** Probabilidad de que el favorito de un jugador entre en el mazo. */
export const FAV_CHANCE = 0.5;
/** Peso de las épicas al sortear el mazo (las demás pesan 1): salen bastante menos. */
export const EPIC_WEIGHT = 0.3;
/** Peso de una legendaria que alguien de la mesa ya ganó. */
export const LEGEND_WEIGHT = 0.4;

/** Diseño de cada par del mazo (sin La Peste). Con pares dobles, cada diseño se repite en 2 pares
 *  (si el número de pares es impar, uno sale una sola vez).
 *  Favoritos: cada uno tiene la mitad de probabilidad de entrar, y como mucho ocupan la mitad de los
 *  diseños, para que siempre salgan calcetines al azar (y se puedan descubrir nuevos).
 *  El resto se sortea con peso: las épicas salen menos y las legendarias solo si alguien de la mesa
 *  ya la ganó (`legends`). */
export function deckKinds(
  pairs: number,
  distinct: boolean,
  rand: () => number = Math.random,
  favs: string[] = [],
  legends: string[] = [],
): string[] {
  const owned = new Set(legends);
  const pool: [string, number][] = [
    ...SOCKS.map((s) => [s.id, 1] as [string, number]),
    ...EPIC_SOCKS.map((s) => [s.id, EPIC_WEIGHT] as [string, number]),
    ...LEGEND_SOCKS.filter((s) => owned.has(s.id)).map((s) => [s.id, LEGEND_WEIGHT] as [string, number]),
  ];
  const valid = new Set(pool.map(([id]) => id));
  const slots = distinct ? pairs : Math.ceil(pairs / 2);
  const chosen = shuffle([...new Set(favs.filter((f) => valid.has(f)))], rand)
    .filter(() => rand() < FAV_CHANCE)
    .slice(0, Math.floor(slots / 2));
  // sorteo con peso (cada uno saca una «llave» y se ordena: los de más peso tienden a quedar antes)
  const rest = pool
    .filter(([id]) => !chosen.includes(id))
    .map(([id, w]) => [id, -Math.log(1 - rand()) / w] as const)
    .sort((x, y) => x[1] - y[1])
    .map(([id]) => id);
  const ids = [...chosen, ...rest];
  if (distinct) return ids.slice(0, pairs);
  const designs = ids.slice(0, Math.ceil(pairs / 2));
  const out: string[] = [];
  for (let i = 0; i < pairs; i++) out.push(designs[Math.floor(i / 2)]);
  return out;
}

export interface PlayerInfo {
  id: string;
  name: string;
  avatar: string;
  cosmetics: Cosmetics;
  bot?: boolean;
  layout?: Layout;
  /** Cuenta del jugador (id de Supabase), solo si el servidor comprobó su sesión. */
  account?: string | null;
  /** Entra solo a mirar: queda como espectador y no se sienta en la siguiente ronda. */
  watch?: boolean;
  /** Su calcetín favorito: tiene más probabilidad de entrar al mazo. */
  fav?: string;
  /** Medias legendarias que ganó: pueden salir en el mazo de su mesa. */
  legends?: string[];
}

export interface PlayerState extends PlayerInfo {
  bot: boolean;
  /** Solo mira (no se sienta en la siguiente ronda hasta que pida jugar). */
  watching?: boolean;
  connected: boolean;
  hand: Card[];
  out: boolean;
  left: boolean;
  place: number | null;
  ready: boolean;
  pairs: number;
  timeouts: number;
  auto: boolean;
  disconnectedAt: number | null;
  layout: Layout;
  layoutSeed: number;
  /** Calcetín ofrecido («tentar»), por id: sigue a la carta aunque reordenes, guardes pares o te roben otra. */
  offer: string | null;
  /** Posiciones elegidas a mano (forma «libre»), por id de carta. */
  free: Record<string, FreePos>;
  /** Marcó «Listo» en la sala de espera. */
  lobbyReady: boolean;
  /** Pausa que le queda esta ronda (ms) y cuántas veces más puede pausar. */
  pauseMsLeft: number;
  pausesLeft: number;
  /** En esta sala: rondas jugadas y veces que se quedó con La Peste. */
  games: number;
  losses: number;
  /** Modo arcade: su suavizante (uno como mucho), fuera del cesto. */
  item?: HeldItem | null;
}

export interface Pause {
  by: string;
  since: number;
  until: number;
}

export type GameEvent =
  | { seq: number; type: 'start'; hand: number; pile: number }
  | { seq: number; type: 'dice'; purpose: 'start' | 'dir'; rolls: { id: string; value: number }[]; winner: string | null }
  | { seq: number; type: 'turn'; robber: string; victim: string }
  /** Quien va a ser robado pulsó «Listo»: ya terminó de ordenar su mano. */
  | { seq: number; type: 'arranged'; id: string }
  | { seq: number; type: 'steal'; robber: string; victim: string; cardId: string; kind?: string; index: number }
  | { seq: number; type: 'pair'; by: string; kind: string; auto?: boolean }
  | { seq: number; type: 'draw'; by: string; cardId: string; kind?: string }
  | { seq: number; type: 'out'; id: string; place: number }
  | { seq: number; type: 'skip'; id: string }
  | { seq: number; type: 'timeout'; id: string }
  | { seq: number; type: 'leave'; id: string; name: string; given: number }
  | { seq: number; type: 'over'; loser: string | null }
  | { seq: number; type: 'abort'; by: string }
  | { seq: number; type: 'pause'; by: string }
  | { seq: number; type: 'resume'; by: string; auto?: boolean }
  /** La carta que sacó de la lavadora traía un suavizante (`kind` solo lo ve quien lo saca);
   *  `lost`: ya tenía uno, así que este se derramó. */
  | { seq: number; type: 'item'; by: string; kind?: ItemKind; lost?: boolean }
  /** Le robó el suavizante a quien iba a robar (gasta su turno). */
  | { seq: number; type: 'grab'; robber: string; victim: string }
  /** Usó un suavizante (gasta su turno). took: calcetines que se llevó para hacer pares (de quién y cuál);
   *  card: el calcetín que se llevó con el Gancho (solo lo ven quien lo lanzó y a quien se lo quitó; si hizo
   *  par, el par sí lo ven todos); seen: el cesto que miró con el Gancho (solo lo ve quien lo usó).
   *  Duende: card = el calcetín que escondió (solo lo ven él y quien lo recibe), target = quién lo recibió o
   *  'pile' (la lavadora); took = el par que le hizo a quien lo recibió (eso sí lo ven todos).
   *  ring: con el Cambio de ciclo, el nuevo orden de turnos desde quien lo usó (cada uno le roba al anterior).
   *  Nadie ve los calcetines de otros: a quien no participa le llegan sin nombre ('').
   *  spin: el Centrifugado de cada uno: lo que metió y lo que le salió (eso solo lo ve cada uno) y los pares que juntó. */
  | {
      seq: number;
      type: 'use';
      by: string;
      item: ItemKind;
      target?: string;
      took?: { from: string; kind: string }[];
      card?: string;
      seen?: string[];
      spin?: SpinEntry[];
      ring?: string[];
      /** El estilo de cada Peste que sale boca arriba (hay dos y cada una lleva el de quien la recibió primero):
       *  cardSkin va con card y seenSkins con seen, posición por posición ('' = no es La Peste). */
      cardSkin?: string;
      seenSkins?: string[];
    }
  /** Lanzó el Gancho: ahora elige qué calcetín llevarse del cesto de `target`. */
  | { seq: number; type: 'hook'; by: string; target: string };

type NoSeq<T> = T extends unknown ? Omit<T, 'seq'> : never;
export type NewEvent = NoSeq<GameEvent>;

export interface GameState {
  code: string;
  phase: Phase;
  settings: Settings;
  hostId: string | null;
  players: PlayerState[];
  spectators: PlayerState[];
  pile: Card[];
  dir: Dir;
  robberId: string | null;
  victimId: string | null;
  step: Step;
  stolen: { cardId: string; matched: boolean } | null;
  drew: boolean;
  drawnId: string | null;
  aim: number | null;
  /** El bot que roba duda: los calcetines a los que apuntará antes de robar (el último es el que se lleva). */
  botPlan?: number[] | null;
  /** Gancho lanzado: `by` elige un calcetín del cesto de `target` (paso 'hook'). */
  hook?: { by: string; target: string } | null;
  deadline: number | null;
  /** Desde cuándo se puede robar en este turno (antes hay una cuenta atrás). */
  stealAt: number | null;
  /** Pausa mientras todos ven la tirada de dados: nadie juega hasta entonces. */
  holdUntil: number | null;
  events: GameEvent[];
  seq: number;
  loserId: string | null;
  nextPlace: number;
  round: number;
  lastPairs: string[];
  /** Juego detenido por un jugador. */
  pause: Pause | null;
  /** Cuenta regresiva para repartir (hora en que empieza la ronda). */
  startAt: number | null;
  /** Reloj de la ronda: cuándo se repartió, cuánto estuvo en pausa y cuándo terminó. */
  clock: Clock | null;
}

/** Reloj de la ronda. Tiempo jugado = (fin, o inicio de la pausa en curso, o ahora) − inicio − pausas. */
export interface Clock {
  start: number;
  paused: number;
  end: number | null;
}

export type Result = { ok: true } | { ok: false; error: string };

const ok: Result = { ok: true };
const fail = (error: string): Result => ({ ok: false, error });

// ---------- Vista pública (lo que ve cada jugador) ----------

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  cosmetics: Cosmetics;
  bot: boolean;
  connected: boolean;
  count: number;
  out: boolean;
  left: boolean;
  place: number | null;
  ready: boolean;
  pairs: number;
  auto: boolean;
  layout: Layout;
  layoutSeed: number;
  offer: number | null;
  /** Solo con forma «libre»: posición de cada calcetín, en el orden del cesto (null = sin colocar). */
  free: (FreePos | null)[] | null;
  lobbyReady: boolean;
  pauseMsLeft: number;
  pausesLeft: number;
  games: number;
  losses: number;
  /** Cuenta verificada del jugador (para ver su perfil y agregarlo); null = invitado o bot. */
  account: string | null;
  /** Modo arcade: tiene un suavizante. `kind` solo viene en tu propia ficha. */
  item: { fresh: boolean; kind?: ItemKind } | null;
}

export interface PublicView {
  code: string;
  phase: Phase;
  step: Step;
  you: string;
  spectator: boolean;
  hostId: string | null;
  settings: Settings;
  players: PublicPlayer[];
  spectators: { id: string; name: string; avatar: string; watching: boolean; connected: boolean }[];
  hand: Card[];
  pileCount: number;
  dir: Dir;
  robberId: string | null;
  victimId: string | null;
  stolen: { cardId: string; matched: boolean } | null;
  drew: boolean;
  drawnId: string | null;
  aim: number | null;
  /** Gancho en curso: quién lo lanzó y a quién. `cards` (el cesto de `target`, boca arriba) solo lo
   *  recibe quien lo lanzó. */
  hook: { by: string; target: string; cards?: Card[] } | null;
  deadline: number | null;
  /** Desde cuándo se puede robar (hora del servidor); null fuera del paso de robar. */
  stealAt: number | null;
  /** Al empezar los turnos nadie juega hasta esta hora (dados y revelación); null si no. */
  holdUntil: number | null;
  events: GameEvent[];
  loserId: string | null;
  round: number;
  lastPairs: string[];
  deckSize: number;
  pause: Pause | null;
  startAt: number | null;
  clock: Clock | null;
}

// ---------- Utilidades ----------

/** Posición en el cesto del calcetín ofrecido (null si ya no lo tiene). */
function offerIndex(p: { offer: string | null; hand: { id: string }[] }): number | null {
  if (p.offer === null) return null;
  const i = p.hand.findIndex((c) => c.id === p.offer);
  return i < 0 ? null : i;
}

export function shuffle<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** El Centrifugado de cada uno: lo que metió y lo que le salió (con el estilo de cada Peste, '' = no lo es) y sus pares. */
export type SpinEntry = { id: string; gave?: string[]; got?: string[]; gaveSkins?: string[]; gotSkins?: string[]; pairs: string[] };

/** El estilo de cada Peste de una lista de calcetines, posición por posición ('' = no es La Peste); nada si no hay ninguna. */
export function pesteSkins(cards: Card[]): string[] | undefined {
  return cards.some((c) => c.kind === PESTE_ID) ? cards.map((c) => (c.kind === PESTE_ID ? c.skin || 'clasica' : '')) : undefined;
}

export function findPair(hand: Card[]): [Card, Card] | null {
  const seen = new Map<string, Card>();
  for (const c of hand) {
    if (c.kind === PESTE_ID) continue;
    const prev = seen.get(c.kind);
    if (prev) return [prev, c];
    seen.set(c.kind, c);
  }
  return null;
}

const BOT_NAMES = ['Pelusa', 'Tufito', 'Don Talón', 'Lavandina', 'Sr. Pelotitas', 'Calcetina', 'Bolita', 'Tío Hilo'];
// Bots: animales con ilustración que no se venden como gratuitos.
const BOT_AVATARS = ['🤖', '🦉', '🦔', '🐳', '🐧', '🐹', '🦥', '🐥', '🐢', '👽'];

// ---------- Juego ----------

export class Game {
  s: GameState;
  private rand: () => number;
  private now: () => number;
  private cardSeq = 0;

  constructor(code: string, rand: () => number = Math.random, now: () => number = () => Date.now()) {
    this.rand = rand;
    this.now = now;
    this.s = {
      code,
      phase: 'lobby',
      settings: { ...DEFAULT_SETTINGS },
      hostId: null,
      players: [],
      spectators: [],
      pile: [],
      dir: 1,
      robberId: null,
      victimId: null,
      step: 'steal',
      stolen: null,
      drew: false,
      drawnId: null,
      aim: null,
      deadline: null,
      holdUntil: null,
      stealAt: null,
      events: [],
      seq: 0,
      loserId: null,
      nextPlace: 1,
      round: 0,
      lastPairs: [],
      pause: null,
      startAt: null,
      clock: null,
    };
  }

  // ----- consultas -----

  player(id: string | null): PlayerState | undefined {
    if (!id) return undefined;
    return this.s.players.find((p) => p.id === id);
  }

  member(id: string): PlayerState | undefined {
    return this.player(id) ?? this.s.spectators.find((p) => p.id === id);
  }

  active(): PlayerState[] {
    return this.s.players.filter((p) => p.hand.length > 0 && !p.left);
  }

  /** Siguiente jugador con cartas desde `fromId` en la dirección `d` (sin contarse a sí mismo). */
  nextActive(fromId: string, d: Dir): PlayerState | null {
    const ps = this.s.players;
    const start = ps.findIndex((p) => p.id === fromId);
    if (start < 0) return null;
    for (let k = 1; k < ps.length; k++) {
      const p = ps[(start + d * k + ps.length * k) % ps.length];
      if (p.hand.length > 0 && !p.left) return p;
    }
    return null;
  }

  /** Guarda todos los pares que haya en su cesto (al acabarse el tiempo). */
  private pairAll(id: string) {
    for (let i = 0; i < 64; i++) {
      const p = this.player(id);
      const pr = p && findPair(p.hand);
      if (!pr || !this.pair(id, pr[0].id, pr[1].id).ok) return;
    }
  }

  mustDraw(): boolean {
    return !!this.s.stolen && !this.s.stolen.matched && !this.s.drew && this.s.pile.length > 0;
  }

  // ----- eventos -----

  private emit(ev: NewEvent) {
    this.s.seq += 1;
    this.s.events.push({ ...ev, seq: this.s.seq } as GameEvent);
    if (this.s.events.length > 60) this.s.events.splice(0, this.s.events.length - 60);
  }

  // ----- sala -----

  join(info: PlayerInfo): PlayerState {
    const existing = this.member(info.id);
    if (existing) {
      existing.connected = true;
      existing.disconnectedAt = null;
      existing.name = info.name || existing.name;
      existing.avatar = info.avatar || existing.avatar;
      existing.cosmetics = info.cosmetics ?? existing.cosmetics;
      if (info.layout && LAYOUTS.includes(info.layout)) existing.layout = info.layout;
      existing.fav = info.fav;
      existing.legends = info.legends;
      if (existing.auto && !existing.bot) existing.auto = false;
      existing.timeouts = 0;
      if (!this.s.hostId) this.s.hostId = existing.id;
      return existing;
    }
    const p: PlayerState = {
      id: info.id,
      name: (info.name || 'Jugador').slice(0, 16),
      avatar: info.avatar || '🧦',
      cosmetics: info.cosmetics,
      fav: info.fav,
      legends: info.legends,
      bot: !!info.bot,
      connected: true,
      hand: [],
      out: false,
      left: false,
      place: null,
      ready: false,
      pairs: 0,
      timeouts: 0,
      auto: !!info.bot,
      disconnectedAt: null,
      layout: info.layout && LAYOUTS.includes(info.layout) ? info.layout : 'fila',
      layoutSeed: 1,
      offer: null,
      free: {},
      lobbyReady: !!info.bot,
      pauseMsLeft: this.s.settings.pauseSeconds * 1000,
      pausesLeft: MAX_PAUSES,
      games: 0,
      losses: 0,
    };
    p.watching = !!info.watch && this.s.settings.spectate !== false;
    if (!p.watching && (this.s.phase === 'lobby' || this.s.phase === 'over') && this.s.players.length < this.s.settings.maxPlayers) {
      this.s.players.push(p);
    } else {
      this.s.spectators.push(p);
    }
    if (!this.s.hostId && !p.bot && !p.watching) this.s.hostId = p.id;
    this.syncDistinct();
    return p;
  }

  /** Quien entró a mirar pide jugar: se sienta ya si hay lugar en la sala, o en la siguiente ronda. */
  sit(id: string): Result {
    const i = this.s.spectators.findIndex((p) => p.id === id);
    if (i < 0) return fail('Ya estás jugando');
    const p = this.s.spectators[i];
    p.watching = false;
    if ((this.s.phase === 'lobby' || this.s.phase === 'over') && this.s.players.length < this.s.settings.maxPlayers) {
      this.s.spectators.splice(i, 1);
      this.s.players.push(p);
      this.syncDistinct();
    }
    if (!this.s.hostId) this.s.hostId = p.id;
    return ok;
  }

  addBot(by: string, cosmetics?: Cosmetics): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede añadir bots');
    if (this.s.phase !== 'lobby' && this.s.phase !== 'over') return fail('Solo se pueden añadir bots entre rondas');
    if (this.s.players.length >= this.s.settings.maxPlayers) return fail('La sala está llena');
    const used = new Set(this.s.players.map((p) => p.name));
    const free = BOT_NAMES.filter((n) => !used.has(`Bot ${n}`));
    const idx = Math.floor(this.rand() * free.length);
    const name = `Bot ${free[idx] ?? 'Pelusa'}`;
    this.join({
      id: `bot-${Math.floor(this.rand() * 1e9).toString(36)}`,
      name,
      avatar: shuffle([...BOT_AVATARS], this.rand).find((a) => !this.avatarTaken(a)) ?? '🤖',
      layout: LAYOUTS[Math.floor(this.rand() * (LAYOUTS.length - 1))],
      cosmetics: cosmetics ?? { back: 'cesto', frame: 'none', peste: 'clasica' },
      bot: true,
    });
    return ok;
  }

  kick(by: string, id: string): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede sacar jugadores');
    if (id === by) return fail('No te puedes sacar a ti mismo');
    if (!this.member(id)) return fail('Ese jugador no está');
    this.leave(id);
    return ok;
  }

  updateSettings(by: string, patch: Partial<Settings>): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede cambiar los ajustes');
    if (this.s.phase !== 'lobby' && this.s.phase !== 'over') return fail('No se pueden cambiar los ajustes en plena partida');
    const st = this.s.settings;
    if (patch.maxPlayers !== undefined) {
      const n = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.round(patch.maxPlayers)));
      st.maxPlayers = Math.max(n, this.s.phase === 'lobby' ? this.s.players.length : MIN_PLAYERS);
    }
    if (patch.turnSeconds !== undefined && TURN_OPTIONS.includes(patch.turnSeconds)) st.turnSeconds = patch.turnSeconds;
    if (patch.prepSeconds !== undefined && PREP_OPTIONS.includes(patch.prepSeconds)) st.prepSeconds = patch.prepSeconds;
    if (patch.isPublic !== undefined) st.isPublic = !!patch.isPublic;
    if (patch.pairs !== undefined && PAIR_OPTIONS.includes(patch.pairs)) st.pairs = patch.pairs;
    if (patch.pauseSeconds !== undefined && PAUSE_OPTIONS.includes(patch.pauseSeconds)) st.pauseSeconds = patch.pauseSeconds;
    if (patch.randomSeats !== undefined) st.randomSeats = !!patch.randomSeats;
    if (patch.stealWait !== undefined) st.stealWait = !!patch.stealWait;
    if (patch.arrangeSeconds !== undefined && ARRANGE_OPTIONS.includes(patch.arrangeSeconds)) {
      st.arrangeSeconds = patch.arrangeSeconds;
      st.stealWait = patch.arrangeSeconds > 0;
    }
    if (patch.distinct !== undefined) {
      st.distinct = !!patch.distinct;
      st.distinctSet = true;
    }
    if (patch.radio !== undefined) st.radio = !!patch.radio;
    if (patch.mode !== undefined && MODES.includes(patch.mode)) st.mode = patch.mode;
    if (patch.itemRate !== undefined && ITEM_RATE_OPTIONS.includes(patch.itemRate)) st.itemRate = patch.itemRate;
    // la lista de fondos vive en la web (depende de qué dibujos hay): aquí solo se valida la forma
    if (typeof patch.scene === 'string' && /^[a-z0-9-]{1,24}$/.test(patch.scene)) st.scene = patch.scene;
    if (patch.spectate !== undefined) {
      st.spectate = !!patch.spectate;
      // sin espectadores, los que solo miraban pasan a esperar su lugar como cualquiera
      if (!st.spectate) for (const p of this.s.spectators) p.watching = false;
    }
    return ok;
  }

  /** El anfitrión cambia de silla a un jugador (quién se sienta al lado de quién). */
  moveSeat(by: string, id: string, dir: number): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede cambiar los asientos');
    if (this.s.phase !== 'lobby' && this.s.phase !== 'over') return fail('Los asientos se cambian entre rondas');
    const ps = this.s.players;
    const i = ps.findIndex((p) => p.id === id);
    const j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= ps.length) return fail('Ese jugador no se puede mover más');
    [ps[i], ps[j]] = [ps[j], ps[i]];
    return ok;
  }

  /** El anfitrión le cede el puesto a otra persona conectada (jugador o espectador, no un bot). */
  giveHost(by: string, id: string): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede ceder el puesto');
    if (id === by) return fail('Ya eres el anfitrión');
    const p = this.member(id);
    if (!p || p.left) return fail('Ese jugador no está');
    if (p.bot) return fail('Un bot no puede ser anfitrión');
    if (!p.connected) return fail('Ese jugador está desconectado');
    this.s.hostId = id;
    return ok;
  }

  setConnected(id: string, connected: boolean) {
    const p = this.member(id);
    if (!p) return;
    p.connected = connected;
    p.disconnectedAt = connected ? null : this.now();
    if (!connected && this.s.hostId === id) this.passHost(id);
  }

  private passHost(fromId: string) {
    const next =
      [...this.s.players, ...this.s.spectators].find((p) => !p.bot && !p.watching && p.connected && !p.left && p.id !== fromId) ??
      this.s.spectators.find((p) => !p.bot && p.connected && p.id !== fromId);
    if (next) this.s.hostId = next.id;
    else if (!this.member(fromId) || this.member(fromId)!.left) this.s.hostId = null;
  }

  /** Un jugador abandona la sala (o se agotó su tiempo de reconexión). */
  leave(id: string) {
    const spec = this.s.spectators.findIndex((p) => p.id === id);
    if (spec >= 0) {
      this.s.spectators.splice(spec, 1);
      if (this.s.hostId === id) this.passHost(id);
      return;
    }
    const p = this.player(id);
    if (!p) return;

    if (this.s.phase === 'lobby' || this.s.phase === 'over') {
      this.s.players = this.s.players.filter((x) => x.id !== id);
      if (this.s.hostId === id) this.passHost(id);
      this.pruneBotsIfAlone();
      this.syncDistinct();
      return;
    }

    // En plena partida: se reparten sus cartas entre los activos.
    if (this.s.pause?.by === id) this.endPause(true);
    const wasRobber = this.s.robberId === id;
    const cards = p.hand.splice(0);
    p.item = null;
    p.left = true;
    p.connected = false;
    p.out = true;
    if (this.s.hostId === id) this.passHost(id);

    const others = this.active();
    if (others.length > 0 && cards.length > 0) {
      const order: PlayerState[] = [];
      let cur: PlayerState | null = this.nextActive(id, (-this.s.dir) as Dir);
      while (cur && !order.includes(cur)) {
        order.push(cur);
        cur = this.nextActive(cur.id, (-this.s.dir) as Dir);
      }
      const received = new Map<string, Card[]>();
      cards.forEach((c, i) => {
        const to = order[i % order.length];
        to.hand.push(c);
        received.set(to.id, [...(received.get(to.id) ?? []), c]);
      });
      for (const [pid, got] of received) {
        const r = this.player(pid)!;
        for (const c of got) {
          if (c.kind === PESTE_ID || !r.hand.includes(c)) continue;
          const mate = r.hand.find((x) => x.id !== c.id && x.kind === c.kind);
          if (mate) {
            r.hand = r.hand.filter((x) => x.id !== c.id && x.id !== mate.id);
            r.pairs += 1;
            this.pushPair(c.kind);
            this.emit({ type: 'pair', by: r.id, kind: c.kind, auto: true });
          }
        }
      }
    }
    this.emit({ type: 'leave', id, name: p.name, given: cards.length });
    for (const x of this.s.players) this.checkOut(x);

    if (this.active().length <= 1) return this.finish();

    if (this.s.phase === 'prep') {
      this.maybeStartTurns();
      return;
    }
    // fase de turnos
    const robber = this.player(this.s.robberId);
    if (wasRobber || !robber || robber.hand.length === 0) {
      const next = this.nextActive(id === this.s.robberId ? id : this.s.robberId!, (-this.s.dir) as Dir);
      if (!next) return this.finish();
      this.beginTurn(next.id);
      return;
    }
    if (this.s.step === 'hook') {
      const t = this.player(this.s.hook?.target ?? null);
      if (!t || t.left || t.hand.length === 0) {
        // se fue a quien le lanzó el Gancho: recupera su suavizante y roba como siempre
        robber.item = { kind: 'gancho', fresh: false };
        this.s.hook = null;
        this.s.step = 'steal';
      }
    }
    if (this.s.step === 'steal') {
      const victim = this.player(this.s.victimId);
      if (!victim || victim.hand.length === 0 || victim.left) {
        const nv = this.nextActive(robber.id, this.s.dir);
        if (!nv) return this.finish();
        this.s.victimId = nv.id;
        this.s.aim = null;
        // el nuevo robado también tiene su momento para ordenar la mano
        const wait = this.stealWaitMs(nv);
        this.s.stealAt = wait ? this.now() + wait : null;
        this.s.deadline = this.now() + wait + this.s.settings.turnSeconds * 1000;
        this.emit({ type: 'turn', robber: robber.id, victim: nv.id });
      }
    }
  }

  /** «Pares diferentes» automático según cuántos juegan (hasta que el anfitrión lo cambie a mano). */
  private syncDistinct() {
    if (this.s.settings.distinctSet) return;
    if (this.s.phase !== 'lobby' && this.s.phase !== 'over') return;
    this.s.settings.distinct = Math.max(MIN_PLAYERS, this.s.players.length) <= DISTINCT_MAX_PLAYERS;
  }

  private pruneBotsIfAlone() {
    if (!this.s.players.some((p) => !p.bot) && !this.s.spectators.some((p) => !p.bot)) {
      this.s.players = [];
    }
  }

  // ----- inicio -----

  start(by: string): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede empezar');
    if (this.s.phase !== 'lobby' && this.s.phase !== 'over') return fail('La partida ya está en curso');

    // limpiar jugadores que se fueron y sentar espectadores
    this.s.players = this.s.players.filter((p) => !p.left);
    // (los que solo miran se quedan mirando)
    for (const w of this.s.spectators.filter((x) => !x.watching)) {
      if (this.s.players.length >= this.s.settings.maxPlayers) break;
      this.s.spectators.splice(this.s.spectators.indexOf(w), 1);
      this.s.players.push(w);
    }
    const n = this.s.players.length;
    if (n < MIN_PLAYERS) return fail('Se necesitan al menos 2 jugadores (puedes añadir bots)');
    this.syncDistinct();
    if (this.s.settings.randomSeats) shuffle(this.s.players, this.rand);
    const cfg = dealPlan(n, this.s.settings.pairs, isArcade(this.s.settings));

    const deck: Card[] = [];
    const humans = this.s.players.filter((p) => !p.bot);
    const favs = humans.filter((p) => p.fav).map((p) => p.fav!);
    const legends = humans.flatMap((p) => p.legends ?? []);
    for (const k of [...deckKinds(cfg.kinds, !!this.s.settings.distinct, this.rand, favs, legends), PESTE_ID]) {
      deck.push(this.card(k), this.card(k));
    }
    shuffle(deck, this.rand);

    for (const p of this.s.players) {
      p.hand = deck.splice(0, cfg.hand);
      this.claimPeste(p);
      p.out = false;
      p.left = false;
      p.place = null;
      p.ready = false;
      p.pairs = 0;
      p.timeouts = 0;
      // quien está ausente (desconectado) juega en automático hasta que vuelva
      p.auto = p.bot || !p.connected;
      p.offer = null;
      p.free = {};
      p.item = null;
      p.lobbyReady = p.bot;
      p.pauseMsLeft = this.s.settings.pauseSeconds * 1000;
      p.pausesLeft = MAX_PAUSES;
      // cada ronda empieza igual para todos: en desorden (no se conserva la forma de la ronda anterior)
      if (!p.bot) {
        p.layout = 'desorden';
        p.layoutSeed += 1;
      }
    }
    for (const p of this.s.spectators) p.lobbyReady = false;
    this.s.pile = deck;
    this.s.pause = null;
    this.s.startAt = null;
    this.s.phase = 'prep';
    this.s.round += 1;
    this.s.loserId = null;
    this.s.nextPlace = 1;
    this.s.robberId = null;
    this.s.victimId = null;
    this.s.stolen = null;
    this.s.drew = false;
    this.s.drawnId = null;
    this.s.aim = null;
    this.s.lastPairs = [];
    this.s.events = [];
    this.s.deadline = this.now() + this.s.settings.prepSeconds * 1000;
    this.s.clock = { start: this.now(), paused: 0, end: null };
    this.emit({ type: 'start', hand: cfg.hand, pile: deck.length });
    return ok;
  }

  /** La Peste sale con su estilo básico; quien la recibe primero le pone el suyo para el resto de la partida. */
  private claimPeste(p: PlayerState) {
    for (const c of p.hand) if (c.kind === PESTE_ID && !c.skin) c.skin = p.cosmetics?.peste || 'clasica';
  }

  private card(kind: string): Card {
    this.cardSeq += 1;
    return { id: `c${this.cardSeq.toString(36)}${Math.floor(this.rand() * 1296).toString(36)}`, kind };
  }

  ready(id: string): Result {
    if (this.s.pause) return fail('El juego está en pausa');
    if (this.s.phase !== 'prep') return fail('Ahora no es la preparación');
    const p = this.player(id);
    if (!p || p.left) return fail('No estás en la partida');
    if (p.ready) return ok;
    // nadie pasa con pares en el cesto: primero se guardan
    if (findPair(p.hand)) return fail('Todavía tienes pares en tu cesto: guárdalos antes de seguir');
    p.ready = true;
    this.maybeStartTurns();
    return ok;
  }

  private maybeStartTurns() {
    if (this.s.phase !== 'prep') return;
    const pending = this.s.players.filter((p) => !p.left && !p.ready);
    if (pending.length === 0) this.startTurns();
  }

  private roll(): number {
    return 1 + Math.floor(this.rand() * 6);
  }

  /** Dados entre varios jugadores hasta que quede uno solo con el número mayor. */
  private diceOff(ids: string[], purpose: 'start' | 'dir'): string {
    let tied = ids;
    while (tied.length > 1) {
      this.diceShown += 1;
      const rolls = tied.map((id) => ({ id, value: this.roll() }));
      const max = Math.max(...rolls.map((r) => r.value));
      const top = rolls.filter((r) => r.value === max).map((r) => r.id);
      this.emit({ type: 'dice', purpose, rolls, winner: top.length === 1 ? top[0] : null });
      tied = top;
    }
    return tied[0];
  }

  /** Tiradas de dados emitidas al empezar los turnos (para la pausa). */
  private diceShown = 0;

  /** Turno recién empezado: todavía corre la cuenta atrás para robar. */
  waitingSteal(): boolean {
    return this.s.phase === 'turn' && this.s.step === 'steal' && this.s.stealAt !== null && this.now() < this.s.stealAt;
  }

  /** Está en pausa mostrando los dados. */
  holding(): boolean {
    return this.s.holdUntil !== null && this.now() < this.s.holdUntil;
  }

  private startTurns() {
    this.diceShown = 0;
    for (const p of this.s.players) this.checkOut(p);
    const act = this.active();
    if (act.length <= 1) return this.finish();

    // Empieza quien tiene menos cartas (dados si hay empate).
    const min = Math.min(...act.map((p) => p.hand.length));
    const lowest = act.filter((p) => p.hand.length === min).map((p) => p.id);
    const starter = lowest.length === 1 ? lowest[0] : this.diceOff(lowest, 'start');

    // Se le roba al vecino que tenga más cartas (dados si empatan).
    const left = this.nextActive(starter, -1)!;
    const right = this.nextActive(starter, 1)!;
    let dir: Dir = 1;
    if (left.id !== right.id) {
      if (left.hand.length > right.hand.length) dir = -1;
      else if (right.hand.length > left.hand.length) dir = 1;
      else dir = this.diceOff([left.id, right.id], 'dir') === left.id ? -1 : 1;
    }
    this.s.dir = dir;
    this.s.phase = 'turn';
    // primero los dados (si hubo empate) y luego la revelación: quién empieza y a quién le roba
    const hold = this.diceShown * DICE_MS + REVEAL_MS;
    this.s.holdUntil = this.now() + hold;
    this.beginTurn(starter);
    if (this.s.deadline) this.s.deadline += hold;
    if (this.s.stealAt) this.s.stealAt += hold;
  }

  private beginTurn(robberId: string) {
    const victim = this.nextActive(robberId, this.s.dir);
    if (!victim || victim.id === robberId) return this.finish();
    this.s.robberId = robberId;
    this.s.victimId = victim.id;
    // su suavizante ya se secó: desde este turno lo puede usar (y, si lo guarda, se lo pueden robar)
    const r = this.player(robberId);
    if (r?.item) r.item.fresh = false;
    this.s.step = 'steal';
    this.s.hook = null;
    this.s.stolen = null;
    this.s.drew = false;
    this.s.drawnId = null;
    this.s.aim = null;
    this.s.botPlan = null;
    // primero quien va a ser robado ordena su mano (o, si es un bot, una cuenta atrás corta);
    // el tiempo del turno empieza a correr después
    const wait = this.stealWaitMs(victim);
    this.s.stealAt = wait ? this.now() + wait : null;
    this.s.deadline = this.now() + wait + this.s.settings.turnSeconds * 1000;
    this.emit({ type: 'turn', robber: robberId, victim: victim.id });
    // Quedan dos y el vecino solo tiene La Peste: robarla es obligatorio y quien la roba pierde.
    // No se espera a que lo «acepte»: se roba sola y termina la ronda.
    if (this.active().length === 2 && victim.hand.length === 1 && victim.hand[0].kind === PESTE_ID) {
      this.take(robberId, 0);
    }
  }

  /** Cuánto se espera antes de poder robarle a `victim`: su ventana para ordenar la mano. */
  private stealWaitMs(victim: PlayerState): number {
    const st = this.s.settings;
    const secs = st.arrangeSeconds ?? (st.stealWait === false ? 0 : 15);
    if (!secs || st.stealWait === false) return 0;
    return victim.auto || victim.bot ? STEAL_WAIT_MS : secs * 1000;
  }

  /** Quien va a ser robado terminó de ordenar su mano: ya le pueden robar. */
  arrangeReady(id: string): Result {
    if (this.s.pause) return fail('El juego está en pausa');
    if (this.s.phase !== 'turn' || this.s.step !== 'steal' || this.s.victimId !== id) return fail('');
    if (!this.waitingSteal()) return ok;
    const at = Math.max(this.now(), this.s.holdUntil ?? 0);
    if (at >= this.s.stealAt!) return ok;
    this.s.stealAt = at;
    this.s.deadline = at + this.s.settings.turnSeconds * 1000;
    this.emit({ type: 'arranged', id });
    return ok;
  }

  /** Derrota segura: queda un solo jugador y tiene La Peste (ya no hay a quién pasársela). */
  private settleIfLost(): boolean {
    const act = this.active();
    if (act.length === 1 && act[0].hand.some((c) => c.kind === PESTE_ID)) {
      this.finish();
      return true;
    }
    return false;
  }

  // ----- acciones -----

  aimAt(id: string, index: number | null): Result {
    if (this.s.pause) return fail('');
    if (this.s.phase !== 'turn' || this.s.step !== 'steal' || this.s.robberId !== id) return fail('');
    this.s.aim = index;
    return ok;
  }

  reorder(id: string, order: string[]): Result {
    const p = this.player(id);
    if (!p) return fail('No estás en la partida');
    // con tus calcetines ya en la mesa no se cambian de lugar: podrías poner La Peste donde apunta el ladrón
    // (barajar sí: es al azar)
    if (this.s.phase === 'turn' && this.s.step === 'steal' && this.s.victimId === id && !this.waitingSteal()) {
      return fail('Tus calcetines ya están en la mesa: no puedes cambiarlos de lugar');
    }
    if (order.length !== p.hand.length) return fail('Orden inválido');
    const map = new Map(p.hand.map((c) => [c.id, c]));
    const next: Card[] = [];
    for (const cid of order) {
      const c = map.get(cid);
      if (!c) return fail('Orden inválido');
      map.delete(cid);
      next.push(c);
    }
    p.hand = next;
    return ok;
  }

  /** Barajar: cambia qué calcetín está en cada lugar. Los lugares no se mueven (en forma libre cada
   *  lugar conserva su posición y su giro), así quien te roba no puede seguir con la vista a ninguno. */
  shuffleHand(id: string): Result {
    const p = this.player(id);
    if (!p) return fail('No estás en la partida');
    const spots = p.hand.map((c) => p.free[c.id] ?? null);
    shuffle(p.hand, this.rand);
    if (p.layout === 'libre') {
      const next: Record<string, FreePos> = {};
      p.hand.forEach((c, i) => {
        const at = spots[i];
        if (at) next[c.id] = at;
      });
      p.free = next;
    }
    // en las demás formas el lugar va por la posición en el cesto: al barajar cambian los calcetines,
    // no los lugares (antes también se movía el desorden)
    return ok;
  }

  /** ¿Alguien (distinto de `exceptId`) ya usa este ícono? */
  avatarTaken(avatar: string, exceptId?: string): boolean {
    return [...this.s.players, ...this.s.spectators].some((p) => p.id !== exceptId && !p.left && p.avatar === avatar);
  }

  setLayout(id: string, layout: Layout): Result {
    const p = this.member(id);
    if (!p) return fail('No estás en la sala');
    if (!LAYOUTS.includes(layout)) return fail('Forma desconocida');
    if (p.layout === layout) p.layoutSeed += 1; // repetir «desorden» vuelve a revolver
    p.layout = layout;
    return ok;
  }

  /** Forma «libre»: guarda dónde puso cada calcetín (solo los que tiene en el cesto). */
  arrange(id: string, pos: Record<string, unknown>): Result {
    const p = this.member(id);
    if (!p) return fail('No estás en la sala');
    const ids = new Set(p.hand.map((c) => c.id));
    const next: Record<string, FreePos> = {};
    for (const [cid, v] of Object.entries(pos ?? {}).slice(0, 64)) {
      if (!ids.has(cid) || !Array.isArray(v)) continue;
      const x = Number(v[0]);
      const y = Number(v[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const at: FreePos = [Math.round(Math.min(1, Math.max(0, x)) * 1000) / 1000, Math.round(Math.min(1, Math.max(0, y)) * 1000) / 1000];
      // el giro, si lo hay, entre −180 y 180 grados
      const r = Number(v[2]);
      if (v.length > 2 && Number.isFinite(r)) {
        const deg = Math.round((((r % 360) + 540) % 360) - 180);
        if (deg) at.push(deg);
      }
      next[cid] = at;
    }
    p.free = next;
    return ok;
  }

  /**
   * «Tentar»: levanta uno de tus calcetines para que el ladrón lo vea. Se puede dejar marcado desde antes
   * (en tu turno, mientras esperas…) y queda puesto hasta que te roben, lo guardes en un par o lo quites.
   * `cardId` manda sobre `index` (el índice puede haber cambiado si justo te robaron).
   */
  offerCard(id: string, index: number | null, cardId?: string | null): Result {
    const p = this.player(id);
    if (!p || p.hand.length === 0) return fail('No tienes calcetines');
    if (this.s.phase !== 'turn' && this.s.phase !== 'prep') return fail('');
    const card =
      typeof cardId === 'string' ? p.hand.find((c) => c.id === cardId) : index !== null && index >= 0 && index < p.hand.length ? p.hand[Math.floor(index)] : undefined;
    if (!card) {
      p.offer = null;
      return ok;
    }
    p.offer = p.offer === card.id ? null : card.id;
    return ok;
  }

  steal(id: string, index: number): Result {
    if (this.s.pause) return fail('El juego está en pausa');
    if (this.holding()) return fail('Espera a que terminen los dados');
    if (this.s.phase !== 'turn' || this.s.step !== 'steal') return fail('Ahora no se puede robar');
    if (this.s.robberId !== id) return fail('No es tu turno de robar');
    if (this.waitingSteal()) return fail('Espera a que termine la cuenta para robar');
    const victim = this.player(this.s.victimId)!;
    if (!victim || victim.hand.length === 0) return fail('No hay cartas que robar');
    this.take(id, index);
    return ok;
  }

  /** El robo en sí (ya validado). */
  private take(id: string, index: number) {
    const robber = this.player(id)!;
    const victim = this.player(this.s.victimId)!;
    const i = Math.max(0, Math.min(victim.hand.length - 1, Math.floor(index)));
    const [card] = victim.hand.splice(i, 1);
    robber.hand.push(card);
    victim.offer = null;
    victim.layoutSeed += 1;
    this.s.stolen = { cardId: card.id, matched: false };
    this.s.step = 'act';
    this.s.stealAt = null;
    this.s.aim = null;
    this.s.botPlan = null;
    this.s.deadline = this.now() + this.s.settings.turnSeconds * 1000;
    this.emit({ type: 'steal', robber: id, victim: victim.id, cardId: card.id, kind: card.kind, index: i });
    this.checkOut(victim);
    // si el robado salió y el que queda solo tiene La Peste, la ronda ya está decidida
    this.settleIfLost();
  }

  /** ¿Quien roba ya hizo todo? (robó, no le quedan pares y no tiene que sacar de la lavadora).
   *  Entonces el turno pasa cuando pulsa «¡Listo!» (o, si no lo pulsa, al acabarse su tiempo). */
  turnDone(): boolean {
    if (this.s.phase !== 'turn' || this.s.step !== 'act') return false;
    const r = this.player(this.s.robberId);
    if (!r || r.left || r.hand.length === 0) return false;
    return !this.mustDraw() && !findPair(r.hand);
  }

  pair(id: string, a: string, b: string): Result {
    if (this.s.pause) return fail('El juego está en pausa');
    const p = this.player(id);
    if (!p || p.left) return fail('No estás en la partida');
    if (this.s.phase === 'turn') {
      if (this.s.robberId !== id || this.s.step !== 'act') return fail('Solo puedes guardar pares en tu turno, después de robar');
    } else if (this.s.phase !== 'prep') {
      return fail('Ahora no se pueden guardar pares');
    }
    if (a === b) return fail('Elige dos calcetines distintos');
    const ca = p.hand.find((c) => c.id === a);
    const cb = p.hand.find((c) => c.id === b);
    if (!ca || !cb) return fail('Esos calcetines no están en tu cesto');
    if (ca.kind !== cb.kind) return fail('¡Esos no son pareja!');
    if (ca.kind === PESTE_ID) return fail('¡La Peste no se puede guardar! Pásasela a alguien…');
    p.hand = p.hand.filter((c) => c.id !== a && c.id !== b);
    p.pairs += 1;
    this.pushPair(ca.kind);
    if (this.s.stolen && (this.s.stolen.cardId === a || this.s.stolen.cardId === b)) this.s.stolen.matched = true;
    this.emit({ type: 'pair', by: id, kind: ca.kind });
    this.checkOut(p);
    if (this.s.phase === 'turn' && p.hand.length === 0) this.advance();
    else if (this.s.phase === 'prep' && this.active().length <= 1) this.finish();
    return ok;
  }

  private pushPair(kind: string) {
    this.s.lastPairs.push(kind);
    if (this.s.lastPairs.length > 12) this.s.lastPairs.shift();
  }

  draw(id: string): Result {
    if (this.s.pause) return fail('El juego está en pausa');
    if (this.s.phase !== 'turn' || this.s.step !== 'act' || this.s.robberId !== id) return fail('Ahora no puedes sacar de la lavadora');
    if (this.s.drew) return fail('Ya sacaste un calcetín de la lavadora este turno');
    if (this.s.stolen?.matched) return fail('Ya hiciste par con el calcetín robado: no necesitas la lavadora');
    if (this.s.pile.length === 0) return fail('La lavadora está vacía');
    const p = this.player(id)!;
    if (findPair(p.hand)) return fail('Primero guarda tu par: con pares en el cesto no se saca de la lavadora');
    const card = this.s.pile.shift()!;
    p.hand.push(card);
    this.claimPeste(p);
    this.s.drew = true;
    this.s.drawnId = card.id;
    this.emit({ type: 'draw', by: id, cardId: card.id, kind: card.kind });
    if (isArcade(this.s.settings) && this.rand() < itemChance(this.s.settings)) {
      if (p.item) this.emit({ type: 'item', by: id, lost: true });
      else {
        const kind = this.pickItem();
        p.item = { kind, fresh: true };
        this.emit({ type: 'item', by: id, kind });
      }
    }
    this.settleIfLost();
    return ok;
  }

  private pickItem(): ItemKind {
    // con dos jugadores no sale el Cambio de ciclo (no cambiaría nada)
    const kinds = ITEM_KINDS.filter((k) => k !== 'ciclo' || this.active().length >= CICLO_MIN);
    const total = kinds.reduce((t, k) => t + ITEM_WEIGHTS[k], 0);
    let r = this.rand() * total;
    for (const k of kinds) {
      r -= ITEM_WEIGHTS[k];
      if (r < 0) return k;
    }
    return kinds[0];
  }

  // ----- suavizantes (modo arcade) -----

  /** Comprobaciones comunes: es tu turno de robar y aún no robaste. */
  private itemTurn(id: string): Result | null {
    if (this.s.pause) return fail('El juego está en pausa');
    if (this.holding()) return fail('Espera a que terminen los dados');
    if (!isArcade(this.s.settings)) return fail('En esta sala no hay suavizantes');
    if (this.s.phase !== 'turn' || this.s.step !== 'steal' || this.s.robberId !== id) return fail('Solo al empezar tu turno, en lugar de robar');
    return null;
  }

  /** Le robas el suavizante a quien te toca robar, en lugar de un calcetín: gasta tu turno. */
  grabItem(id: string): Result {
    const bad = this.itemTurn(id);
    if (bad) return bad;
    if (this.waitingSteal()) return fail('Espera a que termine la cuenta para robar');
    const r = this.player(id)!;
    const v = this.player(this.s.victimId);
    if (!v?.item) return fail('No tiene ningún suavizante');
    if (v.item.fresh) return fail('Su suavizante está recién lavado: todavía no se puede robar');
    if (r.item) return fail('Ya tienes un suavizante: úsalo antes de robar otro');
    r.item = { kind: v.item.kind, fresh: true };
    v.item = null;
    this.s.aim = null;
    this.s.botPlan = null;
    this.emit({ type: 'grab', robber: id, victim: v.id });
    this.advance();
    return ok;
  }

  /** Usa tu suavizante en lugar de robar: gasta tu turno.
   *  Genio: `cards` = 3 calcetines tuyos (sin La Peste). Gancho: `target` = a quién.
   *  Duende: `cards` = el calcetín que escondes y `to` = adónde (alguien al azar o la lavadora). */
  useItem(id: string, opts: { cards?: string[]; target?: string; to?: DuendeTo } = {}): Result {
    const bad = this.itemTurn(id);
    if (bad) return bad;
    const p = this.player(id)!;
    const it = p.item;
    if (!it) return fail('No tienes ningún suavizante');
    if (it.fresh) return fail('Tu suavizante está recién lavado: lo podrás usar en tu próximo turno');
    if (!itemUsable(it.kind, p.hand, this.active().length)) {
      return fail(
        it.kind === 'genio'
          ? 'El Genio necesita al menos 3 calcetines que no sean La Peste'
          : it.kind === 'ciclo'
            ? 'Con dos jugadores el sentido no cambia nada'
            : 'Ahora no puedes usar este suavizante',
      );
    }
    let done: Result;
    if (it.kind === 'genio') done = this.genio(p, opts.cards ?? []);
    else if (it.kind === 'gancho') done = this.gancho(p, opts.target ?? '');
    else if (it.kind === 'duende') done = this.duende(p, opts.cards?.[0] ?? '', opts.to);
    else if (it.kind === 'ciclo') done = this.ciclo(p);
    else done = this.centrifugado(p);
    if (!done.ok) return done;
    p.item = null;
    this.s.aim = null;
    this.s.botPlan = null;
    // con el Gancho el turno sigue: ahora elige qué calcetín llevarse
    if (this.s.step === 'hook') return ok;
    return this.afterItem();
  }

  /** Después de un suavizante: quien se quedó sin calcetines sale y el turno pasa. */
  private afterItem(): Result {
    if (this.s.phase !== 'turn') return ok;
    for (const x of this.s.players) this.checkOut(x);
    if (this.settleIfLost()) return ok;
    if (this.active().length <= 1) {
      this.finish();
      return ok;
    }
    this.advance();
    this.waitScene();
    return ok;
  }

  /** El turno que sigue a un suavizante espera a que acabe su escena. Quien va a ser robado conserva
   *  entero su tiempo para ordenar (empieza al cerrarse la escena); a un bot no se le espera de más. */
  private waitScene() {
    if (this.s.phase !== 'turn' || this.s.step !== 'steal') return;
    const now = this.now();
    const v = this.player(this.s.victimId);
    const human = !!v && !v.bot && !v.auto;
    const at = this.s.stealAt;
    const next = at !== null && human ? at + ITEM_SCENE_MS : Math.max(at ?? now, now + ITEM_SCENE_MS);
    if (this.s.deadline !== null) this.s.deadline += next - (at ?? now);
    this.s.stealAt = next;
  }

  /** Guarda un par: tu calcetín y su pareja, que ya salió de donde estaba. */
  private pairOut(p: PlayerState, mine: Card) {
    p.hand = p.hand.filter((c) => c.id !== mine.id);
    p.pairs += 1;
    this.pushPair(mine.kind);
  }

  /** Genio: tres deseos. Las parejas de 3 calcetines tuyos vienen de otros cestos o de la lavadora. */
  private genio(p: PlayerState, cards: string[]): Result {
    const ids = [...new Set(cards)];
    const mine = ids.map((cid) => p.hand.find((c) => c.id === cid)).filter((c): c is Card => !!c);
    if (mine.length !== GENIO_MIN || ids.length !== GENIO_MIN) return fail('Elige 3 de tus calcetines');
    if (mine.some((c) => c.kind === PESTE_ID)) return fail('La Peste no tiene pareja: elige otros calcetines');
    const took: { from: string; kind: string }[] = [];
    for (const c of mine) {
      const spots: { from: PlayerState | null; card: Card }[] = [
        ...this.s.players
          .filter((o) => o.id !== p.id && !o.left)
          .flatMap((o) => o.hand.filter((x) => x.kind === c.kind).map((card) => ({ from: o, card }))),
        ...this.s.pile.filter((x) => x.kind === c.kind).map((card) => ({ from: null, card })),
      ];
      if (!spots.length) continue;
      const spot = spots[Math.floor(this.rand() * spots.length)];
      if (spot.from) {
        spot.from.hand = spot.from.hand.filter((x) => x.id !== spot.card.id);
        spot.from.layoutSeed += 1;
      } else {
        this.s.pile = this.s.pile.filter((x) => x.id !== spot.card.id);
      }
      this.pairOut(p, c);
      took.push({ from: spot.from?.id ?? 'pile', kind: c.kind });
    }
    this.emit({ type: 'use', by: p.id, item: 'genio', took });
    for (const t of took) this.emit({ type: 'pair', by: p.id, kind: t.kind, auto: true });
    return ok;
  }

  /** Gancho: lanzas el gancho al cesto de quien elijas. Lo ves boca arriba y tienes que llevarte uno
   *  (ver hookPick): puede ser la pareja que buscabas… o uno que no te sirve. */
  private gancho(p: PlayerState, target: string): Result {
    const t = this.player(target);
    if (!t || t.id === p.id || t.left || t.out || t.hand.length === 0) return fail('Elige a alguien que todavía tenga calcetines');
    this.s.step = 'hook';
    this.s.hook = { by: p.id, target: t.id };
    this.s.stealAt = null;
    this.s.deadline = this.now() + this.s.settings.turnSeconds * 1000;
    this.emit({ type: 'hook', by: p.id, target: t.id });
    return ok;
  }

  /** Con el Gancho lanzado: te llevas `cardId` del cesto de tu objetivo. Si hace par con uno tuyo, se guarda. */
  hookPick(id: string, cardId: string): Result {
    if (this.s.pause) return fail('El juego está en pausa');
    const h = this.s.hook;
    if (this.s.phase !== 'turn' || this.s.step !== 'hook' || !h || h.by !== id) return fail('Ahora no puedes usar el Gancho');
    const p = this.player(id)!;
    const t = this.player(h.target);
    const card = t?.hand.find((c) => c.id === cardId);
    if (!t || !card) return fail('Ese calcetín ya no está');
    const seen = t.hand.map((c) => c.kind);
    const seenSkins = pesteSkins(t.hand);
    t.hand = t.hand.filter((c) => c.id !== card.id);
    if (t.offer === card.id) t.offer = null;
    t.layoutSeed += 1;
    const mate = card.kind !== PESTE_ID ? p.hand.find((c) => c.kind === card.kind) : undefined;
    const took: { from: string; kind: string }[] = [];
    if (mate) {
      this.pairOut(p, mate);
      took.push({ from: t.id, kind: card.kind });
    } else {
      p.hand.push(card);
      this.claimPeste(p);
      p.layoutSeed += 1;
    }
    this.s.hook = null;
    this.s.step = 'steal';
    const cardSkin = card.kind === PESTE_ID ? card.skin || 'clasica' : undefined;
    this.emit({ type: 'use', by: id, item: 'gancho', target: t.id, took, card: card.kind, seen, ...(cardSkin ? { cardSkin } : {}), ...(seenSkins ? { seenSkins } : {}) });
    for (const x of took) this.emit({ type: 'pair', by: id, kind: x.kind, auto: true });
    return this.afterItem();
  }

  /** Lo que haría un bot (o alguien sin tiempo) con el Gancho: la pareja de uno suyo si la ve (casi siempre). */
  private hookChoice(p: PlayerState, t: PlayerState, careful: boolean): Card {
    const mine = new Set(p.hand.filter((c) => c.kind !== PESTE_ID).map((c) => c.kind));
    const twins = t.hand.filter((c) => mine.has(c.kind));
    if (careful && twins.length && this.rand() < 0.85) return twins[Math.floor(this.rand() * twins.length)];
    const safe = t.hand.filter((c) => c.kind !== PESTE_ID);
    const from = careful && safe.length ? safe : t.hand;
    return from[Math.floor(this.rand() * from.length)];
  }

  /** Duende: esconde un calcetín tuyo (cualquiera, también La Peste) en el cesto de alguien al azar o en la
   *  lavadora. Si a quien lo recibe le hace par, se le guarda solo: el duende no mira a quién ayuda. */
  private duende(p: PlayerState, cardId: string, to: DuendeTo | undefined): Result {
    const card = p.hand.find((c) => c.id === cardId);
    if (!card) return fail('Elige cuál de tus calcetines se lleva el duende');
    if (to !== 'player' && to !== 'pile') return fail('Elige adónde lo lleva el duende');
    const others = this.active().filter((o) => o.id !== p.id);
    if (to === 'player' && !others.length) return fail('No hay nadie a quien dárselo');
    p.hand = p.hand.filter((c) => c.id !== card.id);
    if (p.offer === card.id) p.offer = null;
    p.layoutSeed += 1;
    const took: { from: string; kind: string }[] = [];
    let target = 'pile';
    if (to === 'pile') {
      this.s.pile.splice(Math.floor(this.rand() * (this.s.pile.length + 1)), 0, card);
    } else {
      const o = others[Math.floor(this.rand() * others.length)];
      target = o.id;
      const mate = card.kind !== PESTE_ID ? o.hand.find((c) => c.kind === card.kind) : undefined;
      if (mate) {
        this.pairOut(o, mate);
        took.push({ from: p.id, kind: card.kind });
      } else {
        o.hand.push(card);
        this.claimPeste(o);
      }
      o.layoutSeed += 1;
    }
    const cardSkin = card.kind === PESTE_ID ? card.skin || 'clasica' : undefined;
    this.emit({ type: 'use', by: p.id, item: 'duende', target, took, card: card.kind, ...(cardSkin ? { cardSkin } : {}) });
    for (const x of took) this.emit({ type: 'pair', by: target, kind: x.kind, auto: true });
    return ok;
  }

  /** Cambio de ciclo: la ronda gira al revés. Quien te robaba pasa a ser tu víctima y a quien le robabas
   *  ahora te roba a ti (empezando ya: el siguiente turno es de tu antigua víctima). */
  private ciclo(p: PlayerState): Result {
    this.s.dir = (-this.s.dir) as Dir;
    const ring: string[] = [p.id];
    for (let cur = this.nextActive(p.id, (-this.s.dir) as Dir); cur && cur.id !== p.id; cur = this.nextActive(cur.id, (-this.s.dir) as Dir)) {
      if (ring.includes(cur.id)) break;
      ring.push(cur.id);
    }
    this.emit({ type: 'use', by: p.id, item: 'ciclo', ring });
    return ok;
  }

  /** Centrifugado: todos los calcetines de todos los cestos entran a la lavadora, se revuelven y cada uno
   *  recibe tantos como tenía (puede salirte alguno que ya tenías, o La Peste). Los pares se guardan solos. */
  private centrifugado(p: PlayerState): Result {
    const act = this.active();
    const spin = new Map<string, SpinEntry>();
    const drum: Card[] = [];
    const counts = new Map<string, number>();
    for (const o of act) {
      spin.set(o.id, { id: o.id, gave: o.hand.map((c) => c.kind), gaveSkins: pesteSkins(o.hand), pairs: [] });
      counts.set(o.id, o.hand.length);
      drum.push(...o.hand);
      o.hand = [];
      o.offer = null;
    }
    shuffle(drum, this.rand);
    for (const o of act) {
      o.hand = drum.splice(0, counts.get(o.id)!);
      this.claimPeste(o);
      spin.get(o.id)!.got = o.hand.map((c) => c.kind);
      spin.get(o.id)!.gotSkins = pesteSkins(o.hand);
      o.layoutSeed += 1;
    }
    const pairs: { by: string; kind: string }[] = [];
    for (const o of act) {
      for (let i = 0; i < 64; i++) {
        const pr = findPair(o.hand);
        if (!pr) break;
        o.hand = o.hand.filter((c) => c.id !== pr[0].id && c.id !== pr[1].id);
        o.pairs += 1;
        this.pushPair(pr[0].kind);
        spin.get(o.id)!.pairs.push(pr[0].kind);
        pairs.push({ by: o.id, kind: pr[0].kind });
      }
    }
    this.emit({ type: 'use', by: p.id, item: 'centrifugado', took: [], spin: [...spin.values()] });
    for (const x of pairs) this.emit({ type: 'pair', by: x.by, kind: x.kind, auto: true });
    return ok;
  }

  endTurn(id: string): Result {
    if (this.s.pause) return fail('El juego está en pausa');
    if (this.s.phase !== 'turn' || this.s.step !== 'act' || this.s.robberId !== id) return fail('No es tu turno');
    if (this.mustDraw()) return fail('Primero saca un calcetín de la lavadora (o haz par con el que robaste)');
    const p = this.player(id)!;
    if (findPair(p.hand)) return fail('Todavía tienes pares en tu cesto: guárdalos antes de seguir');
    this.advance();
    return ok;
  }

  /** Pasa el turno: el que robó ahora es robado por su otro vecino. */
  private advance() {
    const r = this.player(this.s.robberId)!;
    if (this.active().length <= 1) return this.finish();
    if (r.hand.length === 0 || r.left) {
      // El que robó salió: quien le iba a robar pierde su turno de robar y pasa a ser robado.
      const e = this.nextActive(r.id, (-this.s.dir) as Dir)!;
      this.emit({ type: 'skip', id: e.id });
      const next = this.nextActive(e.id, (-this.s.dir) as Dir);
      if (!next) return this.finish();
      return this.beginTurn(next.id);
    }
    const next = this.nextActive(r.id, (-this.s.dir) as Dir);
    if (!next) return this.finish();
    this.beginTurn(next.id);
  }

  private checkOut(p: PlayerState) {
    if (this.s.phase !== 'prep' && this.s.phase !== 'turn') return;
    if (!p.out && !p.left && p.hand.length === 0) {
      p.out = true;
      p.item = null;
      p.place = this.s.nextPlace++;
      this.emit({ type: 'out', id: p.id, place: p.place });
    }
  }

  private finish() {
    if (this.s.phase === 'over') return;
    const last = this.active();
    const loser = last.length === 1 ? last[0] : null;
    if (loser) {
      loser.place = this.s.nextPlace++;
      this.s.loserId = loser.id;
    }
    for (const p of this.s.players) if (!p.left) p.games += 1;
    if (loser) loser.losses += 1;
    this.s.phase = 'over';
    if (this.s.pause && this.s.clock) this.s.clock.paused += Math.max(0, this.now() - this.s.pause.since);
    if (this.s.clock) this.s.clock.end = this.now();
    this.s.pause = null;
    this.s.deadline = null;
    this.s.stealAt = null;
    this.s.robberId = null;
    this.s.victimId = null;
    this.s.stolen = null;
    this.emit({ type: 'over', loser: loser?.id ?? null });
  }

  /** El anfitrión termina la partida en curso: nadie gana ni pierde y todos vuelven a la sala de espera. */
  abort(by: string): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede terminar la partida');
    if (this.s.phase !== 'prep' && this.s.phase !== 'turn') return fail('No hay ninguna partida en curso');
    this.s.players = this.s.players.filter((p) => !p.left);
    for (const p of this.s.players) {
      p.hand = [];
      p.out = false;
      p.place = null;
      p.ready = false;
      p.offer = null;
      p.free = {};
      p.item = null;
      p.auto = p.bot;
      p.timeouts = 0;
      p.lobbyReady = p.bot;
    }
    this.s.pile = [];
    this.s.phase = 'lobby';
    this.s.pause = null;
    this.s.deadline = null;
    this.s.stealAt = null;
    this.s.holdUntil = null;
    this.s.robberId = null;
    this.s.victimId = null;
    this.s.stolen = null;
    this.s.drew = false;
    this.s.drawnId = null;
    this.s.aim = null;
    this.s.loserId = null;
    this.s.clock = null;
    this.s.lastPairs = [];
    this.emit({ type: 'abort', by });
    return ok;
  }

  // ----- sala de espera: «Listo» y cuenta regresiva -----

  /** Quiénes faltan por marcar «Listo» (el anfitrión no cuenta: él empieza). */
  notReady(): PlayerState[] {
    // Los que miran entran solos en la siguiente ronda: no hace falta que marquen.
    return this.s.players.filter((p) => !p.bot && !p.left && p.connected && p.id !== this.s.hostId && !p.lobbyReady);
  }

  setLobbyReady(id: string, on: boolean): Result {
    if (this.s.phase !== 'lobby' && this.s.phase !== 'over') return fail('La ronda ya empezó');
    const p = this.member(id);
    if (!p) return fail('No estás en la sala');
    p.lobbyReady = on;
    if (!on && this.s.startAt !== null) this.s.startAt = null;
    return ok;
  }

  /** El anfitrión pide empezar: si todos están listos, arranca la cuenta regresiva. */
  requestStart(by: string): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede empezar');
    if (this.s.phase !== 'lobby' && this.s.phase !== 'over') return fail('La partida ya está en curso');
    if (this.s.startAt !== null) return ok;
    const seats = this.s.players.filter((p) => !p.left).length + this.s.spectators.filter((p) => !p.watching).length;
    if (seats < MIN_PLAYERS) return fail('Se necesitan al menos 2 jugadores (puedes añadir bots)');
    if (this.notReady().length) return fail('Faltan jugadores por marcar «Listo»');
    this.s.startAt = this.now() + START_COUNTDOWN_MS;
    return ok;
  }

  cancelStart(by: string): Result {
    if (by !== this.s.hostId) return fail('Solo el anfitrión puede empezar');
    this.s.startAt = null;
    return ok;
  }

  // ----- pausa -----

  requestPause(id: string): Result {
    if (this.s.phase !== 'prep' && this.s.phase !== 'turn') return fail('Solo se puede pausar durante la ronda');
    if (!this.s.settings.pauseSeconds) return fail('En esta sala no hay pausas');
    if (this.s.pause) return fail('El juego ya está en pausa');
    const p = this.player(id);
    if (!p || p.left || p.bot) return fail('No estás en la partida');
    if (p.pausesLeft <= 0) return fail('Ya usaste tus 3 pausas');
    if (p.pauseMsLeft < 1000) return fail('Ya no te queda tiempo de pausa');
    const now = this.now();
    this.s.pause = { by: id, since: now, until: now + p.pauseMsLeft };
    p.pausesLeft -= 1;
    this.emit({ type: 'pause', by: id });
    return ok;
  }

  resume(id: string): Result {
    const pz = this.s.pause;
    if (!pz) return ok;
    if (pz.by !== id && id !== this.s.hostId) return fail('Solo quien pausó puede reanudar');
    this.endPause(false);
    return ok;
  }

  /** Termina la pausa: se descuenta el tiempo usado y los relojes se corren lo que duró. */
  private endPause(auto: boolean) {
    const pz = this.s.pause;
    if (!pz) return;
    const now = this.now();
    const used = Math.max(0, Math.min(now, pz.until) - pz.since);
    const p = this.member(pz.by);
    if (p) p.pauseMsLeft = Math.max(0, p.pauseMsLeft - used);
    if (this.s.deadline !== null) this.s.deadline += used;
    if (this.s.holdUntil !== null) this.s.holdUntil += used;
    if (this.s.stealAt !== null) this.s.stealAt += used;
    if (this.s.clock) this.s.clock.paused += Math.max(0, now - pz.since);
    this.s.pause = null;
    this.emit({ type: 'resume', by: pz.by, auto: auto || undefined });
  }

  // ----- reloj y jugadores automáticos -----

  /** Llamar periódicamente. Aplica los tiempos límite. Devuelve true si cambió algo. */
  tick(): boolean {
    const now = this.now();
    if (this.s.pause) {
      if (now < this.s.pause.until) return false;
      this.endPause(true);
      return true;
    }
    if (this.s.startAt !== null && (this.s.phase === 'lobby' || this.s.phase === 'over')) {
      if (now < this.s.startAt) return false;
      this.s.startAt = null;
      if (this.notReady().length) return true; // alguien se desmarcó a último momento
      return this.start(this.s.hostId ?? '').ok || true;
    }
    if (this.s.deadline === null || now < this.s.deadline) return false;
    if (this.s.phase === 'prep') {
      // se acabó el tiempo: los pares que quedaban se guardan solos y todos pasan
      for (const p of this.s.players) {
        if (p.left) continue;
        this.pairAll(p.id);
        if (this.s.phase !== 'prep') return true;
        p.ready = true;
      }
      this.startTurns();
      return true;
    }
    if (this.s.phase === 'turn') {
      const p = this.player(this.s.robberId)!;
      // ya había hecho todo y solo le faltó pulsar «¡Listo!»: el turno pasa sin contarlo como ausencia
      if (this.turnDone()) {
        this.advance();
        return true;
      }
      this.emit({ type: 'timeout', id: p.id });
      if (!p.bot) {
        p.timeouts += 1;
        if (p.timeouts >= 2) p.auto = true;
      }
      if (this.s.step === 'steal') {
        const v = this.player(this.s.victimId)!;
        this.steal(p.id, Math.floor(this.rand() * v.hand.length));
      } else if (this.s.step === 'hook' && this.s.hook) {
        // se le acabó el tiempo con el Gancho lanzado: se lleva uno cualquiera
        const t = this.player(this.s.hook.target)!;
        this.hookPick(p.id, t.hand[Math.floor(this.rand() * t.hand.length)].id);
      }
      // termina el turno por él: guarda sus pares, saca de la lavadora si toca y pasa
      for (let i = 0; i < 40 && this.s.phase === 'turn' && this.s.robberId === p.id && !this.s.pause; i++) {
        if (!this.autoStep(p.id)) break;
      }
      return true;
    }
    return false;
  }

  /** Quién debe jugar automáticamente ahora (bots o jugadores ausentes). */
  pendingAuto(): string[] {
    if (this.holding() || this.s.pause) return [];
    if (this.s.phase === 'prep') return this.s.players.filter((p) => p.auto && !p.ready && !p.left).map((p) => p.id);
    if (this.s.phase === 'turn') {
      const r = this.player(this.s.robberId);
      if (r?.auto && !this.waitingSteal()) return [r.id];
    }
    return [];
  }

  /** Un paso de juego automático. Devuelve true si hizo algo. */
  autoStep(id: string): boolean {
    const p = this.player(id);
    if (!p) return false;
    if (this.s.phase === 'prep') {
      if (p.ready) return false;
      const pr = findPair(p.hand);
      if (pr) return this.pair(id, pr[0].id, pr[1].id).ok;
      return this.ready(id).ok;
    }
    if (this.s.phase !== 'turn' || this.s.robberId !== id) return false;
    if (this.s.step === 'hook' && this.s.hook) {
      const t = this.player(this.s.hook.target)!;
      return this.hookPick(id, this.hookChoice(p, t, !!p.bot).id).ok;
    }
    if (this.s.step === 'steal') {
      const v = this.player(this.s.victimId)!;
      // antes de apuntar, un bot decide si usa su suavizante o le roba el suyo a quien le toca
      if (p.bot && !this.s.botPlan && this.s.aim === null && isArcade(this.s.settings)) {
        const r = this.botItem(p, v);
        if (r) return r.ok;
      }
      if (p.bot && v.hand.length > 1) return this.botDoubt(p.id, v);
      return this.steal(id, Math.floor(this.rand() * v.hand.length)).ok;
    }
    const pr = findPair(p.hand);
    if (pr) return this.pair(id, pr[0].id, pr[1].id).ok;
    if (this.mustDraw()) return this.draw(id).ok;
    return this.endTurn(id).ok;
  }

  /** Para el tutorial: si el bot que roba quiere usar su suavizante (o robar el de su víctima), lo hace. */
  botItemTurn(id: string): boolean {
    const p = this.player(id);
    const v = this.player(this.s.victimId);
    if (!p || !v || !isArcade(this.s.settings) || this.s.phase !== 'turn' || this.s.step !== 'steal' || this.s.robberId !== id) return false;
    return !!this.botItem(p, v)?.ok;
  }

  /** Qué hace un bot con los suavizantes (null = roba como siempre). */
  private botItem(p: PlayerState, v: PlayerState): Result | null {
    const it = p.item;
    if (it && !it.fresh && itemUsable(it.kind, p.hand, this.active().length) && this.rand() < 0.75) {
      if (it.kind === 'genio') {
        const socks = shuffle(p.hand.filter((c) => c.kind !== PESTE_ID), this.rand).slice(0, GENIO_MIN);
        return this.useItem(p.id, { cards: socks.map((c) => c.id) });
      }
      if (it.kind === 'gancho') {
        // al que más calcetines tiene (es donde más fácil está la pareja)
        const targets = this.active().filter((o) => o.id !== p.id && o.hand.length > 0);
        if (!targets.length) return null;
        const most = Math.max(...targets.map((o) => o.hand.length));
        const pick = targets.filter((o) => o.hand.length === most);
        return this.useItem(p.id, { target: pick[Math.floor(this.rand() * pick.length)].id });
      }
      if (it.kind === 'duende') {
        // La Peste, a quien le toque (casi siempre); si no, un calcetín a la lavadora (así no ayuda a nadie)
        const peste = p.hand.find((c) => c.kind === PESTE_ID);
        if (peste) return this.useItem(p.id, { cards: [peste.id], to: this.rand() < 0.75 ? 'player' : 'pile' });
        const c = p.hand[Math.floor(this.rand() * p.hand.length)];
        return this.useItem(p.id, { cards: [c.id], to: 'pile' });
      }
      return this.useItem(p.id);
    }
    if (!it && v.item && !v.item.fresh && this.rand() < 0.6) return this.grabItem(p.id);
    return null;
  }

  /** Un bot roba como una persona: apunta a uno o dos calcetines, cambia de idea y se lleva otro
   *  (a veces el que le ofrecen). Cada llamada es un paso; el servidor deja una pausa entre pasos. */
  private botDoubt(id: string, v: PlayerState): boolean {
    const n = v.hand.length;
    if (!this.s.botPlan) {
      const offered = v.offer ? v.hand.findIndex((c) => c.id === v.offer) : -1;
      const pick = offered >= 0 && this.rand() < 0.5 ? offered : Math.floor(this.rand() * n);
      const others = shuffle(
        Array.from({ length: n }, (_, i) => i).filter((i) => i !== pick),
        this.rand,
      );
      const doubts = 1 + Math.floor(this.rand() * 2);
      this.s.botPlan = [...others.slice(0, doubts), pick];
    }
    const next = this.s.botPlan.shift();
    if (next !== undefined) return this.aimAt(id, Math.min(next, n - 1)).ok;
    // ya apuntó al elegido: lo roba
    const at = this.s.aim ?? Math.floor(this.rand() * n);
    this.s.botPlan = null;
    return this.steal(id, Math.min(at, n - 1)).ok;
  }

  /** Desde cuándo la sala no tiene a nadie conectado (líder), o null si alguien sigue ahí.
   *  Mientras haya alguien, los desconectados siguen en la sala como «ausentes» y pueden volver. */
  private leaderlessSince(): number | null {
    const humans = [...this.s.players, ...this.s.spectators].filter((p) => !p.bot && !p.left);
    if (!humans.length || humans.some((p) => p.connected)) return null;
    return Math.max(...humans.map((p) => p.disconnectedAt ?? 0));
  }

  /** Si la sala lleva más de `graceMs` sin nadie conectado, todos salen (y la sala se cierra). */
  expireDisconnected(graceMs: number): boolean {
    const since = this.leaderlessSince();
    if (since === null || this.now() - since < graceMs) return false;
    for (const p of [...this.s.players, ...this.s.spectators]) {
      if (!p.bot && !p.left) this.leave(p.id);
    }
    return true;
  }

  nextWakeup(graceMs: number): number | null {
    const times: number[] = [];
    if (this.s.pause) times.push(this.s.pause.until);
    else if (this.s.deadline !== null) times.push(this.s.deadline);
    if (this.s.startAt !== null) times.push(this.s.startAt);
    if (this.holding()) times.push(this.s.holdUntil!);
    if (this.waitingSteal()) times.push(this.s.stealAt!);
    const since = this.leaderlessSince();
    if (since !== null) times.push(since + graceMs);
    return times.length ? Math.min(...times) : null;
  }

  // ----- vista -----

  viewFor(id: string): PublicView {
    const s = this.s;
    const me = this.player(id);
    const isSpectator = !me;
    const events = s.events.map((e) => {
      if (e.type === 'steal' && e.robber !== id && e.victim !== id) {
        const { kind: _k, ...rest } = e;
        return rest as GameEvent;
      }
      if (e.type === 'draw' && e.by !== id) {
        const { kind: _k, ...rest } = e;
        return rest as GameEvent;
      }
      // el suavizante que sale de la lavadora: cuál es solo lo sabe quien lo saca
      if (e.type === 'item' && e.by !== id) {
        const { kind: _k, ...rest } = e;
        return rest as GameEvent;
      }
      // Nadie ve los calcetines de otros. Con el Gancho, el cesto que vio solo lo ve quien lo lanzó, y el
      // calcetín que se llevó, él y su víctima; con el Duende, qué calcetín escondió (y adónde fue), él y quien
      // lo recibió; con el Genio, cada dueño ve el suyo. A los demás les llega sin nombre ('').
      if (e.type === 'use' && e.by !== id && (e.item === 'gancho' || e.item === 'duende' || e.item === 'genio')) {
        const { seen: _s, seenSkins: _ss, card, cardSkin, ...rest } = e;
        const mine = e.target === id;
        return {
          ...rest,
          ...(mine && card ? { card } : {}),
          ...(mine && cardSkin ? { cardSkin } : {}),
          took: e.took?.map((x) => (mine || x.from === id ? x : { ...x, kind: '' })),
        } as GameEvent;
      }
      // en el Centrifugado cada uno solo sabe qué metió, qué le salió y qué pares juntó él (de los demás, cuántos)
      if (e.type === 'use' && e.spin) {
        return { ...e, spin: e.spin.map((x) => (x.id === id ? x : { id: x.id, pairs: x.pairs.map(() => '') })) };
      }
      return e;
    });
    return {
      code: s.code,
      phase: s.phase,
      step: s.step,
      you: id,
      spectator: isSpectator,
      hostId: s.hostId,
      settings: s.settings,
      players: s.players.map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        cosmetics: p.cosmetics,
        bot: p.bot,
        connected: p.connected,
        count: p.hand.length,
        out: p.out,
        left: p.left,
        place: p.place,
        ready: p.ready,
        pairs: p.pairs,
        auto: p.auto && !p.bot,
        layout: p.layout,
        layoutSeed: p.layoutSeed,
        offer: offerIndex(p),
        free: p.layout === 'libre' ? p.hand.map((c) => p.free?.[c.id] ?? null) : null,
        lobbyReady: p.bot || p.lobbyReady,
        pauseMsLeft: p.pauseMsLeft,
        pausesLeft: p.pausesLeft,
        games: p.games,
        losses: p.losses,
        account: p.bot ? null : (p.account ?? null),
        item: p.item ? (p.id === id ? { fresh: p.item.fresh, kind: p.item.kind } : { fresh: p.item.fresh }) : null,
      })),
      spectators: s.spectators.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, watching: !!p.watching, connected: p.connected })),
      hand: me ? me.hand : [],
      pileCount: s.pile.length,
      dir: s.dir,
      robberId: s.robberId,
      victimId: s.victimId,
      stolen: s.robberId === id ? s.stolen : null,
      drew: s.drew,
      drawnId: s.robberId === id ? s.drawnId : null,
      aim: s.aim,
      hook: s.hook ? { by: s.hook.by, target: s.hook.target, cards: s.hook.by === id ? this.player(s.hook.target)?.hand : undefined } : null,
      deadline: s.deadline,
      stealAt: s.step === 'steal' ? s.stealAt : null,
      holdUntil: s.phase === 'turn' && this.holding() ? s.holdUntil : null,
      events,
      loserId: s.loserId,
      round: s.round,
      lastPairs: s.lastPairs,
      deckSize: dealPlan(s.players.length, s.settings.pairs, isArcade(s.settings)).kinds,
      pause: s.pause,
      startAt: s.startAt,
      clock: s.clock ?? null,
    };
  }
}

export { getSock };
