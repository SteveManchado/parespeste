'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import PartySocket from 'partysocket';
import type { ChatMsg, ClientMsg, PublicView, RoomPeek, ServerMsg } from '@pp/engine';
import { PARTY_HOST, isLocalHost } from './config';
import { avatarEmoji, equippedKey, getProfile } from './profile';
import { getSettings } from './settings';
import { accessToken } from './social';

export interface RoomError {
  id: number;
  text: string;
  warn?: boolean;
}

export interface EmoteFx {
  id: number;
  from: string;
  emote: string;
}

const joinedKey = (code: string) => `pp_joined_${code}`;

export function useRoom(code: string) {
  const [view, setView] = useState<PublicView | null>(null);
  const [peek, setPeek] = useState<RoomPeek | null>(null);
  const [pending, setPending] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [errors, setErrors] = useState<RoomError[]>([]);
  const [emotes, setEmotes] = useState<EmoteFx[]>([]);
  const [connected, setConnected] = useState(false);
  const offset = useRef(0);
  const sock = useRef<PartySocket | null>(null);
  const seq = useRef(0);

  const hello = useCallback(async () => {
    if (!sock.current) return;
    const p = getProfile();
    setPending(true);
    // con sesión iniciada, el servidor comprueba tu cuenta: así los demás pueden ver tu perfil y agregarte
    const token = (await accessToken().catch(() => null)) ?? undefined;
    const ws = sock.current;
    if (!ws) return;
    ws.send(
      JSON.stringify({
        t: 'hello',
        name: p.name,
        avatar: avatarEmoji(p),
        cosmetics: { back: equippedKey(p, 'back'), frame: equippedKey(p, 'frame'), peste: equippedKey(p, 'peste') },
        layout: getSettings().layout,
        // «Jugar rápido» crea salas públicas (?pub=1); «Crear sala privada», privadas.
        pub: new URLSearchParams(window.location.search).get('pub') === '1',
        token,
      } satisfies ClientMsg),
    );
  }, []);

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

    ws.addEventListener('open', () => {
      setConnected(true);
      // Si ya habías entrado en esta sala (recarga o micro-corte), vuelves solo.
      if (sessionStorage.getItem(joinedKey(code)) === '1') hello();
    });
    ws.addEventListener('close', () => setConnected(false));
    ws.addEventListener('message', (e: MessageEvent) => {
      let msg: ServerMsg;
      try {
        msg = JSON.parse(e.data as string);
      } catch {
        return;
      }
      if (msg.t === 'state') {
        offset.current = msg.serverNow - Date.now();
        setView(msg.view);
        setPending(false);
        setJoinError(null);
        sessionStorage.setItem(joinedKey(code), '1');
      } else if (msg.t === 'peek') {
        setPeek(msg.room);
        // Recibir «peek» significa que no estás dentro (aún no entras o te sacaron).
        setView(null);
      } else if (msg.t === 'joinError') {
        setPending(false);
        setJoinError(msg.error);
        sessionStorage.removeItem(joinedKey(code));
      } else if (msg.t === 'chat') {
        setChat(msg.msgs);
      } else if (msg.t === 'error') {
        const id = ++seq.current;
        setErrors((x) => [...x.slice(-3), { id, text: msg.error, warn: msg.warn }]);
        setTimeout(() => setErrors((x) => x.filter((m) => m.id !== id)), msg.warn ? 4500 : 2800);
      } else if (msg.t === 'emote') {
        const id = ++seq.current;
        setEmotes((x) => [...x.slice(-8), { id, from: msg.from, emote: msg.emote }]);
        setTimeout(() => setEmotes((x) => x.filter((m) => m.id !== id)), 2100);
      }
    });

    return () => {
      ws.close();
      sock.current = null;
    };
  }, [code, hello]);

  const send = useCallback((msg: ClientMsg) => {
    if (msg.t === 'leave') sessionStorage.removeItem(joinedKey(code));
    sock.current?.send(JSON.stringify(msg));
  }, [code]);

  const serverNow = useCallback(() => Date.now() + offset.current, []);

  return { view, peek, pending, joinError, join: hello, chat, errors, emotes, connected, send, serverNow };
}
