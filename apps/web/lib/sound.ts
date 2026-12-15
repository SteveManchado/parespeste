'use client';

import { getSettings } from './settings';

// Sonidos sintetizados con WebAudio: no hay que descargar archivos.
let ctx: AudioContext | null = null;

function ac() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', delay = 0, gain = 0.25, slideTo?: number) {
  const s = getSettings();
  if (!s.sound) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain * s.volume, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0, 0.12),
  select: () => tone(880, 0.07, 'triangle', 0, 0.15),
  pair: () => {
    tone(523, 0.1, 'triangle');
    tone(784, 0.16, 'triangle', 0.08);
  },
  nope: () => tone(180, 0.18, 'square', 0, 0.08, 120),
  steal: () => tone(900, 0.18, 'sawtooth', 0, 0.06, 300),
  stolen: () => tone(300, 0.25, 'sawtooth', 0, 0.06, 900),
  draw: () => {
    tone(400, 0.08, 'sine');
    tone(500, 0.08, 'sine', 0.07);
    tone(600, 0.1, 'sine', 0.14);
  },
  turn: () => {
    tone(660, 0.12, 'triangle');
    tone(990, 0.2, 'triangle', 0.1);
  },
  warn: () => {
    tone(440, 0.12, 'square', 0, 0.08);
    tone(440, 0.12, 'square', 0.18, 0.08);
  },
  tick: () => tone(1200, 0.03, 'square', 0, 0.05),
  /** últimos segundos de tu turno: un pitido por segundo, más agudo cuanto menos queda */
  hurry: (left: number) => {
    const f = 880 + (5 - left) * 110;
    tone(f, 0.09, 'square', 0, 0.09);
    if (left <= 2) tone(f, 0.07, 'square', 0.12, 0.08);
  },
  /** mensaje nuevo en el chat */
  chat: () => {
    tone(988, 0.07, 'sine', 0, 0.16);
    tone(1319, 0.11, 'sine', 0.07, 0.14);
  },
  /** cuenta regresiva 3, 2, 1 */
  count: () => tone(740, 0.12, 'triangle', 0, 0.2),
  dice: () => {
    for (let i = 0; i < 6; i++) tone(300 + Math.random() * 400, 0.04, 'square', i * 0.07, 0.05);
  },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', i * 0.11, 0.2)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', i * 0.16, 0.06)),
  out: () => [659, 880, 1175].forEach((f, i) => tone(f, 0.15, 'triangle', i * 0.08, 0.18)),
};

export function buzz(ms: number | number[] = 30) {
  if (!getSettings().vibration) return;
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(ms);
}
