'use client';

import { useEffect, useState } from 'react';

type Orient = 'portrait' | 'landscape';

const current = (): Orient => {
  const type = typeof screen !== 'undefined' ? screen.orientation?.type : undefined;
  if (type) return type.startsWith('landscape') ? 'landscape' : 'portrait';
  return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
};

/** ¿Es un dispositivo táctil (celular o tableta)? Solo ahí tiene sentido girar. */
export function useTouchDevice(): boolean {
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia('(pointer: coarse)').matches), []);
  return touch;
}

/**
 * Gira la pantalla a la otra orientación. Los navegadores solo dejan fijar la orientación
 * en pantalla completa (Android); si no se puede (iPhone, por ejemplo), devuelve false
 * para que la página pida girar el teléfono a mano.
 */
export async function flipOrientation(): Promise<boolean> {
  const target: Orient = current() === 'landscape' ? 'portrait' : 'landscape';
  const o = screen.orientation as ScreenOrientation & { lock?: (o: Orient) => Promise<void> };
  if (!o?.lock) return false;
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    }
    await o.lock(target);
    return true;
  } catch {
    // si entramos a pantalla completa solo para girar y no funcionó, salimos
    if (document.fullscreenElement && target === 'landscape') document.exitFullscreen().catch(() => {});
    return false;
  }
}
