// Calcepedia: la enciclopedia de los calcetines del mazo (nombre, rareza y descripción).
// Cada calcetín tiene una versión especial que se desbloquea juntando SPECIAL_AT pares
// suyos o como premio de algunos retos (ver challenges.ts). Se ve en tus cartas.

import { PESTE_ID, SOCKS } from '@pp/engine';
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
  [PESTE_ID]: { rarity: 'legendario', desc: 'Nadie la quiere: quien se queda con ella al final, pierde' },
};

/** Los calcetines que se coleccionan (La Peste no cuenta: no se guarda en pares). */
export const COLLECTIBLE = SOCKS.map((s) => s.id);

export const sockInfo = (id: string): SockInfo => SOCK_INFO[id] ?? { rarity: 'comun', desc: '' };
