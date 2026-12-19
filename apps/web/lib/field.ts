import type { FreePos, Layout } from '@pp/engine';

/**
 * EL CAMPO DE LA MANO
 * Tus calcetines boca abajo viven en un campo de proporción fija (4:3), el mismo en todos los
 * dispositivos: lo que acomodas en el celular en vertical es exactamente lo que ve quien te roba en
 * su computador. Cada calcetín guarda el centro (x, y entre 0 y 1 dentro del campo) y su giro.
 * Las 7 formas (fila, abanico…) son acomodos rápidos dentro de este mismo campo.
 */

/** Ancho / alto del campo. */
export const FIELD_RATIO = 4 / 3;
/** Alto / ancho de una carta. */
export const CARD_RATIO = 1.4;

/** Un calcetín colocado: centro (0–1 del ancho y del alto del campo) y giro en grados. */
export interface Spot {
  x: number;
  y: number;
  r: number;
}

/** Ancho de una carta, en fracción del ancho del campo: con más cartas, más chicas. */
export function cardW(n: number): number {
  if (n <= 5) return 0.17;
  if (n <= 9) return 0.15;
  if (n <= 13) return 0.13;
  if (n <= 17) return 0.115;
  return 0.1;
}

/** Alto de una carta en fracción del alto del campo. */
export const cardH = (n: number) => cardW(n) * CARD_RATIO * FIELD_RATIO;

/** Que la carta (sin contar el giro) no se salga del campo. */
export function clampSpot(s: Spot, n: number): Spot {
  const hw = cardW(n) / 2 + 0.01;
  const hh = cardH(n) / 2 + 0.01;
  return { x: Math.min(1 - hw, Math.max(hw, s.x)), y: Math.min(1 - hh, Math.max(hh, s.y)), r: s.r };
}

function rng(seed: number) {
  // mulberry32: pequeño y sin patrones visibles en los primeros números
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Acomodo de una de las formas, ya dentro del campo. Se trabaja en «unidades de ancho»:
 *  x de 0 a 1 y y de 0 a 1/FIELD_RATIO (lo alto del campo), y al final se pasa a 0–1. */
export function presetSpots(layout: Layout, n: number, seed: number): Spot[] {
  const H = 1 / FIELD_RATIO;
  const cw = cardW(n);
  const ch = cw * CARD_RATIO;
  const out: Spot[] = [];
  const put = (x: number, y: number, r = 0) => out.push({ x, y: y / H, r });
  switch (layout) {
    case 'abanico': {
      const spread = Math.min(80, Math.max(12, n * 9));
      const R = 0.62;
      const top = (H - ch) / 2 + ch / 2 - 0.02;
      for (let i = 0; i < n; i++) {
        const a = n === 1 ? 0 : -spread / 2 + (spread * i) / (n - 1);
        const rad = (a * Math.PI) / 180;
        put(0.5 + R * Math.sin(rad), top + R * (1 - Math.cos(rad)) + 0.02, a);
      }
      break;
    }
    case 'escalera': {
      const x0 = cw / 2 + 0.05;
      const x1 = 1 - cw / 2 - 0.05;
      const y0 = ch / 2 + 0.04;
      const y1 = H - ch / 2 - 0.04;
      for (let i = 0; i < n; i++) {
        const f = n === 1 ? 0.5 : i / (n - 1);
        put(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, -6);
      }
      break;
    }
    case 'circulo': {
      const rx = 0.5 - cw / 2 - 0.05;
      const ry = H / 2 - ch / 2 - 0.03;
      for (let i = 0; i < n; i++) {
        const t = ((-90 + (360 * i) / n) * Math.PI) / 180;
        put(0.5 + rx * Math.cos(t), H / 2 + ry * Math.sin(t), Math.cos(t) * 14);
      }
      break;
    }
    case 'monton': {
      const rand = rng(seed + n);
      const step = Math.min(0.07, 0.62 / Math.max(1, n));
      for (let i = 0; i < n; i++) {
        put(0.5 + (i - (n - 1) / 2) * step, H / 2 + (rand() - 0.5) * 0.04, (rand() - 0.5) * 16);
      }
      break;
    }
    case 'desorden': {
      // una rejilla con más huecos que calcetines: cada uno cae en un hueco al azar, movido y girado
      const rand = rng(seed * 31 + n);
      const cols = Math.max(1, Math.ceil(Math.sqrt(n * 1.6 * FIELD_RATIO)));
      const rows = Math.max(1, Math.ceil((n * 1.25) / cols));
      const all = Array.from({ length: cols * rows }, (_, i) => i);
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      // primero un hueco por columna (que no quede un lado vacío) y luego el resto
      const first = new Set<number>();
      for (let gx = 0; gx < cols && first.size < n; gx++) first.add(all.find((c) => c % cols === gx)!);
      const cells = [...first, ...all.filter((c) => !first.has(c))];
      const sx = (1 - cw - 0.06) / Math.max(1, cols - 1);
      const sy = (H - ch - 0.06) / Math.max(1, rows - 1);
      for (let i = 0; i < n; i++) {
        const c = cells[i];
        const gx = c % cols;
        const gy = Math.floor(c / cols);
        const x = cols > 1 ? cw / 2 + 0.03 + gx * sx : 0.5;
        const y = rows > 1 ? ch / 2 + 0.03 + gy * sy : H / 2;
        put(x + (rand() - 0.5) * sx * 0.5, y + (rand() - 0.5) * sy * 0.4, (rand() - 0.5) * 50);
      }
      break;
    }
    case 'fila':
    case 'libre':
    default: {
      // en filas centradas, tan anchas como quepan
      const gap = cw * 0.12;
      const perRow = Math.max(1, Math.min(n, Math.floor((1 - 0.04 + gap) / (cw + gap))));
      const rows = Math.ceil(n / perRow);
      const rowGap = Math.min(ch * 0.15, (H - rows * ch) / (rows + 1));
      const total = rows * ch + (rows - 1) * rowGap;
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / perRow);
        const inRow = row === rows - 1 ? n - row * perRow : perRow;
        const col = i - row * perRow;
        put(0.5 + (col - (inRow - 1) / 2) * (cw + gap), (H - total) / 2 + ch / 2 + row * (ch + rowGap));
      }
    }
  }
  return out.map((s) => clampSpot(s, n));
}

/** Hueco para un calcetín que aún no tiene lugar: el punto de una rejilla más alejado de los demás.
 *  Es determinista: el dueño y quien le roba calculan el mismo. */
function emptySpot(taken: Spot[], n: number): Spot {
  const H = 1 / FIELD_RATIO;
  let best: Spot = { x: 0.5, y: 0.5, r: 0 };
  let bestD = -1;
  for (let gy = 0; gy <= 6; gy++) {
    for (let gx = 0; gx <= 8; gx++) {
      const c = clampSpot({ x: gx / 8, y: gy / 6, r: 0 }, n);
      const d = taken.length ? Math.min(...taken.map((p) => Math.hypot(p.x - c.x, (p.y - c.y) * H))) : 1;
      if (d > bestD + 1e-9) {
        bestD = d;
        best = c;
      }
    }
  }
  return best;
}

/** Dónde va cada calcetín de alguien (en el orden de su cesto), según su forma y lo que acomodó. */
export function spotsFor(layout: Layout, n: number, seed: number, free?: (FreePos | null)[] | null): Spot[] {
  if (layout !== 'libre') return presetSpots(layout, n, seed);
  const out: (Spot | null)[] = Array.from({ length: n }, (_, i) => {
    const f = free?.[i];
    return f ? clampSpot({ x: f[0], y: f[1], r: f[2] ?? 0 }, n) : null;
  });
  const placed = out.filter((s): s is Spot => !!s);
  return out.map((s) => {
    if (s) return s;
    const e = emptySpot(placed, n);
    placed.push(e);
    return e;
  });
}

/** Para mandar al servidor: posición redondeada (y el giro solo si lo hay). */
export function toFree(s: Spot): FreePos {
  const x = Math.round(s.x * 1000) / 1000;
  const y = Math.round(s.y * 1000) / 1000;
  const r = Math.round(s.r);
  return r ? [x, y, r] : [x, y];
}

/* ---------- forma libre: nada de apilar ----------
 * En forma libre cada calcetín tiene que dejarse ver: así quien roba puede elegir cualquiera, no solo
 * el de encima. Se mide qué parte de cada carta no tapa ninguna otra (sin importar cuál va encima,
 * porque «Barajar» cambia ese orden) y se pide al menos MIN_SHOWN. */

/** Parte de cada carta que tiene que quedar a la vista en forma libre. */
export const MIN_SHOWN = 0.4;

const SX = 6;
const SY = 8;

/** Qué parte (0–1) de la carta `i` no tapa ninguna otra. Se trabaja en «unidades de ancho». */
export function shownPart(spots: Spot[], n: number, i: number): number {
  const H = 1 / FIELD_RATIO;
  const cw = cardW(n);
  const ch = cw * CARD_RATIO;
  const me = spots[i];
  const reach = Math.hypot(cw, ch);
  const near = spots
    .map((s, j) => ({ s, j }))
    .filter(({ s, j }) => j !== i && Math.hypot(s.x - me.x, (s.y - me.y) * H) < reach)
    .map(({ s }) => {
      const a = (-s.r * Math.PI) / 180;
      return { x: s.x, y: s.y * H, cos: Math.cos(a), sin: Math.sin(a) };
    });
  if (!near.length) return 1;
  const a = (me.r * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  let free = 0;
  for (let gx = 0; gx < SX; gx++) {
    for (let gy = 0; gy < SY; gy++) {
      const lx = ((gx + 0.5) / SX - 0.5) * cw;
      const ly = ((gy + 0.5) / SY - 0.5) * ch;
      const px = me.x + lx * cos - ly * sin;
      const py = me.y * H + lx * sin + ly * cos;
      const hidden = near.some((o) => {
        const dx = px - o.x;
        const dy = py - o.y;
        return Math.abs(dx * o.cos - dy * o.sin) <= cw / 2 && Math.abs(dx * o.sin + dy * o.cos) <= ch / 2;
      });
      if (!hidden) free++;
    }
  }
  return free / (SX * SY);
}

/** ¿Se puede dejar la carta `i` en `s`? Ella tiene que verse lo suficiente y no puede tapar de más a
 *  ninguna otra (a una que ya estaba tapada de antes no se la puede tapar más). */
export function canPlace(spots: Spot[], n: number, i: number, s: Spot): boolean {
  const after = spots.map((p, j) => (j === i ? s : p));
  if (shownPart(after, n, i) < MIN_SHOWN) return false;
  const H = 1 / FIELD_RATIO;
  const reach = Math.hypot(cardW(n), cardW(n) * CARD_RATIO);
  for (let j = 0; j < spots.length; j++) {
    if (j === i || Math.hypot(spots[j].x - s.x, (spots[j].y - s.y) * H) >= reach) continue;
    const now = shownPart(after, n, j);
    if (now >= MIN_SHOWN) continue;
    if (now < Math.min(MIN_SHOWN, shownPart(spots, n, j)) - 1e-6) return false;
  }
  return true;
}

/** Dónde queda de verdad la carta `i` si la sueltas en `s`: ahí mismo o, si tapa o queda tapada, en
 *  el lugar permitido más cercano (si no hay ninguno, vuelve a donde estaba). */
export function placeFree(spots: Spot[], n: number, i: number, s: Spot): Spot {
  const want = clampSpot(s, n);
  if (canPlace(spots, n, i, want)) return want;
  const H = 1 / FIELD_RATIO;
  const step = cardW(n) * 0.12;
  for (let ring = 1; ring <= 40; ring++) {
    const d = ring * step;
    const k = Math.max(12, Math.round(ring * 6));
    let best: Spot | null = null;
    let bestD = Infinity;
    for (let a = 0; a < k; a++) {
      const t = (2 * Math.PI * a) / k;
      const c = clampSpot({ x: want.x + d * Math.cos(t), y: want.y + (d * Math.sin(t)) / H, r: want.r }, n);
      const dist = Math.hypot(c.x - want.x, (c.y - want.y) * H);
      if (dist < bestD - 1e-9 && canPlace(spots, n, i, c)) {
        best = c;
        bestD = dist;
      }
    }
    if (best) return best;
  }
  return spots[i];
}
