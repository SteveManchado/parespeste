'use client';

import type { GameRecord } from './profile';

import { useSyncExternalStore } from 'react';
import PartySocket from 'partysocket';
import { PARTY_HOST, isLocalHost } from './config';
import { supa } from './auth';
import { sfx } from './sound';
import { getSettings } from './settings';

// Amigos: la lista y las solicitudes viven en Supabase (tabla `friendships`, funciones en
// supabase/schema.sql). Quién está conectado, las invitaciones y los mensajes pasan en vivo por
// el «centro social» del servidor de salas. Los mensajes NO se guardan: solo existen en la
// memoria de esta página y desaparecen al recargarla o cerrarla.

export type FriendState = 'friend' | 'incoming' | 'outgoing';
export type Presence = 'online' | 'lobby' | 'playing' | 'offline';

export interface Friend {
  id: string;
  username: string;
  tag: string;
  avatar: string | null;
  frame: string | null;
  /** fondo y título de su tarjeta (las versiones viejas de las funciones no los traen) */
  fondo?: string | null;
  titulo?: string | null;
  xp: number;
  state: FriendState;
  since: string;
}

export interface FoundPlayer extends Omit<Friend, 'state' | 'since'> {
  state: FriendState | null;
}

export interface DM {
  id: string;
  from: string;
  to: string;
  text: string;
  at: number;
  /** aviso local («no está conectado…») */
  system?: boolean;
}

export interface Invite {
  key: number;
  from: string;
  room: string;
  at: number;
}

export interface Notice {
  key: number;
  kind: 'dm' | 'request' | 'accepted' | 'online' | 'visit' | 'room';
  from: string;
  text?: string;
  /** nombre de quien visitó tu perfil o anfitrión de la sala */
  name?: string;
  /** código de la sala pública nueva */
  room?: string;
}

interface SocialState {
  me: string | null;
  loaded: boolean;
  online: boolean;
  friends: Friend[];
  presence: Record<string, Presence>;
  threads: Record<string, DM[]>;
  unread: Record<string, number>;
  invites: Invite[];
  notices: Notice[];
}

const EMPTY: SocialState = { me: null, loaded: false, online: false, friends: [], presence: {}, threads: {}, unread: {}, invites: [], notices: [] };
let state: SocialState = EMPTY;
const listeners = new Set<() => void>();
const set = (patch: Partial<SocialState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export function useSocial(): SocialState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => EMPTY,
  );
}

/** Misma etiqueta que `friend_tag()` en Supabase: «Ana#3F9A». */
export const tagOf = (id: string) => id.replace(/-/g, '').slice(0, 4).toUpperCase();

export const friendById = (id: string) => state.friends.find((f) => f.id === id) ?? null;

// ---------------- conexión con el centro social ----------------
let sock: PartySocket | null = null;
let where: Presence = 'online';
let activeThread: string | null = null;
let noticeSeq = 0;

/** Tu sesión actual (para que el servidor compruebe quién eres). null si no has iniciado sesión. */
export async function accessToken(): Promise<string | null> {
  return token();
}

async function token(): Promise<string | null> {
  const sb = supa();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token ?? null;
}

function hubSend(msg: unknown) {
  if (sock && sock.readyState === WebSocket.OPEN) sock.send(JSON.stringify(msg));
}

function notify(n: Omit<Notice, 'key'>) {
  const key = ++noticeSeq;
  set({ notices: [...state.notices.slice(-3), { ...n, key }] });
  setTimeout(() => dismissNotice(key), n.kind === 'dm' ? 6000 : 8000);
}

/** Aviso que no viene del centro social (p. ej. una sala pública nueva). */
export const pushNotice = (n: Omit<Notice, 'key'>) => notify(n);

/** Avisos activos de un tipo (Ajustes → Notificaciones). */
const wants = (k: 'notifyRooms' | 'notifyFriends' | 'notifyVisits') => {
  const s = getSettings();
  return s.notify && s[k];
};

/** Abriste la ficha de alguien: se le avisa (si lo tiene activado). Una vez cada 10 minutos por persona. */
export function sendVisit(to: string) {
  if (to && to !== state.me) hubSend({ t: 'visit', to });
}

export function dismissNotice(key: number) {
  set({ notices: state.notices.filter((n) => n.key !== key) });
}

function addDM(peer: string, m: DM) {
  const list = [...(state.threads[peer] ?? []), m].slice(-100);
  set({ threads: { ...state.threads, [peer]: list } });
}

function onHub(e: MessageEvent) {
  let msg: { t: string; [k: string]: unknown };
  try {
    msg = JSON.parse(e.data as string);
  } catch {
    return;
  }
  switch (msg.t) {
    case 'hi':
      set({ online: true });
      if (where !== 'online') hubSend({ t: 'where', st: where });
      break;
    case 'denied':
      set({ online: false });
      if (msg.why === 'tabs') stopSocial(); // demasiadas pestañas abiertas
      break;
    case 'presence': {
      const list = msg.list as { id: string; st: Presence }[];
      const next = msg.full ? {} : { ...state.presence };
      for (const p of list) {
        // un amigo que estaba desconectado acaba de entrar (la lista completa al conectarte no avisa)
        if (!msg.full && (state.presence[p.id] ?? 'offline') === 'offline' && p.st !== 'offline' && wants('notifyFriends') && friendById(p.id)?.state === 'friend')
          notify({ kind: 'online', from: p.id });
        next[p.id] = p.st;
      }
      set({ presence: next });
      break;
    }
    case 'changed': {
      // alguien te envió, aceptó o quitó una solicitud
      const before = new Map(state.friends.map((f) => [f.id, f.state]));
      void refreshFriends(true).then(() => {
        for (const f of state.friends) {
          const was = before.get(f.id);
          if (f.state === 'incoming' && was !== 'incoming') notify({ kind: 'request', from: f.id });
          if (f.state === 'friend' && was === 'outgoing') notify({ kind: 'accepted', from: f.id });
        }
      });
      break;
    }
    case 'invite': {
      const inv: Invite = { key: ++noticeSeq, from: String(msg.from), room: String(msg.room), at: Number(msg.at) || Date.now() };
      set({ invites: [...state.invites.filter((i) => i.from !== inv.from).slice(-3), inv] });
      sfx.chat();
      setTimeout(() => dismissInvite(inv.key), 60_000);
      break;
    }
    case 'dm': {
      const m = msg as unknown as DM & { t: string };
      const peer = m.from === state.me ? m.to : m.from;
      addDM(peer, { id: m.id, from: m.from, to: m.to, text: m.text, at: m.at });
      if (m.from !== state.me && activeThread !== peer) {
        set({ unread: { ...state.unread, [peer]: (state.unread[peer] ?? 0) + 1 } });
        notify({ kind: 'dm', from: peer, text: m.text });
        sfx.chat();
      }
      break;
    }
    case 'visit': {
      const from = String(msg.from ?? '');
      if (!from || !wants('notifyVisits')) break;
      void getPublicProfile(from).then((pp) => notify({ kind: 'visit', from, name: pp?.username ?? friendById(from)?.username }));
      break;
    }
    case 'offline': {
      const to = String(msg.to);
      addDM(to, { id: `x${++noticeSeq}`, from: 'system', to, text: 'offline', at: Date.now(), system: true });
      set({ presence: { ...state.presence, [to]: 'offline' } });
      break;
    }
  }
}

export function startSocial(uid: string) {
  if (sock && state.me === uid) return;
  stopSocial();
  set({ ...EMPTY, me: uid });
  void refreshFriends();
  sock = new PartySocket({ host: PARTY_HOST, protocol: isLocalHost(PARTY_HOST) ? 'ws' : 'wss', party: 'hub', room: 'main' });
  sock.addEventListener('open', async () => {
    const tk = await token();
    if (tk) hubSend({ t: 'auth', token: tk });
  });
  sock.addEventListener('close', () => set({ online: false }));
  sock.addEventListener('message', onHub);
}

export function stopSocial() {
  sock?.close();
  sock = null;
  if (state !== EMPTY) set(EMPTY);
}

/** Lo dice la sala: estás en la sala de espera, jugando o fuera. */
export function setWhere(st: Presence) {
  if (where === st) return;
  where = st;
  hubSend({ t: 'where', st });
}

/** Marca la conversación abierta (no cuenta como «sin leer»). */
export function openThread(id: string | null) {
  activeThread = id;
  if (id && state.unread[id]) {
    const unread = { ...state.unread };
    delete unread[id];
    set({ unread });
  }
}

// ---------------- Supabase ----------------
export async function refreshFriends(silent = false): Promise<string | null> {
  const sb = supa();
  if (!sb) return 'off';
  const { data, error } = await sb.rpc('friends');
  if (error) {
    if (!silent) set({ loaded: true });
    return error.message;
  }
  set({ friends: (data ?? []) as Friend[], loaded: true });
  // el centro social vuelve a leer tu lista (para presencia, invitaciones y mensajes)
  const tk = await token();
  if (tk) hubSend({ t: 'refresh', token: tk });
  return null;
}

/** Tras un cambio: recarga tu lista y avisa a la otra persona para que recargue la suya. */
async function afterChange(other: string) {
  const sb = supa();
  if (!sb) return;
  const { data } = await sb.rpc('friends');
  if (data) set({ friends: data as Friend[] });
  const tk = await token();
  if (tk) hubSend({ t: 'refresh', token: tk, nudge: other });
}

export async function findPlayers(q: string): Promise<FoundPlayer[]> {
  const sb = supa();
  if (!sb || q.trim().length < 2) return [];
  const { data } = await sb.rpc('find_players', { q: q.trim() });
  return (data ?? []) as FoundPlayer[];
}

export interface PublicProfile {
  id: string;
  username: string;
  tag: string;
  avatar: string | null;
  frame: string | null;
  back: string | null;
  peste: string | null;
  fondo: string | null;
  /** título de perfil (las versiones viejas de la función `public_profile` no lo traen) */
  titulo?: string | null;
  /** efecto de cartas (las versiones viejas de `public_profile` no lo traen) */
  efecto?: string | null;
  /** si tiene la versión especial de su calcetín favorito */
  favSpecial?: boolean | null;
  /** su logro favorito (id de un reto cobrado; las versiones viejas de `public_profile` no lo traen) */
  favGoal?: string | null;
  /** historial de partidas (solo si lo hizo público) */
  history?: GameRecord[] | null;
  xp: number;
  games: number;
  pairs: number;
  firsts: number;
  pestes: number;
  bio: string | null;
  fav: string | null;
  since: string | null;
  state: FoundPlayer['state'];
  me: boolean;
}

/** Perfil público de otra persona (también sin sesión; null si no existe). */
export async function getPublicProfile(uid: string): Promise<PublicProfile | null> {
  const sb = supa();
  if (!sb) return null;
  const { data, error } = await sb.rpc('public_profile', { uid });
  if (error || !Array.isArray(data) || !data.length) return null;
  const row = data[0] as PublicProfile & { fav_special?: boolean | null; fav_goal?: string | null };
  return { ...row, favSpecial: row.favSpecial ?? row.fav_special ?? null, favGoal: row.favGoal ?? row.fav_goal ?? null };
}

export async function requestFriend(id: string): Promise<string> {
  const sb = supa();
  if (!sb) return 'error';
  const { data, error } = await sb.rpc('friend_request', { target: id });
  if (error) return 'error';
  await afterChange(id);
  return String(data);
}

export async function acceptFriend(id: string) {
  const sb = supa();
  if (!sb) return;
  await sb.rpc('friend_accept', { other: id });
  await afterChange(id);
}

export async function removeFriend(id: string) {
  const sb = supa();
  if (!sb) return;
  await sb.rpc('friend_remove', { other: id });
  const threads = { ...state.threads };
  delete threads[id];
  set({ threads });
  await afterChange(id);
}

// ---------------- en vivo ----------------
export function sendDM(to: string, text: string) {
  const clean = text.trim().slice(0, 300);
  if (!clean) return;
  if (!state.online) {
    addDM(to, { id: `x${++noticeSeq}`, from: 'system', to, text: 'nohub', at: Date.now(), system: true });
    return;
  }
  hubSend({ t: 'dm', to, text: clean });
}

export function inviteFriend(to: string, room: string) {
  hubSend({ t: 'invite', to, room });
}

export function dismissInvite(key: number) {
  set({ invites: state.invites.filter((i) => i.key !== key) });
}

export const unreadTotal = (s: SocialState) => Object.values(s.unread).reduce((a, b) => a + b, 0);
export const incomingCount = (s: SocialState) => s.friends.filter((f) => f.state === 'incoming').length;
