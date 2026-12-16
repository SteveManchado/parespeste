'use client';

// Avisos del sistema (notificaciones). Solo funcionan con la app abierta: si está a la vista,
// el aviso sale dentro de la app; si está en segundo plano, como notificación del teléfono.

import { getSettings } from './settings';

export const notifySupported = () => typeof window !== 'undefined' && 'Notification' in window;

let reg: ServiceWorkerRegistration | null = null;

/** Registra el service worker de avisos y, con `ask`, pide permiso al navegador. */
export async function setupNotifications(ask = false): Promise<NotificationPermission | 'unsupported'> {
  if (!notifySupported()) return 'unsupported';
  if (!reg && 'serviceWorker' in navigator) {
    try {
      reg = await navigator.serviceWorker.register('/sw.js');
    } catch {
      reg = null;
    }
  }
  if (ask && Notification.permission === 'default') return Notification.requestPermission();
  return Notification.permission;
}

/** Notificación del sistema: solo si los avisos están activos, hay permiso y la app no está a la vista. */
export function systemNotify(title: string, body: string, url = '/', tag?: string) {
  if (!getSettings().notify || !notifySupported() || Notification.permission !== 'granted') return;
  if (document.visibilityState === 'visible') return;
  const opts: NotificationOptions = { body, tag, icon: '/icon-192.png', badge: '/icon-192.png', data: { url } };
  if (reg) {
    void reg.showNotification(title, opts);
    return;
  }
  try {
    const n = new Notification(title, opts);
    n.onclick = () => {
      window.focus();
      window.location.href = url;
    };
  } catch {
    /* en Android sin service worker no se puede */
  }
}
