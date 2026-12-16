'use client';

import { CardBack } from './bits';

/** Cuántas partículas lleva cada efecto (pocas: van encima de la mesa en plena partida). */
const COUNT: Record<string, number> = {
  burbujas: 12,
  destellos: 14,
  corazones: 10,
  nieve: 16,
  brasas: 14,
  estrellas: 6,
  arcoiris: 0,
  peste: 9,
  confeti: 18,
  dorado: 14,
  hojas: 12,
  lluvia: 18,
  plumas: 9,
  luciernagas: 12,
  pixeles: 16,
  musica: 10,
  petalos: 14,
  ondas: 4,
  matrix: 14,
  'fuego-azul': 16,
  mariposas: 7,
  diamantes: 12,
  humo: 9,
  galaxia: 16,
  rayos: 4,
  calcetines: 10,
  prisma: 8,
  llama: 14,
};

/** Números «al azar» fijos por índice (así no cambian en cada render). */
const r = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Capa de partículas de un efecto de cartas. Va dentro de un contenedor con posición. */
export function BackFx({ fx }: { fx?: string | null }) {
  if (!fx || fx === 'ninguno' || !(fx in COUNT)) return null;
  const n = COUNT[fx];
  return (
    <span className={`back-fx fx-${fx}`} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={{
            ['--x' as string]: `${Math.round(r(i, 1) * 100)}%`,
            ['--y' as string]: `${Math.round(r(i, 2) * 100)}%`,
            ['--s' as string]: (0.6 + r(i, 3) * 0.8).toFixed(2),
            ['--d' as string]: `${(-r(i, 4) * 6).toFixed(2)}s`,
            ['--t' as string]: `${(3 + r(i, 5) * 3).toFixed(2)}s`,
            ['--h' as string]: Math.round(r(i, 6) * 360),
          }}
        />
      ))}
    </span>
  );
}

/** Un dorso con su efecto (para la tienda y el armario). */
export function FxBack({ back, fx, width }: { back: string; fx?: string | null; width?: string }) {
  const w = width ? { ['--card-w' as string]: width } : undefined;
  return (
    <span className={`fx-stage fx-on-${fx ?? 'ninguno'}`} style={w}>
      <CardBack back={back} style={w} />
      <BackFx fx={fx} />
    </span>
  );
}
