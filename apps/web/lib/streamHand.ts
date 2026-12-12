'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientMsg, PublicView } from '@pp/engine';

/**
 * Modo stream (solo admin): tu mano se juega en una ventana aparte y la pestaña que
 * transmites no la dibuja. Las dos ventanas hablan por un BroadcastChannel del mismo
 * navegador; la conexión con el servidor sigue siendo solo la de la pestaña principal.
 */
export const STREAM_KEY = 'pp_stream_v1';
export const channelName = (code: string) => `pp-mano-${code}`;

/** Lo único que la ventana flotante puede pedir: lo que se hace con tu mano. */
const POPUP_ALLOWED = new Set<ClientMsg['t']>(['pair', 'offer', 'reorder', 'arrange', 'shuffle', 'layout', 'ready', 'draw', 'end', 'pause']);

export type HostMsg =
  | { t: 'state'; view: PublicView; fresh: string[] }
  | { t: 'notice'; text: string; kind?: 'good' | 'warn' }
  | { t: 'pong' }
  | { t: 'off' };
export type PopupMsg = { t: 'hi' } | { t: 'ping' } | { t: 'send'; msg: ClientMsg } | { t: 'bye' };

export interface StreamCtl {
  /** la cuenta tiene el pase de admin */
  allowed: boolean;
  /** la mano está oculta en esta pestaña */
  on: boolean;
  /** la ventana flotante está abierta y conectada */
  alive: boolean;
  open: () => void;
  exit: () => void;
  /** cierra la ventana (al salir de la sala) sin apagar el modo */
  close: () => void;
  /** avisos privados (lo que robaste, lo que te robaron…) que solo van a la ventana */
  notice: (text: string, kind?: 'good' | 'warn') => void;
}

const FLAG_EVENT = 'pp-stream-flag';

/** Enciende o apaga el modo (desde Ajustes o con Alt+M). Las pestañas abiertas se enteran al momento. */
export function setStreamMode(on: boolean) {
  try {
    if (on) localStorage.setItem(STREAM_KEY, '1');
    else localStorage.removeItem(STREAM_KEY);
  } catch {}
  window.dispatchEvent(new Event(FLAG_EVENT));
}

/** El interruptor de Ajustes. */
export function useStreamFlag(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(readFlag());
    sync();
    window.addEventListener(FLAG_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(FLAG_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return on;
}

const readFlag = () => {
  try {
    return typeof window !== 'undefined' && localStorage.getItem(STREAM_KEY) === '1';
  } catch {
    return false;
  }
};

export function useStreamHost(code: string, view: PublicView | null, fresh: Set<string>, send: (m: ClientMsg) => void, allowed: boolean): StreamCtl {
  // Se lee al montar, sin esperar a la sesión: tras recargar la pestaña la mano no debe asomarse.
  const [on, setOn] = useState(readFlag);
  const [alive, setAlive] = useState(false);
  const chan = useRef<BroadcastChannel | null>(null);
  const win = useRef<Window | null>(null);
  const lastPing = useRef(0);
  const latest = useRef({ view, fresh, send });
  latest.current = { view, fresh, send };

  const postState = useCallback(() => {
    const { view: v, fresh: f } = latest.current;
    if (v) chan.current?.postMessage({ t: 'state', view: v, fresh: [...f] } satisfies HostMsg);
  }, []);

  // si se apaga desde Ajustes (aquí o en otra pestaña), se cierra la ventana flotante
  useEffect(() => {
    const sync = () => {
      const next = readFlag();
      if (!next) chan.current?.postMessage({ t: 'off' } satisfies HostMsg);
      setOn(next);
      if (!next) setAlive(false);
    };
    window.addEventListener(FLAG_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(FLAG_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!on || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(channelName(code));
    chan.current = ch;
    ch.onmessage = (ev: MessageEvent<PopupMsg>) => {
      const m = ev.data;
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hi' || m.t === 'ping') {
        lastPing.current = Date.now();
        setAlive(true);
        if (m.t === 'hi') postState();
        else ch.postMessage({ t: 'pong' } satisfies HostMsg);
      } else if (m.t === 'bye') setAlive(false);
      else if (m.t === 'send' && m.msg && POPUP_ALLOWED.has(m.msg.t)) latest.current.send(m.msg);
    };
    postState();
    const iv = setInterval(() => {
      if (Date.now() - lastPing.current > 3500) setAlive(false);
    }, 1000);
    return () => {
      clearInterval(iv);
      ch.close();
      chan.current = null;
    };
  }, [on, code, postState]);

  useEffect(() => {
    if (on) postState();
  }, [on, view, fresh, postState]);

  const open = useCallback(() => {
    if (!allowed) return;
    if (!readFlag()) setStreamMode(true);
    setOn(true);
    if (win.current && !win.current.closed) {
      win.current.focus();
      return;
    }
    win.current = window.open(`/sala/${code}/mano`, channelName(code), 'popup,width=820,height=600');
  }, [allowed, code]);

  const exit = useCallback(() => setStreamMode(false), []);

  const close = useCallback(() => {
    chan.current?.postMessage({ t: 'off' } satisfies HostMsg);
  }, []);

  const notice = useCallback((text: string, kind?: 'good' | 'warn') => {
    chan.current?.postMessage({ t: 'notice', text, kind } satisfies HostMsg);
  }, []);

  return { allowed, on, alive, open, exit, close, notice };
}
