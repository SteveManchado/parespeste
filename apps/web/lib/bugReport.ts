'use client';

/**
 * Reportes de fallos: se guarda un rastro de lo último que pasó (toques, mensajes con el
 * servidor, errores) y, al reportar, se envía todo junto con el dispositivo, la cuenta y la
 * partida tal como la veía el jugador. Se guarda en Supabase (tabla bug_reports), que no
 * deja leer nada desde la app: el jugador nunca ve este registro.
 */

import type { PublicView } from '@pp/engine';
import { supa } from './auth';
import { getProfile, levelOf } from './profile';
import { getSettings } from './settings';

type Entry = { at: number; kind: string; detail: string };

const MAX_TRAIL = 120;
const trail: Entry[] = [];
let installed = false;
let lastView: PublicView | null = null;
let lastRoom: string | null = null;
let lastViewAt = 0;
let roomReporter: ((id: string) => void) | null = null;

/** La sala abierta deja aquí cómo pedirle al servidor que adjunte la partida completa. */
export function setRoomReporter(fn: ((id: string) => void) | null) {
  roomReporter = fn;
}

/** Anota algo en el rastro (lo que se envía o recibe del servidor, cambios de pantalla…). */
export function trace(kind: string, detail: unknown = '') {
  const text = typeof detail === 'string' ? detail : safeJson(detail, 400);
  trail.push({ at: Date.now(), kind, detail: text.slice(0, 400) });
  if (trail.length > MAX_TRAIL) trail.splice(0, trail.length - MAX_TRAIL);
}

/** La sala y la partida que el jugador está viendo ahora mismo. */
export function noteRoom(code: string | null, view: PublicView | null) {
  lastRoom = code;
  lastView = view;
  lastViewAt = Date.now();
}

function safeJson(v: unknown, max = 100000) {
  try {
    const s = JSON.stringify(v);
    return s.length > max ? `${s.slice(0, max)}…` : s;
  } catch {
    return String(v);
  }
}

/** Describe el elemento tocado sin guardar textos largos. */
function describe(el: Element | null): string {
  if (!(el instanceof Element)) return '?'; // p. ej. un evento lanzado sobre document
  const target = el.closest('button, a, [role="button"], [role="switch"], [data-id], input, select, label') ?? el;
  const tag = target.tagName.toLowerCase();
  const cls = String((target as HTMLElement).className || '')
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join('.');
  const id = target.getAttribute('data-id');
  const text = (target.getAttribute('aria-label') || (target as HTMLElement).innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  return `${tag}${cls ? `.${cls}` : ''}${id ? `[${id}]` : ''}${text ? ` "${text}"` : ''}`;
}

/** Se llama una vez al arrancar la app: escucha toques, teclas y errores. */
export function installBugTrail() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  document.addEventListener('pointerdown', (e) => trace('tap', `${describe(e.target as Element)} @${Math.round(e.clientX)},${Math.round(e.clientY)} ${e.pointerType}`), true);
  document.addEventListener('keydown', (e) => {
    if (['Enter', 'Escape', ' ', 'Tab'].includes(e.key)) trace('key', `${e.key} en ${describe(e.target as Element)}`);
  }, true);
  window.addEventListener('error', (e) => trace('error', `${e.message} @ ${e.filename}:${e.lineno}:${e.colno}`));
  window.addEventListener('unhandledrejection', (e) => trace('error', `promesa: ${String((e.reason as Error)?.stack ?? e.reason)}`));
  window.addEventListener('resize', () => trace('resize', `${innerWidth}x${innerHeight}`));
  window.addEventListener('online', () => trace('net', 'online'));
  window.addEventListener('offline', () => trace('net', 'offline'));
  document.addEventListener('visibilitychange', () => trace('visible', document.visibilityState));
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    trace('console.error', args.map((a) => (a instanceof Error ? a.stack ?? a.message : typeof a === 'string' ? a : safeJson(a, 300))).join(' '));
    origError(...args);
  };
  trace('start', location.pathname);
}

function device() {
  const s = window.screen;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { effectiveType?: string; downlink?: number } };
  return {
    viewport: `${innerWidth}x${innerHeight}`,
    visualViewport: window.visualViewport ? `${Math.round(visualViewport!.width)}x${Math.round(visualViewport!.height)}@${visualViewport!.scale}` : null,
    screen: `${s.width}x${s.height}`,
    availScreen: `${s.availWidth}x${s.availHeight}`,
    dpr: devicePixelRatio,
    orientation: s.orientation?.type ?? null,
    touch: navigator.maxTouchPoints,
    pointer: matchMedia('(pointer: coarse)').matches ? 'coarse' : 'fine',
    standalone: matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches,
    fullscreen: !!document.fullscreenElement,
    scroll: { x: Math.round(scrollX), y: Math.round(scrollY), docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight },
    ua: navigator.userAgent,
    platform: navigator.platform,
    languages: navigator.languages,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    memory: nav.deviceMemory ?? null,
    cores: navigator.hardwareConcurrency ?? null,
    net: nav.connection ? { type: nav.connection.effectiveType, down: nav.connection.downlink } : null,
    online: navigator.onLine,
    theme: document.documentElement.dataset.theme,
    lang: document.documentElement.lang,
  };
}

/**
 * Envía el reporte. Devuelve el id (para pedirle al servidor de la sala que adjunte la
 * partida completa con el mismo id) o null si no se pudo guardar.
 */
export async function sendBugReport(message: string): Promise<string | null> {
  const sb = supa();
  if (!sb) return null;
  const id = crypto.randomUUID();
  const p = getProfile();
  const session = (await sb.auth.getSession().catch(() => null))?.data.session ?? null;
  const data = {
    build: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? 'local',
    url: location.href,
    at: new Date().toISOString(),
    device: device(),
    user: {
      account: session?.user.id ?? null,
      name: p.name,
      level: levelOf(p.xp).level,
      xp: p.xp,
      pelusas: p.pelusas,
      equipped: p.equipped,
      stats: p.stats,
      owned: p.owned.length,
      createdAt: p.createdAt,
    },
    settings: getSettings(),
    room: lastRoom,
    viewAgeMs: lastView ? Date.now() - lastViewAt : null,
    view: lastView,
    trail,
  };
  const { data: ok, error } = await sb.rpc('report_bug', {
    rid: id,
    src: 'client',
    room_code: lastRoom ?? '',
    msg: message.slice(0, 2000),
    // si es enorme, se quita lo más pesado (la partida) antes que el rastro
    payload: JSON.stringify(data).length > 280000 ? { ...data, view: 'demasiado grande' } : data,
  });
  if (error || ok === false) return null;
  roomReporter?.(id);
  return id;
}
