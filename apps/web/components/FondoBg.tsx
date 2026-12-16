import { DARK_FONDOS } from '@/lib/cosmetics';

/** Clave del fondo («fondo:papel» → «papel»); null si no tiene o es el de siempre. */
export function fondoKey(fondo: string | null | undefined): string | null {
  const k = fondo ? (fondo.includes(':') ? fondo.split(':')[1] : fondo) : null;
  return k && k !== 'crema' ? k : null;
}

/** Clases para una fila con el fondo de tarjeta de alguien (letra clara u oscura según el fondo). */
export function fondoRowClass(fondo: string | null | undefined): string {
  const k = fondoKey(fondo);
  return k ? `fondo-row ${DARK_FONDOS.has(k) ? 'fondo-dark' : 'fondo-light'}` : '';
}

/**
 * El fondo de tarjeta de perfil detrás de una fila (amigos, ranking…), como en la vista previa de la tienda.
 * Va como capa aparte para no pelear con el fondo propio de la fila; la fila lleva `fondoRowClass`.
 */
export function FondoBg({ fondo }: { fondo: string | null | undefined }) {
  const k = fondoKey(fondo);
  return k ? <span className={`fondo-bg fondo-${k}`} aria-hidden /> : null;
}
