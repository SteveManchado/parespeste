'use client';

import { useSyncExternalStore } from 'react';
import { EMOTES } from '@pp/engine';
import { DEFAULT_EQUIPPED, ITEMS, getItem, type Equipped, type Item } from './cosmetics';
import { tr } from './i18n';
import { specialAt } from './calcepedia';

// Perfil de invitado guardado en el navegador.
// Cuando se active el login (ver README), este perfil se sube a la cuenta.

export interface Profile {
  secret: string; // identifica tu conexión; no se comparte con nadie
  name: string;
  xp: number;
  pelusas: number;
  owned: string[];
  equipped: Equipped;
  stats: { games: number; firsts: number; pestes: number; pairs: number };
  rewarded: string[];
  createdAt: number;
  /** Perfil público: «sobre mí» (máx. 140 letras) y tu calcetín favorito (id del calcetín). */
  bio?: string;
  fav?: string;
  /** Calcepedia: cuántos pares guardaste de cada calcetín (por id) */
  socks?: Record<string, number>;
  /** calcetines con su versión especial desbloqueada (por id) */
  specials?: string[];
  /** medias legendarias ganadas en retos (pueden salir en el mazo de tus partidas) */
  legends?: string[];
  /** calcetines registrados por primera vez que aún no viste en la Calcepedia */
  calceNew?: string[];
  /** retos cuyo premio ya reclamaste */
  claimed?: string[];
  /** retos anclados (máx. MAX_PINS): salen siempre arriba en la pestaña de retos */
  pinned?: string[];
  /** logro favorito (id de un reto ya cobrado): se ve en tu tarjeta de jugador */
  favGoal?: string;
  /** racha de días jugando: último día (AAAA-MM-DD), días seguidos y la mejor racha */
  streak?: { last: string; days: number; best: number };
  /** registro diario: último día que te registraste (AAAA-MM-DD) y cuántos días llevas en total */
  checkin?: { last: string; days: number };
  /** últimas partidas jugadas (la más reciente primero, máx. HISTORY_MAX) */
  history?: GameRecord[];
  /** si quien abre tu ficha puede ver tu historial de partidas */
  historyPublic?: boolean;
  /** reacciones favoritas (máx. 5): salen primero en el panel de reacciones de la sala */
  favEmotes?: string[];
  /** Perfil abierto: en el ranking se puede tocar tu ícono para ver tu ficha y agregarte. */
  open?: boolean;
  /** «Mis formas»: acomodos de «Libre» guardados para usarlos en cualquier partida (máx. 6) */
  shapes?: SavedShape[];
  /** Pase de administrador: todo desbloqueado. No se compra ni se guarda en el perfil:
   *  lo da una fila de `purchases` con bundle = ADMIN_PASS (ver supabase/schema.sql). */
  admin?: boolean;
  /** La cuenta de la que viene este perfil (solo en este navegador; no se sube). Al salir de esa
   *  cuenta, el perfil vuelve a ser de invitado para que nada de la cuenta quede a la vista. */
  account?: string;
}

/** Una forma propia: los puntos (x, y entre 0 y 1 dentro del campo y el giro en grados), en orden de camino. */
export interface SavedShape {
  id: string;
  name: string;
  pts: [number, number, number][];
}

/** Nombre de la «compra» que activa el pase de admin. No está en BUNDLES, así que nadie puede pagarla. */
export const ADMIN_PASS = 'admin-todo';

const KEY = 'pp_profile_v1';

function uuid() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const NAMES = ['Calcetín', 'Pelusa', 'Talón', 'Tobillo', 'Puntilla', 'Lavandín', 'Remiendo', 'Ovillo'];

function fresh(): Profile {
  return {
    secret: uuid(),
    name: `${NAMES[Math.floor(Math.random() * NAMES.length)]}${Math.floor(Math.random() * 90 + 10)}`,
    xp: 0,
    pelusas: 150,
    owned: [],
    equipped: { ...DEFAULT_EQUIPPED },
    stats: { games: 0, firsts: 0, pestes: 0, pairs: 0 },
    rewarded: [],
    createdAt: Date.now(),
  };
}

let cache: Profile | null = null;
const listeners = new Set<() => void>();

// Otra pestaña cambió el perfil (por ejemplo, salió de la cuenta): esta lo toma al momento,
// así no muestra datos viejos ni los vuelve a guardar encima.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    cache = null;
    if (e.newValue) {
      try {
        const p = JSON.parse(e.newValue) as Profile;
        cache = { ...fresh(), ...p, equipped: { ...DEFAULT_EQUIPPED, ...p.equipped }, stats: { ...fresh().stats, ...p.stats } };
      // la Mosca dorada pasó de media legendaria a estilo de La Peste
      if (cache.legends?.includes('mosca-dorada')) {
        cache = { ...cache, legends: cache.legends.filter((k) => k !== 'mosca-dorada'), owned: [...new Set([...cache.owned, 'peste:mosca-dorada'])] };
      }
      } catch {
        /* se vuelve a leer al pedirlo */
      }
    }
    listeners.forEach((l) => l());
  });
}

function load(): Profile {
  if (cache) return cache;
  if (typeof window === 'undefined') return fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Profile;
      cache = { ...fresh(), ...p, equipped: { ...DEFAULT_EQUIPPED, ...p.equipped }, stats: { ...fresh().stats, ...p.stats } };
      return cache;
    }
  } catch {
    /* perfil corrupto: empezamos de nuevo */
  }
  cache = fresh();
  localStorage.setItem(KEY, JSON.stringify(cache));
  return cache;
}

const savedHooks = new Set<(p: Profile) => void>();
/** Avisa cada vez que cambia el perfil (para subirlo a la cuenta). */
export function onProfileSaved(fn: (p: Profile) => void) {
  savedHooks.add(fn);
  return () => savedHooks.delete(fn);
}

function save(p: Profile, notify = true) {
  cache = p;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l());
  if (notify) savedHooks.forEach((h) => h(p));
}

/** Reemplaza el perfil con el de la nube (sin volver a subirlo). */
export function replaceProfile(p: Profile) {
  save({ ...fresh(), ...p, equipped: { ...DEFAULT_EQUIPPED, ...p.equipped }, stats: { ...fresh().stats, ...p.stats } }, false);
}

export function updateProfile(fn: (p: Profile) => Profile) {
  save(fn(load()));
}

const SERVER_SNAPSHOT = null;
export function useProfile(): Profile | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          cache = null;
          cb();
        }
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
      };
    },
    () => load(),
    () => SERVER_SNAPSHOT,
  );
}

export function getProfile() {
  return load();
}

// ---------- niveles ----------
export function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 120)) + 1;
  const cur = (level - 1) ** 2 * 120;
  const next = level ** 2 * 120;
  return { level, progress: (xp - cur) / (next - cur), toNext: next - xp };
}

// ---------- propiedad de cosméticos ----------
export function owns(p: Profile, item: Item) {
  if (p.admin) return true;
  if (item.price.type === 'free') return true;
  if (item.price.type === 'level') return levelOf(p.xp).level >= item.price.level;
  return p.owned.includes(item.id);
}

// ---------- Calcepedia y racha ----------
// Pares para desbloquear la versión especial de cada calcetín: ver specialAt (lib/calcepedia)

/** Guardaste estos pares: se anotan en la Calcepedia. Devuelve los especiales que se acaban de desbloquear. */
/** Anota los pares de la ronda. Devuelve los calcetines nuevos en la Calcepedia y las medias especiales desbloqueadas. */
export function recordPairs(kinds: string[]): { found: string[]; specials: string[] } {
  if (!kinds.length) return { found: [], specials: [] };
  const p = load();
  const socks = { ...(p.socks ?? {}) };
  const specials = new Set(p.specials ?? []);
  const got: string[] = [];
  const found: string[] = [];
  for (const k of kinds) {
    if (!socks[k] && !found.includes(k)) found.push(k);
    socks[k] = (socks[k] ?? 0) + 1;
    if (socks[k] >= specialAt(k) && !specials.has(k)) {
      specials.add(k);
      got.push(k);
    }
  }
  const calceNew = [...new Set([...(p.calceNew ?? []), ...found])];
  save({ ...p, socks, specials: [...specials], calceNew });
  return { found, specials: got };
}

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Racha de días seguidos jugando (se cuenta al terminar una partida). */
function nextStreak(s: Profile['streak']): NonNullable<Profile['streak']> {
  const today = dayKey(new Date());
  if (s?.last === today) return s;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const days = s?.last === dayKey(y) ? s.days + 1 : 1;
  return { last: today, days, best: Math.max(days, s?.best ?? 0) };
}

/** Pelusas que da cada registro diario. */
export const CHECKIN_PELUSAS = 20;

/** Si ya te registraste hoy. */
export const checkedToday = (p: Profile | null) => p?.checkin?.last === dayKey(new Date());

/** Registro diario: suma un día (uno por día) y unas pelusas. Los retos de «Registro diario» cuentan estos días. */
export function checkIn(): boolean {
  if (checkedToday(getProfile())) return false;
  updateProfile((p) => ({
    ...p,
    pelusas: p.pelusas + CHECKIN_PELUSAS,
    checkin: { last: dayKey(new Date()), days: (p.checkin?.days ?? 0) + 1 },
  }));
  return true;
}

/** Racha actual (0 si ya se cortó: no jugaste ni hoy ni ayer). */
export function currentStreak(p: Profile | null): number {
  const s = p?.streak;
  if (!s) return 0;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return s.last === dayKey(new Date()) || s.last === dayKey(y) ? s.days : 0;
}

export function buyWithPelusas(item: Item): { ok: boolean; error?: string } {
  const p = load();
  if (item.price.type !== 'pelusas') return { ok: false, error: tr('Este objeto no se compra con pelusas') };
  if (owns(p, item)) return { ok: true };
  if (p.pelusas < item.price.amount) return { ok: false, error: tr('Te faltan pelusas. ¡Juega unas rondas más!') };
  const amount = item.price.amount;
  save({ ...p, pelusas: p.pelusas - amount, owned: [...p.owned, item.id] });
  return { ok: true };
}

export function equip(item: Item) {
  const p = load();
  if (!owns(p, item) || item.category === 'emotes') return;
  save({ ...p, equipped: { ...p.equipped, [item.category]: item.id } });
}

export function grantItems(ids: string[], pelusas = 0) {
  const p = load();
  const owned = Array.from(new Set([...p.owned, ...ids.filter((id) => ITEMS.some((i) => i.id === id))]));
  save({ ...p, owned, pelusas: p.pelusas + pelusas });
}

// ---------- reacciones ----------
export const MAX_FAV_EMOTES = 5;

/** Las reacciones que puedes usar: las básicas y las de cada pack que tengas. */
export function myEmotes(p: Profile | null): string[] {
  const extra = p
    ? ITEMS.filter((i) => i.category === 'emotes' && i.price.type !== 'free' && owns(p, i)).flatMap((i) => i.desc.split(' '))
    : [];
  return Array.from(new Set([...EMOTES, ...extra]));
}

/** Tus favoritas que sigues teniendo, en el orden en que las marcaste. */
export function favEmotes(p: Profile | null): string[] {
  const mine = new Set(myEmotes(p));
  return (p?.favEmotes ?? []).filter((e) => mine.has(e)).slice(0, MAX_FAV_EMOTES);
}

/** Marca o desmarca una favorita (si ya hay 5, no agrega más). */
export function toggleFavEmote(e: string): boolean {
  let ok = true;
  updateProfile((p) => {
    const cur = favEmotes(p);
    if (cur.includes(e)) return { ...p, favEmotes: cur.filter((x) => x !== e) };
    if (cur.length >= MAX_FAV_EMOTES) {
      ok = false;
      return p;
    }
    return { ...p, favEmotes: [...cur, e] };
  });
  return ok;
}

export function equippedKey(p: Profile | null, cat: keyof Equipped): string {
  const id = p?.equipped[cat] ?? DEFAULT_EQUIPPED[cat];
  return getItem(id)?.key ?? DEFAULT_EQUIPPED[cat].split(':')[1];
}

export function avatarEmoji(p: Profile | null): string {
  const id = p?.equipped.avatar ?? DEFAULT_EQUIPPED.avatar;
  return getItem(id)?.emoji ?? '🧦';
}

// ---------- recompensas por partida ----------
export interface Reward {
  pelusas: number;
  xp: number;
  /** ronda que no cuenta para el ranking ni los retos: solo contra bots o en modo arcade */
  botsOnly?: boolean;
  /** la ronda era del modo arcade (por eso no cuenta) */
  arcade?: boolean;
  /** calcetines que entraron por primera vez a tu Calcepedia */
  found?: string[];
  /** los calcetines que juntaste en la ronda (sin repetir) */
  kinds?: string[];
  /** medias especiales que desbloqueaste en la ronda */
  specials?: string[];
  /** retos en los que avanzaste: de cuánto a cuánto */
  retos?: { id: string; from: number; to: number }[];
  /** nivel antes y después de la ronda */
  level?: { from: number; to: number; xp: number };
}

/** Una partida del historial. */
export interface GameRecord {
  /** cuándo terminó (ms) */
  at: number;
  code: string;
  place: number | null;
  pairs: number;
  /** te quedaste con La Peste */
  peste: boolean;
  /** solo contra bots */
  bots?: boolean;
  /** modo arcade (no cuenta para el ranking ni los retos) */
  arcade?: boolean;
  /** cuánto duró (ms) */
  ms?: number;
  /** la mesa, en orden de puesto */
  table: { name: string; avatar: string; place: number | null; pairs: number; peste?: boolean; me?: boolean; bot?: boolean }[];
}

export const HISTORY_MAX = 30;

/** Guarda una partida en tu historial (una vez por sala y ronda). */
export function addHistory(rec: GameRecord) {
  updateProfile((p) => {
    const list = p.history ?? [];
    if (list.some((h) => h.code === rec.code && Math.abs(h.at - rec.at) < 60_000)) return p;
    return { ...p, history: [rec, ...list].slice(0, HISTORY_MAX) };
  });
}

export function rewardFor(place: number | null, players: number, pairs: number, loser: boolean): Reward {
  if (loser) return { pelusas: 10 + pairs * 3, xp: 25 + pairs * 2 };
  const pos = place ?? players;
  const bonus = Math.max(0, players - pos) * 12;
  return { pelusas: 20 + bonus + pairs * 3 + (pos === 1 ? 25 : 0), xp: 40 + bonus + pairs * 2 };
}

/** counts = false (ronda solo contra bots o del modo arcade): da las pelusas, pero no suma estadísticas ni XP (no cuenta para el ranking). */
export function claimReward(key: string, r: Reward, first: boolean, peste: boolean, pairs: number, counts = true) {
  const p = load();
  if (p.rewarded.includes(key)) return false;
  save({
    ...p,
    pelusas: p.pelusas + r.pelusas,
    xp: p.xp + (counts ? r.xp : 0),
    rewarded: [...p.rewarded.slice(-40), key],
    streak: counts ? nextStreak(p.streak) : p.streak,
    stats: counts
      ? {
          games: p.stats.games + 1,
          firsts: p.stats.firsts + (first ? 1 : 0),
          pestes: p.stats.pestes + (peste ? 1 : 0),
          pairs: p.stats.pairs + pairs,
        }
      : p.stats,
  });
  return true;
}

export function resetProfile() {
  const p = fresh();
  save(p);
}

/** Al cerrar sesión: el navegador vuelve a un invitado nuevo (sin subir nada a la cuenta que se cierra). */
export function startGuestProfile() {
  save(fresh(), false);
}
