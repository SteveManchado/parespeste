'use client';

import { Fragment, useSyncExternalStore, type ReactNode } from 'react';
import { getSettings, subscribeSettings, type ClientSettings } from './settings';
import { ico } from './icons';
import { EN } from './i18n/en';
import { FR } from './i18n/fr';
import { PT } from './i18n/pt';
import { IT } from './i18n/it';
import { DE } from './i18n/de';

// Traducciones al estilo «gettext»: la clave es el texto en español.
// Si falta una traducción se muestra el español, así nunca queda un hueco.

export type Lang = 'es' | 'en' | 'fr' | 'pt' | 'it' | 'de';
export const LANGS: { id: Lang; label: string; flag: string }[] = [
  { id: 'es', label: 'Español', flag: '🇪🇸' },
  { id: 'en', label: 'English', flag: '🇬🇧' },
  { id: 'pt', label: 'Português', flag: '🇧🇷' },
  { id: 'fr', label: 'Français', flag: '🇫🇷' },
  { id: 'it', label: 'Italiano', flag: '🇮🇹' },
  { id: 'de', label: 'Deutsch', flag: '🇩🇪' },
];

const DICTS: Record<Lang, Record<string, string>> = { es: {}, en: EN, fr: FR, pt: PT, it: IT, de: DE };
const isLang = (l: string): l is Lang => Object.prototype.hasOwnProperty.call(DICTS, l);

export function resolveLang(pref: ClientSettings['lang']): Lang {
  if (pref !== 'auto' && isLang(pref)) return pref;
  // En el servidor siempre español (Node también tiene `navigator`, en inglés):
  // así el HTML inicial coincide con la primera pintura del navegador.
  if (typeof window === 'undefined') return 'es';
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language ?? 'es'];
  for (const l of prefs) {
    const code = (l || '').slice(0, 2).toLowerCase();
    if (isLang(code)) return code;
  }
  return 'es';
}

export type Vars = Record<string, string | number | null | undefined>;

export function translate(lang: Lang, text: string, vars?: Vars): string {
  let out = DICTS[lang][text] ?? text;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined || vars[k] === null ? m : String(vars[k])));
  return out;
}

/** Traduce fuera de React (usa el idioma guardado). */
export function tr(text: string, vars?: Vars) {
  return translate(resolveLang(getSettings().lang), text, vars);
}

export type T = (text: string, vars?: Vars) => string;

/** Idioma actual. Al hidratar usa español (como el servidor) y luego cambia al del jugador. */
export function useLang(): Lang {
  return useSyncExternalStore(
    subscribeSettings,
    () => resolveLang(getSettings().lang),
    () => 'es',
  );
}

/** Hook: devuelve `t()` y se vuelve a pintar al cambiar el idioma. */
export function useT(): T & { lang: Lang } {
  const lang = useLang();
  const t = ((text: string, vars?: Vars) => translate(lang, text, vars)) as T & { lang: Lang };
  t.lang = lang;
  return t;
}

/** Pinta **negritas** dentro de un texto traducido (y los emojis conocidos como iconos ilustrados). */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <b key={i}>{ico(p)}</b> : <Fragment key={i}>{ico(p)}</Fragment>))}
    </>
  );
}

/** Atajo: <Tx t={t} k="texto con **negrita**" v={{...}} /> */
export function Tx({ t, k, v }: { t: T; k: string; v?: Vars }): ReactNode {
  return <Rich text={t(k, v)} />;
}

// ---------- textos que llegan del servidor ----------
const SERVER_PATTERNS: [RegExp, string, string[]][] = [
  [/^(.+) llegó a la lavandería\.?$/, '{name} llegó a la lavandería', ['name']],
  [/^(.+) salió de la sala\.?$/, '{name} salió de la sala', ['name']],
  [/^¡Ronda (\d+)! A buscar pares…$/, '¡Ronda {n}! A buscar pares…', ['n']],
  [/^(.+) se fue\.?$/, '{name} se fue', ['name']],
  [/^(.+) quiere jugar$/, '{name} quiere jugar', ['name']],
  [/^⏸️ (.+) pausó el juego$/, '⏸️ {name} pausó el juego', ['name']],
  [/^👑 (.+) ahora es el anfitrión$/, '👑 {name} ahora es el anfitrión', ['name']],
];

/** Traduce mensajes del servidor (errores y avisos del chat), que vienen en español. */
export function trServer(t: T, text: string): string {
  // sin punto final (los servidores antiguos aún lo envían)
  text = text.replace(/(?<!\.)\.$/, '');
  for (const [re, key, names] of SERVER_PATTERNS) {
    const m = text.match(re);
    if (m) return t(key, Object.fromEntries(names.map((n, i) => [n, m[i + 1]])));
  }
  return t(text);
}
