'use client';

// Narrador: lee en voz alta lo que pasa en la partida con la voz que traiga el dispositivo
// (speechSynthesis existe en Chrome, Safari/iOS, Android, Edge y Firefox). No se fija
// ninguna voz concreta: se elige la que exista para el idioma del juego, y si no hay
// ninguna, el navegador usa la suya por defecto con ese idioma.

import { useSyncExternalStore } from 'react';
import { getSettings } from './settings';
import { resolveLang, type Lang } from './i18n';

const LOCALE: Record<Lang, string> = { es: 'es-ES', en: 'en-US', fr: 'fr-FR', pt: 'pt-BR', it: 'it-IT', de: 'de-DE' };

export const voiceSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

/** La mejor voz disponible para el idioma (local antes que en red: responde al instante y funciona sin internet). */
function pickVoice(lang: Lang): SpeechSynthesisVoice | null {
  const all = window.speechSynthesis.getVoices();
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase();
  const exact = LOCALE[lang].toLowerCase();
  const same = all.filter((v) => norm(v).startsWith(lang));
  if (!same.length) return null;
  const score = (v: SpeechSynthesisVoice) => (norm(v) === exact ? 4 : 0) + (v.localService ? 2 : 0) + (v.default ? 1 : 0);
  return [...same].sort((a, b) => score(b) - score(a))[0];
}

/** Quita lo que no se lee bien: emojis, negritas de **markdown** y espacios de más. */
export function speakable(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}️‍]/gu, '')
    .replace(/[«»]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?…:])/g, '$1')
    .trim();
}

let unlocked = false;
/** iOS y algunos Android solo dejan hablar después de un toque: se «despierta» la voz con el primero. */
export function unlockVoice() {
  if (unlocked || !voiceSupported()) return;
  unlocked = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {
    /* nada */
  }
}

let last = { text: '', at: 0 };

/**
 * Dice una frase si el narrador está activado.
 * urgent: corta lo que se esté diciendo (p. ej. «¡Te toca!»); si no, se pone en cola,
 * pero nunca se acumulan más de dos frases: el narrador no se queda atrás de la partida.
 */
export function say(text: string, opts: { urgent?: boolean; force?: boolean } = {}) {
  const s = getSettings();
  if ((!s.voice && !opts.force) || !voiceSupported()) return;
  const line = speakable(text);
  if (!line) return;
  const now = Date.now();
  if (line === last.text && now - last.at < 4000) return; // la misma frase dos veces seguidas
  last = { text: line, at: now };
  const synth = window.speechSynthesis;
  if (opts.urgent || synth.pending) synth.cancel();
  const lang = resolveLang(s.lang);
  const u = new SpeechSynthesisUtterance(line);
  u.lang = LOCALE[lang];
  const v = pickVoice(lang);
  if (v) u.voice = v;
  u.rate = 1.05;
  u.volume = Math.max(0.2, Math.min(1, s.volume || 0.6));
  u.onstart = () => setSpeaking(true);
  u.onend = u.onerror = () => setSpeaking(synth.speaking || synth.pending);
  synth.speak(u);
}

/** Calla al narrador ya (lo que dice y lo que tenía en cola). */
export function hush() {
  if (!voiceSupported()) return;
  window.speechSynthesis.cancel();
  setSpeaking(false);
}

// ¿está hablando ahora? (para mostrar «Detener» mientras habla)
let speaking = false;
const subs = new Set<() => void>();
function setSpeaking(v: boolean) {
  if (v === speaking) return;
  speaking = v;
  subs.forEach((f) => f());
}
export function useSpeaking(): boolean {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => speaking,
    () => false,
  );
}

if (voiceSupported()) {
  // algunas plataformas cargan la lista de voces tarde; se pide una vez para tenerla lista
  window.speechSynthesis.getVoices();
  window.addEventListener('pointerdown', unlockVoice, { once: true, capture: true });
}
