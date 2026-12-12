'use client';

import { getSettings } from './settings';

// Efectos de partículas ligeros (DOM + CSS, sin librerías). Respetan «menos animaciones».

function calm() {
  if (typeof window === 'undefined') return true;
  return getSettings().reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function layer() {
  let el = document.getElementById('fx-layer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'fx-layer';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
  }
  return el;
}

function originOf(target?: Element | string | null | { x: number; y: number }) {
  if (target && typeof target === 'object' && 'x' in target) return target;
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

/** Estallido de emojis desde un elemento o un punto. */
export function burst(target: Element | string | null | { x: number; y: number }, emojis: string[], count = 14, spread = 1) {
  if (calm()) return;
  const { x, y } = originOf(target);
  const root = layer();
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'fx-p';
    p.textContent = emojis[i % emojis.length];
    const a = Math.random() * Math.PI * 2;
    const d = (60 + Math.random() * 90) * spread;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    p.style.setProperty('--dy', `${Math.sin(a) * d - 40}px`);
    p.style.setProperty('--rot', `${(Math.random() - 0.5) * 540}deg`);
    p.style.setProperty('--s', `${0.7 + Math.random() * 0.8}`);
    p.style.animationDelay = `${Math.random() * 80}ms`;
    root.appendChild(p);
    setTimeout(() => p.remove(), 1400);
  }
}

/** Lluvia de confeti para celebrar. */
export function confetti(count = 70) {
  if (calm()) return;
  const root = layer();
  const colors = ['#4fc4a6', '#ff8a7a', '#ffd36e', '#b7a6f5', '#8fd3ff', '#9bb83a'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'fx-c';
    p.style.left = `${Math.random() * 100}vw`;
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', `${(Math.random() - 0.5) * 160}px`);
    p.style.setProperty('--rot', `${Math.random() * 900}deg`);
    p.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    p.style.animationDelay = `${Math.random() * 400}ms`;
    root.appendChild(p);
    setTimeout(() => p.remove(), 3600);
  }
}
