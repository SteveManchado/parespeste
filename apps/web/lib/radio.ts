'use client';

// Radio de la sala (presiona y habla): mientras mantienes el botón se graba un mensaje corto;
// al soltarlo se envía y los demás lo oyen solo. No se guarda en ningún sitio: el servidor
// solo lo reenvía a los que están en la sala.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { RADIO_MAX_B64, RADIO_MAX_MS, type ClientMsg } from '@pp/engine';
import { getSettings } from './settings';

/** Menos que esto se toma como un toque sin querer y no se envía. */
const MIN_MS = 400;

export const radioSupported = () =>
  typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

function pickMime(): string {
  for (const m of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/aac', 'audio/webm']) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      /* sigue */
    }
  }
  return '';
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export type RadioState = 'idle' | 'asking' | 'rec' | 'sending';

/**
 * Grabadora del botón 🎙️. start() al apretar, stop() al soltar (o a los 10 s).
 * onDenied: el navegador no dio permiso para el micrófono.
 */
export function useRadioRecorder(send: (m: ClientMsg) => void, onDenied: () => void) {
  const [state, setState] = useState<RadioState>('idle');
  const [startedAt, setStartedAt] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const held = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    held.current = false;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (rec.current && rec.current.state !== 'inactive') rec.current.stop();
  }, []);

  const start = useCallback(async () => {
    if (held.current || rec.current) return;
    held.current = true;
    setState('asking');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch {
      held.current = false;
      setState('idle');
      onDenied();
      return;
    }
    // soltó el botón antes de que el micrófono estuviera listo
    if (!held.current) {
      stream.getTracks().forEach((tr) => tr.stop());
      setState('idle');
      return;
    }
    const mime = pickMime();
    const r = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24000 });
    const parts: Blob[] = [];
    const t0 = Date.now();
    r.ondataavailable = (e) => e.data.size && parts.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach((tr) => tr.stop()); // se apaga el micrófono (y el aviso del navegador)
      rec.current = null;
      const ms = Math.min(Date.now() - t0, RADIO_MAX_MS);
      if (ms < MIN_MS || !parts.length) {
        setState('idle');
        return;
      }
      setState('sending');
      try {
        const blob = new Blob(parts, { type: r.mimeType || mime || 'audio/webm' });
        const audio = await toBase64(blob);
        if (audio && audio.length <= RADIO_MAX_B64) send({ t: 'radio', audio, mime: blob.type, ms });
      } catch {
        /* no se pudo leer la grabación */
      }
      setState('idle');
    };
    rec.current = r;
    r.start();
    setStartedAt(t0);
    setState('rec');
    timer.current = setTimeout(stop, RADIO_MAX_MS);
  }, [send, stop, onDenied]);

  // al salir de la sala no se queda nada grabando
  useEffect(() => stop, [stop]);

  return { state, startedAt, start, stop };
}

// ---------- lo que se oye ----------

type Clip = { from: string; audio: string; mime: string; ms: number };
let queue: Clip[] = [];
let playing: HTMLAudioElement | null = null;
let onAir: string | null = null;
let accept: (from: string) => boolean = () => true;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

/** Quién se oye (lo decide la sala: silenciados, radio apagada…). */
export function setRadioFilter(fn: (from: string) => boolean) {
  accept = fn;
}

export function receiveRadio(c: Clip) {
  if (!accept(c.from)) return;
  if (queue.length >= 4) return; // no se acumula: el que llega tarde se pierde
  queue.push(c);
  if (!playing) next();
}

function next() {
  const c = queue.shift();
  if (!c) {
    playing = null;
    onAir = null;
    emit();
    return;
  }
  if (!accept(c.from)) return next();
  const a = new Audio(`data:${c.mime};base64,${c.audio}`);
  a.volume = Math.max(0.3, Math.min(1, (getSettings().volume || 0.6) + 0.3));
  playing = a;
  onAir = c.from;
  emit();
  let done = false;
  const end = () => {
    if (done || playing !== a) return; // ya terminó, o la radio se calló mientras tanto
    done = true;
    next();
  };
  a.onended = end;
  a.onerror = end;
  setTimeout(end, c.ms + 1500); // por si el navegador nunca avisa que terminó
  a.play().catch(end);
}

/** Calla la radio ya (al apagarla o al salir de la sala). */
export function hushRadio() {
  queue = [];
  if (playing) {
    playing.onended = null;
    playing.onerror = null;
    playing.pause();
  }
  playing = null;
  onAir = null;
  emit();
}

/** Id de quien está sonando ahora (o null). */
export function useOnAir(): string | null {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => onAir,
    () => null,
  );
}
