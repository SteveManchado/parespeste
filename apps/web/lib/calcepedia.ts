// Calcepedia: la enciclopedia de los calcetines del mazo (nombre, rareza y descripción).
// Cada calcetín tiene una versión especial que se desbloquea juntando SPECIAL_AT pares
// suyos o como premio de algunos retos (ver challenges.ts). Se ve en tus cartas.

import { EPIC_SOCKS, LEGEND_SOCKS, PESTE_ID, SOCKS } from '@pp/engine';
import type { Rarity } from './cosmetics';

export interface SockInfo {
  rarity: Rarity;
  desc: string;
}

export const SOCK_INFO: Record<string, SockInfo> = {
  fresita: { rarity: 'comun', desc: 'Dulce, roja y con semillitas que pican' },
  aguacate: { rarity: 'comun', desc: 'Verde por fuera, cremoso por dentro' },
  gatito: { rarity: 'comun', desc: 'Ronronea si lo dejas en la secadora' },
  pizza: { rarity: 'comun', desc: 'Huele a queso, pero en el buen sentido' },
  estrellado: { rarity: 'raro', desc: 'Brilla cuando apagas la luz' },
  arcoiris: { rarity: 'raro', desc: 'Sale después de cada lavado con lluvia' },
  abuelo: { rarity: 'raro', desc: 'Tejido a mano hace cuarenta inviernos' },
  futbolero: { rarity: 'comun', desc: 'Nunca falta a un partido del domingo' },
  navideno: { rarity: 'raro', desc: 'Llega cada diciembre y nunca se va' },
  calabaza: { rarity: 'raro', desc: 'Truco o calcetín' },
  dino: { rarity: 'comun', desc: 'Extinto en todos los cajones menos en el tuyo' },
  corazones: { rarity: 'comun', desc: 'Siempre encuentra a su media naranja' },
  cohete: { rarity: 'epico', desc: 'Despega en cada centrifugado' },
  pinguino: { rarity: 'comun', desc: 'Prefiere el agua fría' },
  lunes: { rarity: 'comun', desc: 'Nadie lo quiere, pero siempre vuelve' },
  rana: { rarity: 'comun', desc: 'Salta del cesto cuando no miras' },
  pina: { rarity: 'raro', desc: 'Dulce, ácido y un poco espinoso' },
  fantasma: { rarity: 'epico', desc: 'El calcetín que se pierde en cada lavado' },
  pulpo: { rarity: 'epico', desc: 'Ocho brazos y ni un solo par' },
  hongo: { rarity: 'raro', desc: 'Crece en los rincones más húmedos' },
  taco: { rarity: 'comun', desc: 'Viene doblado de fábrica' },
  gamer: { rarity: 'epico', desc: 'Lleva puesto 72 horas seguidas' },
  unicornio: { rarity: 'legendario', desc: 'Dicen que existe, pocos lo han visto' },
  abeja: { rarity: 'raro', desc: 'Trabaja todo el día por su pareja' },
  sandia: { rarity: 'comun', desc: 'Fresco para los días de calor' },
  panda: { rarity: 'raro', desc: 'Blanco y negro, nunca se decide' },
  rock: { rarity: 'epico', desc: 'Desafinado, pero con mucha actitud' },
  donut: { rarity: 'comun', desc: 'Tiene un agujero, y le queda bien' },
  nube: { rarity: 'raro', desc: 'Tan suave que flota' },
  tortuga: { rarity: 'comun', desc: 'Llega tarde, pero siempre llega' },
  cactus: { rarity: 'raro', desc: 'No lo abraces' },
  // épicas: salen en el mazo, pero menos
  dragon: { rarity: 'epico', desc: 'Calienta el cajón cuando estornuda' },
  astronauta: { rarity: 'epico', desc: 'Flota en el cesto sin gravedad' },
  sirena: { rarity: 'epico', desc: 'Solo se lava con agua salada' },
  robot: { rarity: 'epico', desc: 'Se dobla solo, pero hace ruido' },
  ninja: { rarity: 'epico', desc: 'Desaparece antes de que lo busques' },
  volcan: { rarity: 'epico', desc: 'Sale de la secadora echando humo' },
  galaxia: { rarity: 'epico', desc: 'Hay un universo entero en el talón' },
  pirata: { rarity: 'epico', desc: 'Esconde un tesoro en la punta' },
  mago: { rarity: 'epico', desc: 'Hace aparecer a su pareja… a veces' },
  // legendarias: se ganan con retos
  corona: { rarity: 'legendario', desc: 'Solo para la realeza de la lavandería' },
  medalla: { rarity: 'legendario', desc: 'Brilla más que el primer puesto' },
  fenix: { rarity: 'legendario', desc: 'Renace de cada centrifugado' },
  reloj: { rarity: 'legendario', desc: 'Cuenta los días que no faltas' },
  libro: { rarity: 'legendario', desc: 'Lleva escritos todos los calcetines que conoces' },
  diamante: { rarity: 'legendario', desc: 'Duro como tus pares guardados' },
  'arcoiris-cosmico': { rarity: 'legendario', desc: 'Un arcoíris que llega hasta las estrellas' },
  perdido: { rarity: 'legendario', desc: 'Lo buscaste en cada lavado… y aquí estaba' },
  [PESTE_ID]: { rarity: 'legendario', desc: 'Nadie la quiere: quien se queda con ella al final, pierde' },
};

/** Los calcetines del mazo que se coleccionan (La Peste no cuenta: no se guarda en pares). */
export const COLLECTIBLE = [...SOCKS, ...EPIC_SOCKS].map((s) => s.id);
/** Las legendarias: se ganan con retos y no cuentan para «registrarlos todos». */
export const LEGENDS = LEGEND_SOCKS.map((s) => s.id);
/** Las que tienen dibujo especial propio (public/art/socks-especial). */
export const SPECIAL_ART = new Set(SOCKS.map((s) => s.id));

export const sockInfo = (id: string): SockInfo => SOCK_INFO[id] ?? { rarity: 'comun', desc: '' };

/** Niveles de dificultad de las medias especiales: pares de ese calcetín que hay que guardar. */
export const SPECIAL_TIERS = [10, 20, 50, 100, 200] as const;
const SPECIAL_BY_RARITY: Record<Rarity, number> = { comun: 10, raro: 20, epico: 50, legendario: 100 };
/** Las más vistosas cuestan más que su rareza. */
const SPECIAL_HARD: Record<string, number> = {
  dragon: 100,
  galaxia: 100,
  sirena: 100,
  astronauta: 100,
  mago: 100,
  fantasma: 100,
  unicornio: 200,
  corona: 200,
  diamante: 200,
  'arcoiris-cosmico': 200,
  perdido: 200,
};
/** Cuántos pares de este calcetín desbloquean su media especial. */
export const specialAt = (id: string): number => SPECIAL_HARD[id] ?? SPECIAL_BY_RARITY[sockInfo(id).rarity];
/** Nivel de dificultad (1 a 5) de la media especial. */
export const specialTier = (id: string): number => SPECIAL_TIERS.indexOf(specialAt(id) as (typeof SPECIAL_TIERS)[number]) + 1;
