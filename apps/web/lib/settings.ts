'use client';

import { useSyncExternalStore } from 'react';
import type { Layout } from '@pp/engine';
import type { Lang } from './i18n';

export interface ClientSettings {
  sound: boolean;
  volume: number;
  vibration: boolean;
  reducedMotion: boolean;
  showNames: boolean;
  bigCards: boolean;
  chatOn: boolean;
  layout: Layout;
  /** Tapar tus calcetines (se ven al mantenerlos pulsados o al pasar el ratón). */
  cover: boolean;
  /** Al tocar un calcetín, la pareja que tienes brilla. */
  pairHelp: boolean;
  /** «Auto»: cuando puedes juntar, tus pares se guardan solos. */
  autoPairs: boolean;
  /** Idioma: 'auto' usa el del navegador. */
  lang: 'auto' | Lang;
  /** Tema: día, noche o el del sistema. */
  theme: 'auto' | 'day' | 'night';
  /** Narrador: lee en voz alta lo que pasa y lo que te toca hacer. */
  voice: boolean;
  /** Set de interfaz: 'auto' usa el de temporada si hay uno activo (lib/uiSets). */
  uiSet: string;
  /** Avisos con la app abierta (y notificaciones del teléfono si está en segundo plano). */
  notify: boolean;
  notifyRooms: boolean;
  notifyFriends: boolean;
  notifyVisits: boolean;
  /** mensajes, invitaciones y solicitudes de amistad como notificación del teléfono */
  notifyMessages: boolean;
}

export const DEFAULT_CLIENT_SETTINGS: ClientSettings = {
  sound: true,
  volume: 0.6,
  vibration: true,
  reducedMotion: false,
  showNames: true,
  bigCards: false,
  chatOn: true,
  layout: 'fila',
  cover: false,
  pairHelp: true,
  autoPairs: false,
  lang: 'auto',
  theme: 'auto',
  voice: false,
  uiSet: 'auto',
  notify: false,
  notifyRooms: true,
  notifyFriends: true,
  notifyVisits: true,
  notifyMessages: true,
};

const KEY = 'pp_settings_v1';
let cache: ClientSettings | null = null;
const listeners = new Set<() => void>();

function load(): ClientSettings {
  if (cache) return cache;
  if (typeof window === 'undefined') return DEFAULT_CLIENT_SETTINGS;
  try {
    cache = { ...DEFAULT_CLIENT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    cache = { ...DEFAULT_CLIENT_SETTINGS };
  }
  return cache!;
}

export function getSettings() {
  return load();
}

export function setSettings(patch: Partial<ClientSettings>) {
  cache = { ...load(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* nada */
  }
  listeners.forEach((l) => l());
}

export function subscribeSettings(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useSettings(): ClientSettings {
  return useSyncExternalStore(
    subscribeSettings,
    () => load(),
    () => DEFAULT_CLIENT_SETTINGS,
  );
}
