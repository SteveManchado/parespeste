'use client';

// Formas propias («Mis formas»): guardas cómo acomodaste tus calcetines en «Libre» y la vuelves a usar
// en cualquier partida, tengas los calcetines que tengas. Idea de la comunidad (ver /ideas).
//
// Lo que se guarda es la forma, no los calcetines: los puntos (x, y entre 0 y 1 dentro del campo y el
// giro) puestos en orden de camino. Para usarla con otra cantidad de calcetines se reparten a lo largo
// de ese camino y se separan lo justo para que cada uno se vea (la misma regla de «Libre»).
import { FIELD_RATIO, MIN_SHOWN, cardH, cardW, clampSpot, placeFree, shownPart, type Spot } from './field';
import { getProfile, updateProfile, type SavedShape } from './profile';

export const MAX_SHAPES = 6;
/** Con menos calcetines no hay forma que guardar. */
export const MIN_SHAPE_CARDS = 3;

/** Pone los puntos en orden de camino: empieza por el de más a la izquierda y va al más cercano.
 *  Así, al repartir menos o más calcetines, la forma se recorre de punta a punta sin saltos. */
function pathOrder(spots: Spot[]): Spot[] {
  const H = 1 / FIELD_RATIO;
  const left = [...spots];
  left.sort((a, b) => a.x - b.x || a.y - b.y);
  const out = [left.shift()!];
  while (left.length) {
    const last = out[out.length - 1];
    let best = 0;
    let bestD = Infinity;
    left.forEach((s, i) => {
      const d = Math.hypot(s.x - last.x, (s.y - last.y) * H);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    out.push(left.splice(best, 1)[0]);
  }
  return out;
}

/** Reparte `n` calcetines a lo largo del camino de la forma, a distancias iguales (no por número de punto:
 *  si dos puntos estaban juntos y otros lejos, se respeta). */
function alongPath(pts: Spot[], n: number): Spot[] {
  const H = 1 / FIELD_RATIO;
  if (pts.length === 1) return Array.from({ length: n }, () => pts[0]);
  const dist = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, (b.y - a.y) * H);
  let seg = pts.slice(1).map((b, i) => dist(pts[i], b));
  // forma cerrada (círculo, cuadrado…): el último punto queda cerca del primero, así que el camino
  // vuelve al inicio y los calcetines se reparten por toda la vuelta
  const back = dist(pts[pts.length - 1], pts[0]);
  const closed = pts.length >= 4 && back <= Math.max(...seg) * 1.5;
  if (closed) {
    pts = [...pts, pts[0]];
    seg = [...seg, back];
  }
  const total = seg.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, i) => {
    let d = total * (closed ? i / n : n === 1 ? 0.5 : i / (n - 1));
    let k = 0;
    while (k < seg.length - 1 && d > seg[k]) d -= seg[k++];
    const f = seg[k] ? Math.min(1, d / seg[k]) : 0;
    const a = pts[k];
    const b = pts[k + 1];
    // el giro por el camino más corto (de 170° a −170° son 20°, no 340°)
    const dr = ((((b.r - a.r) % 360) + 540) % 360) - 180;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, r: Math.round(a.r + dr * f) };
  });
}

/** Agranda la forma desde su centro (`k` veces) y la mueve para que quepa entera en el campo. Devuelve
 *  null si con ese tamaño ya no cabe (no se aplasta contra el borde: así la forma no se deforma). */
function scaled(spots: Spot[], k: number, n: number): Spot[] | null {
  const hw = cardW(n) / 2 + 0.01;
  const hh = cardH(n) / 2 + 0.01;
  const cx = spots.reduce((a, s) => a + s.x, 0) / spots.length;
  const cy = spots.reduce((a, s) => a + s.y, 0) / spots.length;
  const out = spots.map((s) => ({ x: cx + (s.x - cx) * k, y: cy + (s.y - cy) * k, r: s.r }));
  const xs = out.map((s) => s.x);
  const ys = out.map((s) => s.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  if (x1 - x0 > 1 - 2 * hw + 1e-9 || y1 - y0 > 1 - 2 * hh + 1e-9) return null;
  const dx = x0 < hw ? hw - x0 : x1 > 1 - hw ? 1 - hw - x1 : 0;
  const dy = y0 < hh ? hh - y0 : y1 > 1 - hh ? 1 - hh - y1 : 0;
  return out.map((s) => ({ x: s.x + dx, y: s.y + dy, r: s.r }));
}

const allShown = (spots: Spot[], n: number) => spots.every((_, i) => shownPart(spots, n, i) >= MIN_SHOWN);

/** La forma para `n` calcetines: repartidos por su camino y, si no caben a la vista (en «Libre» cada uno
 *  tiene que verse), la forma se agranda desde su centro. Si ni así, se separan uno por uno. */
export function fitShape(shape: SavedShape, n: number): Spot[] {
  const pts = shape.pts.map(([x, y, r]) => ({ x, y, r: r ?? 0 }));
  if (!pts.length || n <= 0) return [];
  const base = alongPath(pts, n);
  let best = base.map((s) => clampSpot(s, n));
  if (allShown(best, n)) return best;
  for (let k = 1.1; k <= 4.01; k += 0.1) {
    const next = scaled(base, k, n);
    if (!next) break; // ya no cabe más grande
    best = next;
    if (allShown(best, n)) return best;
  }
  // último recurso: de uno en uno, cada calcetín al lugar libre más cercano a donde iba
  const out: Spot[] = [];
  const away: Spot = { x: -9, y: -9, r: 0 };
  for (const s of best) {
    const at = placeFree([...out, away], n, out.length, s);
    out.push(at === away ? s : at);
  }
  return out;
}

/** Guarda la forma de ahora. null si no se pudo (muy pocos calcetines o ya tienes el máximo). */
export function saveShape(spots: Spot[], name: string): SavedShape | null {
  if (spots.length < MIN_SHAPE_CARDS) return null;
  const list = getProfile().shapes ?? [];
  if (list.length >= MAX_SHAPES) return null;
  const shape: SavedShape = {
    id: `f${Date.now().toString(36)}`,
    name: name.slice(0, 20),
    pts: pathOrder(spots).map((s) => [Math.round(s.x * 1000) / 1000, Math.round(s.y * 1000) / 1000, Math.round(s.r)]),
  };
  updateProfile((p) => ({ ...p, shapes: [...(p.shapes ?? []), shape].slice(0, MAX_SHAPES) }));
  return shape;
}

export function removeShape(id: string) {
  updateProfile((p) => ({ ...p, shapes: (p.shapes ?? []).filter((s) => s.id !== id) }));
}

/** El primer número libre para «Mi forma N». */
export function nextShapeNumber(list: SavedShape[]): number {
  let n = 1;
  while (list.some((s) => s.name.endsWith(` ${n}`))) n++;
  return n;
}
