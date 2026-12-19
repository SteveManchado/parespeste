'use client';

import { savedScene } from './scenes';
import { forgetRoom, rememberRoom } from './lastRoom';
import { receiveRadio, setRecording } from './radio';
import { useCallback, useEffect, useRef, useState } from 'react';
import PartySocket from 'partysocket';
import type { ChatMsg, ClientMsg, PublicView, RoomPeek, ServerMsg } from '@pp/engine';
import { PARTY_HOST, isLocalHost } from './config';
import { avatarEmoji, equippedKey, getProfile } from './profile';
import { accessToken } from './social';
import { noteRoom, setRoomReporter, trace } from './bugReport';

export interface RoomError {
  id: number;
  text: string;
}

export interface EmoteFx {
  id: number;
  from: string;
  emote: string;
}

const joinedKey = (code: string) => `pp_joined_${code}`;
// ícono elegido solo para esta sala (cuando el tuyo ya lo tenía alguien); tu perfil no cambia
const roomAvatarKey = (code: string) => `pp_avatar_${code}`;
/** ¿Ya estabas dentro de esta sala (recarga o micro-corte)? Entonces se vuelve solo. */
export const wasJoined = (code: string) => typeof window !== 'undefined' && sessionStorage.getItem(joinedKey(code)) === '1';
/** ¿Usas en esta sala un ícono distinto al de tu perfil? */
export const hasRoomAvatar = (code: string) => typeof window !== 'undefined' && !!sessionStorage.getItem(roomAvatarKey(code));

/** Jugadas que solo valen una vez por momento del juego: si se tocan muy rápido varias veces, solo
 *  sale la primera (las demás llegarían tarde y el servidor contestaría «No es tu turno»). */
const ONCE_PER_STATE = new Set<ClientMsg['t']>(['steal', 'draw', 'end', 'ready', 'arrangeReady', 'pair']);
/** Errores de «llegaste tarde»: la jugada ya no vale porque el juego avanzó justo antes. Si hace poco
 *  llegó un estado nuevo, no se avisan (el jugador ya ve el juego como quedó). */
const LATE_ERRORS = new Set([
  'No es tu turno',
  'No es tu turno de robar',
  'Ahora no se puede robar',
  'No hay cartas que robar',
  'Ahora no puedes sacar de la lavadora',
  'Ya sacaste un calcetín de la lavadora este turno',
  'Ya hiciste par con el calcetín robado: no necesitas la lavadora',
  'Solo puedes guardar pares en tu turno, después de robar',
  'Ahora no se pueden guardar pares',
  'Ahora no es la preparación',
  'Esos calcetines no están en tu cesto',
  'Espera a que termine la cuenta para robar',
]);

export function useRoom(code: string) {
  const [view, setView] = useState<PublicView | null>(null);
  /** Jugadas enviadas que aún esperan el siguiente estado (para no mandarlas dos veces). */
  const inflight = useRef(new Map<string, number>());
  const lastState = useRef(0);
  const [peek, setPeek] = useState<RoomPeek | null>(null);
  const [pending, setPending] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [errors, setErrors] = useState<RoomError[]>([]);
  const [emotes, setEmotes] = useState<EmoteFx[]>([]);
  const [connected, setConnected] = useState(false);
  /** Tu cuenta entró a esta sala desde otro dispositivo (y ese ocupa ahora tu lugar). */
  const [replaced, setReplaced] = useState(false);
  /** El anfitrión te sacó: esta sala ya no te deja entrar. */
  const [kicked, setKicked] = useState(false);
  /** Ya estás en otra sala (este código): solo se puede estar en una a la vez. */
  const [elsewhere, setElsewhere] = useState<string | null>(null);
  /** Entraste a otra sala (este código) y saliste de esta. */
  const [moved, setMoved] = useState<string | null>(null);
  const offset = useRef(0);
  const sock = useRef<PartySocket | null>(null);
  const seq = useRef(0);

  /**
   * Entra (o vuelve a entrar) en la sala. `avatar`: un ícono solo para esta sala;
   * `null` lo olvida y vuelves a usar el de tu perfil; sin nada, se mantiene el que hubiera.
   */
  const hello = useCallback(async (avatar?: string | null, moveFrom?: string) => {
    if (!sock.current) return;
    setReplaced(false);
    setElsewhere(null);
    setMoved(null);
    if (avatar === null) sessionStorage.removeItem(roomAvatarKey(code));
    else if (avatar) sessionStorage.setItem(roomAvatarKey(code), avatar);
    const p = getProfile();
    setPending(true);
    // con sesión iniciada, el servidor comprueba tu cuenta: así los demás pueden ver tu perfil y agregarte
    const token = (await accessToken().catch(() => null)) ?? undefined;
    const ws = sock.current;
    if (!ws) return;
    trace('send', `hello ${avatar ?? ''}`);
    ws.send(
      JSON.stringify({
        t: 'hello',
        name: p.name,
        avatar: sessionStorage.getItem(roomAvatarKey(code)) || avatarEmoji(p),
        cosmetics: { back: equippedKey(p, 'back'), frame: equippedKey(p, 'frame'), peste: equippedKey(p, 'peste'), fondo: equippedKey(p, 'fondo'), efecto: equippedKey(p, 'efecto') },
        // «Jugar rápido» crea salas públicas (?pub=1); «Crear sala privada», privadas.
        pub: new URLSearchParams(window.location.search).get('pub') === '1',
        // si la sala es nueva, empieza con el último fondo que elegiste como anfitrión
        scene: savedScene(),
        // «👀 Mirar» en la portada: se entra solo a mirar (?ver=1)
        watch: new URLSearchParams(window.location.search).get('ver') === '1',
        // tu calcetín favorito (estrella en la Calcepedia): el mazo lo incluye si se puede
        fav: p.fav,
        legends: p.legends,
        token,
        // «Salir de esa y entrar aquí»: la otra sala te suelta
        moveFrom,
      } satisfies ClientMsg),
    );
  }, [code]);

  useEffect(() => {
    const profile = getProfile();
    const ws = new PartySocket({
      host: PARTY_HOST,
      protocol: isLocalHost(PARTY_HOST) ? 'ws' : 'wss',
      party: 'room',
      room: code,
      id: profile.secret,
    });
    sock.current = ws;
    setRoomReporter((id) => ws.send(JSON.stringify({ t: 'bugReport', id } satisfies ClientMsg)));

    ws.addEventListener('open', () => {
      setConnected(true);
      trace('ws', `open ${code}`);
      // Si ya habías entrado en esta sala (recarga o micro-corte), vuelves solo.
      if (sessionStorage.getItem(joinedKey(code)) === '1') hello();
    });
    ws.addEventListener('close', () => {
      setConnected(false);
      trace('ws', 'close');
    });
    ws.addEventListener('message', (e: MessageEvent) => {
      let msg: ServerMsg;
      try {
        msg = JSON.parse(e.data as string);
      } catch {
        return;
      }
      // rastro para los reportes de fallos (sin el estado completo: ese se guarda aparte)
      if (msg.t === 'state') {
        const v = msg.view;
        trace('recv', `state ${v.phase}${v.step ? `/${v.step}` : ''} r=${v.robberId ?? '-'} v=${v.victimId ?? '-'} hand=${v.hand.length} pause=${v.pause ? 1 : 0}`);
        noteRoom(code, v);
      } else if (msg.t !== 'chat' && msg.t !== 'emote' && msg.t !== 'radio' && msg.t !== 'radioRec') trace('recv', msg.t === 'error' || msg.t === 'joinError' ? `${msg.t}: ${msg.error}` : msg.t === 'elsewhere' ? `elsewhere ${msg.code}` : msg.t);
      if (msg.t === 'state') {
        inflight.current.clear();
        lastState.current = Date.now();
        offset.current = msg.serverNow - Date.now();
        setView(msg.view);
        setPending(false);
        setJoinError(null);
        sessionStorage.setItem(joinedKey(code), '1');
        rememberRoom(code);
      } else if (msg.t === 'peek') {
        setPeek(msg.room);
        // sigues dentro de esta sala (estabas ausente): vuelves solo, sin pasar por la entrada
        if (msg.room.member) hello();
        else if (!sessionStorage.getItem(joinedKey(code))) forgetRoom(code);
        // Recibir «peek» significa que no estás dentro (aún no entras o te sacaron).
        setView(null);
      } else if (msg.t === 'kicked') {
        forgetRoom(code);
        sessionStorage.removeItem(joinedKey(code));
        sessionStorage.removeItem(roomAvatarKey(code));
        setView(null);
        setPending(false);
        setKicked(true);
      } else if (msg.t === 'replaced') {
        // no se vuelve a entrar solo: si no, los dos dispositivos se quitarían el lugar sin parar
        sessionStorage.removeItem(joinedKey(code));
        setView(null);
        setPending(false);
        setReplaced(true);
      } else if (msg.t === 'elsewhere') {
        setPending(false);
        setElsewhere(msg.code);
      } else if (msg.t === 'moved') {
        // entraste a otra sala: esta ya no te espera
        forgetRoom(code);
        sessionStorage.removeItem(joinedKey(code));
        setView(null);
        setPending(false);
        setMoved(msg.to);
      } else if (msg.t === 'joinError') {
        setPending(false);
        setJoinError(msg.error);
        sessionStorage.removeItem(joinedKey(code));
      } else if (msg.t === 'chat') {
        setChat(msg.msgs);
      } else if (msg.t === 'error') {
        if (LATE_ERRORS.has(msg.error) && Date.now() - lastState.current < 2500) return;
        const id = ++seq.current;
        setErrors((x) => [...x.slice(-3), { id, text: msg.error }]);
        setTimeout(() => setErrors((x) => x.filter((m) => m.id !== id)), 2800);
      } else if (msg.t === 'radio') {
        setRecording(msg.from, false);
        receiveRadio(msg);
      } else if (msg.t === 'radioRec') {
        setRecording(msg.from, msg.on);
      } else if (msg.t === 'emote') {
        const id = ++seq.current;
        setEmotes((x) => [...x.slice(-8), { id, from: msg.from, emote: msg.emote }]);
        setTimeout(() => setEmotes((x) => x.filter((m) => m.id !== id)), 2100);
      }
    });

    return () => {
      ws.close();
      sock.current = null;
      noteRoom(null, null);
      setRoomReporter(null);
    };
  }, [code, hello]);

  const send = useCallback((msg: ClientMsg) => {
    trace('send', msg.t === 'chat' ? 'chat' : msg.t === 'radio' ? `radio ${msg.ms}ms` : msg);
    if (msg.t === 'leave') {
      forgetRoom(code);
      sessionStorage.removeItem(joinedKey(code));
      sessionStorage.removeItem(roomAvatarKey(code));
    }
    if (ONCE_PER_STATE.has(msg.t)) {
      const key = msg.t === 'pair' ? `pair:${msg.a}:${msg.b}` : msg.t;
      const at = inflight.current.get(key);
      if (at && Date.now() - at < 2000) return;
      inflight.current.set(key, Date.now());
    }
    sock.current?.send(JSON.stringify(msg));
  }, [code]);

  const serverNow = useCallback(() => Date.now() + offset.current, []);

  /** Sale de la otra sala y entra en esta. */
  const moveHere = useCallback(() => {
    if (elsewhere) void hello(undefined, elsewhere);
  }, [elsewhere, hello]);

  return { view, peek, pending, joinError, join: hello, chat, errors, emotes, connected, send, serverNow, replaced, kicked, elsewhere, moved, moveHere };
}
