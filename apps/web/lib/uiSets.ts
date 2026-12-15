/**
 * Sets de interfaz: cambian el arte de la mesa (barra, placas, cesto, lavadora…) y la paleta
 * de toda la app. «standard» es el de siempre; los de temporada se activan solos en su fecha.
 *
 * Cómo se añade uno (ver art-src/PROMPTS-sets.md):
 *  1. Las piezas van en public/art/sets/<id>/day/ y, si tiene versión nocturna, en …/night/
 *     con los mismos nombres que public/art/partida (barra, tela, plate, plate-turn, plate-off,
 *     badge, tendedero, tendedero-corto, cesto, forro, dock, panel, washer, washer-spin,
 *     washer-open). Los marcos son cuadrados con los adornos en las esquinas (ver
 *     art-src/PROMPTS-fase-E.md) y se cortan con art-src/fase_e.py.
 *  2. En app/sets.css, un bloque [data-set='<id>'] que apunte las variables --art-* a esas
 *     piezas y cambie la paleta (y otro [data-set='<id>'][data-theme='night'] para la noche).
 *  3. Una entrada aquí con su ventana de fechas.
 * El atributo data-set lo pone el script de layout.tsx antes de pintar (sin parpadeo).
 */
export interface UiSet {
  id: string;
  /** Nombre que se muestra (clave de i18n) */
  name: string;
  /** Fechas en que se activa solo, «MM-DD» (si `to` es menor que `from`, cruza el año) */
  from?: string;
  to?: string;
}

export const UI_SETS: UiSet[] = [{ id: 'standard', name: 'Standard' }];

/** Elige el set: el que el jugador fijó en Ajustes, si existe; si no, el de la fecha; si no, standard. */
export function pickUiSet(sets: { id: string; from?: string; to?: string }[], pref: string | undefined, now: Date): string {
  if (pref && pref !== 'auto' && sets.some((x) => x.id === pref)) return pref;
  const md = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (const x of sets) {
    if (!x.from || !x.to) continue;
    const inside = x.from <= x.to ? md >= x.from && md <= x.to : md >= x.from || md <= x.to;
    if (inside) return x.id;
  }
  return 'standard';
}

/** El mismo cálculo como texto, para el script que corre en <head> antes de pintar. */
export const UI_SET_SCRIPT = `var sets=${JSON.stringify(UI_SETS.map(({ id, from, to }) => ({ id, from, to })))};document.documentElement.dataset.set=(${pickUiSet.toString()})(sets,s.uiSet,new Date());`;
