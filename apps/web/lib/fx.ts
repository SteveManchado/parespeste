'use client';

import { getSettings } from './settings';
import { REACTION_ART } from './art';
import { iconFor } from './icons';

/** Dibujo de la app para una partícula (si no lo hay, queda el emoji). */
function particleArt(e: string): string | null {
  const icon = iconFor(e);
  if (icon) return `/art/icons/${icon}.webp`;
  const r = REACTION_ART[e];
  return r ? `/art/reactions/${r}.webp` : null;
}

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
    const e = emojis[i % emojis.length];
    const art = particleArt(e);
    if (art) {
      const img = document.createElement('img');
      img.src = art;
      img.alt = '';
      img.draggable = false;
      p.appendChild(img);
    } else p.textContent = e;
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

/** Hace un pequeño «salto» en un elemento (p. ej. el cajón al recibir un par). */
export function pulse(target: Element | string | null, cls = 'got') {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 700);
}

/**
 * Las dos cartas del par se juntan en el centro y vuelan juntitas al cajón.
 * Usa copias en la capa de efectos: el servidor decide si el par vale.
 */
export function flyPair(aId: string, bId: string, drawerSel = '.drawer') {
  const els = [aId, bId].map((id) => document.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`));
  const drawer = document.querySelector(drawerSel);
  if (calm() || els.some((e) => !e) || !drawer) {
    burst(drawerSel, ['✨', '🧦', '⭐', '💫'], 16);
    pulse(drawer);
    return;
  }
  const root = layer();
  const rects = els.map((e) => e!.getBoundingClientRect());
  const w = rects[0].width;
  const mx = (rects[0].left + rects[0].width / 2 + rects[1].left + rects[1].width / 2) / 2;
  const my = Math.min(rects[0].top, rects[1].top) + rects[0].height / 2 - 24;
  const d = drawer.getBoundingClientRect();
  const dx = d.left + d.width / 2;
  const dy = d.top + d.height / 2;
  els.forEach((el, i) => {
    const r = rects[i];
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const side = i === 0 ? -1 : 1;
    const clone = el!.cloneNode(true) as HTMLElement;
    clone.classList.remove('selected', 'twin', 'shake', 'fresh', 'dragging', 'targeted', 'offered');
    clone.classList.add('fx-card');
    Object.assign(clone.style, {
      position: 'fixed',
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      margin: '0',
      transform: 'none',
      translate: 'none',
      zIndex: '9999',
    });
    root.appendChild(clone);
    el!.style.visibility = 'hidden';
    setTimeout(() => (el!.style.visibility = ''), 1600); // por si el servidor no lo acepta
    const meet = `translate(${mx + side * w * 0.3 - cx}px, ${my - cy}px) rotate(${side * 9}deg) scale(1.12)`;
    const hug = `translate(${mx + side * w * 0.22 - cx}px, ${my - cy - 6}px) rotate(${side * 5}deg) scale(1.16)`;
    const away = `translate(${dx + side * 6 - cx}px, ${dy - cy}px) rotate(${side * 3}deg) scale(0.22)`;
    const anim = clone.animate(
      [
        { transform: 'none' },
        { transform: meet, offset: 0.35 },
        { transform: hug, offset: 0.55 },
        { transform: away, opacity: 0.85 },
      ],
      { duration: 1000, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' },
    );
    anim.onfinish = () => {
      clone.remove();
      if (i === 0) {
        burst({ x: dx, y: dy }, ['✨', '🧦', '⭐', '💫'], 14);
        pulse(drawer);
      }
    };
  });
}


// ---------- el calcetín robado vuela del cesto del robado al tuyo ----------
let picked: { rect: DOMRect; html: string; at: number } | null = null;

/** Recuerda el dorso que tocaste para robar (al llegar el robo, ese dorso ya no está en la mesa). */
export function notePick(el: Element | null) {
  if (!el) return;
  picked = { rect: el.getBoundingClientRect(), html: el.outerHTML, at: Date.now() };
}

/** El dorso que robaste vuela hasta su sitio en tu cesto y se voltea. */
export function flySteal(cardId: string) {
  const from = picked && Date.now() - picked.at < 4000 ? picked : null;
  picked = null;
  if (calm() || !from) return;
  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>(`.hand [data-id="${CSS.escape(cardId)}"]`);
    if (!target) return;
    const to = target.getBoundingClientRect();
    const box = document.createElement('div');
    box.innerHTML = from.html;
    const clone = box.firstElementChild as HTMLElement | null;
    if (!clone) return;
    clone.classList.remove('targeted', 'offered', 'pickable', 'moving', 'sel');
    Object.assign(clone.style, {
      position: 'fixed',
      left: `${from.rect.left}px`,
      top: `${from.rect.top}px`,
      width: `${from.rect.width}px`,
      height: `${from.rect.height}px`,
      margin: '0',
      transform: 'none',
      zIndex: '9999',
      pointerEvents: 'none',
    });
    layer().appendChild(clone);
    target.style.visibility = 'hidden';
    const dx = to.left + to.width / 2 - (from.rect.left + from.rect.width / 2);
    const dy = to.top + to.height / 2 - (from.rect.top + from.rect.height / 2);
    const k = to.width / Math.max(1, from.rect.width);
    const anim = clone.animate(
      [
        { transform: 'translate(0, 0) scale(1) rotate(0deg)' },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(${(1 + k) / 2 + 0.15}) rotate(-8deg)`, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(0deg)` },
      ],
      { duration: 620, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' },
    );
    const done = () => {
      clone.remove();
      target.style.visibility = '';
    };
    anim.onfinish = done;
    setTimeout(done, 1200);
  });
}
