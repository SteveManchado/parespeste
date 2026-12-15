// Fondos de sala: el anfitrión elige uno (o «Al azar») y todos ven el mismo escenario,
// cada uno en su versión de día o de noche según su tema. Dibujos en public/art/fondos-sala
// (prompts en art-src/PROMPTS-fondos.md; se optimizan con art-src/fondos.py).

import type { CSSProperties } from 'react';
import { SCENE_RANDOM } from '@pp/engine';
import { SCENES_DAY, SCENES_NIGHT } from './artManifest';

export interface SceneInfo {
  key: string;
  name: string;
}

/** Todos los fondos previstos, en el orden del selector. Solo se ofrecen los que ya tienen dibujo. */
export const SCENE_INFO: SceneInfo[] = [
  { key: 'lavanderia', name: 'Lavandería' },
  { key: 'pijamada', name: 'Fuerte de sábanas' },
  { key: 'slime', name: 'Bóveda de slime' },
  { key: 'picnic', name: 'Picnic' },
  { key: 'azotea', name: 'Azotea' },
  { key: 'cabana', name: 'Cabaña' },
  { key: 'playa', name: 'Playa' },
];

export const DEFAULT_SCENE = 'lavanderia';

/** Fondos con dibujo (al menos la versión de día). */
export function availableScenes(): SceneInfo[] {
  const list = SCENE_INFO.filter((s) => SCENES_DAY.has(s.key));
  return list.length ? list : [SCENE_INFO[0]];
}

/** El fondo que toca ver: el elegido o, «Al azar», uno para toda la sala (igual en todos los dispositivos). */
export function resolveScene(setting: string | undefined, code: string): string {
  const list = availableScenes();
  if (setting && setting !== SCENE_RANDOM && list.some((s) => s.key === setting)) return setting;
  let h = 7;
  for (const ch of code) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length].key;
}

const SCENE_KEY = 'pp-scene';

/** El último fondo que elegiste como anfitrión: con él empiezan las salas que creas. */
export function savedScene(): string | undefined {
  try {
    return localStorage.getItem(SCENE_KEY) || undefined;
  } catch {
    return undefined;
  }
}

export function saveScene(key: string) {
  try {
    localStorage.setItem(SCENE_KEY, key);
  } catch {}
}

const url = (key: string, variant: 'dia' | 'noche', sm: boolean) => `url('/art/fondos-sala/${key}-${variant}${sm ? '-sm' : ''}.webp')`;

/** Variables CSS con las dos versiones del fondo (la hoja de estilos elige por tema y tamaño de pantalla). */
export function sceneVars(key: string): CSSProperties {
  const k = SCENES_DAY.has(key) ? key : DEFAULT_SCENE;
  const night = SCENES_NIGHT.has(k) ? 'noche' : 'dia';
  return {
    ['--scene-day' as string]: url(k, 'dia', false),
    ['--scene-day-sm' as string]: url(k, 'dia', true),
    ['--scene-night' as string]: url(k, night, false),
    ['--scene-night-sm' as string]: url(k, night, true),
  };
}

/** Sin dibujo de noche todavía: de noche se oscurece la versión de día. */
export function sceneDim(key: string) {
  const k = SCENES_DAY.has(key) ? key : DEFAULT_SCENE;
  return !SCENES_NIGHT.has(k);
}

/** Atributos para el contenedor `.table`: las dos versiones del fondo y si hay que oscurecerlo de noche. */
export function sceneProps(key: string): { style: CSSProperties; 'data-scene-dim'?: '' } {
  return sceneDim(key) ? { style: sceneVars(key), 'data-scene-dim': '' } : { style: sceneVars(key) };
}
