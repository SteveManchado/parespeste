'use client';

import type { FreePos, Layout } from '@pp/engine';
import { CardBack } from './bits';

export const LAYOUT_INFO: Record<Layout, { label: string; icon: string }> = {
  libre: { label: 'Libre', icon: '✋' },
  fila: { label: 'Fila', icon: '▭' },
  abanico: { label: 'Abanico', icon: '🪭' },
  escalera: { label: 'Escalera', icon: '📶' },
  circulo: { label: 'Círculo', icon: '⭕' },
  monton: { label: 'Montón', icon: '🗂️' },
  desorden: { label: 'Desorden', icon: '🌀' },
};

interface Pos {
  x: number; // centro, en % del ancho (cqw)
  y: number;
  r: number; // rotación en grados
}

function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/** Calcula dónde va cada calcetín según la forma elegida. Todo en unidades del ancho del contenedor.
 *  `k` agranda los calcetines (y lo alto de la forma) sin ensancharla: en el celular en vertical
 *  sobra alto y falta ancho, así que la forma crece hacia abajo y los calcetines se pisan un poco más. */
export function computeLayout(layout: Layout, n: number, seed: number, free?: (FreePos | null)[] | null, k = 1) {
  const pos: Pos[] = [];
  let cw = 11;
  let height = 30;
  // margen arriba: el calcetín elegido se levanta un poco
  const lift = 6;
  if (n === 0) return { cw, ch: cw * 1.4, height: 10, pos };

  switch (layout) {
    case 'fila': {
      const perRow = Math.min(n, k > 1 ? 5 : 8);
      cw = Math.min(11.5 * k, 94 / perRow - 1.4);
      const ch = cw * 1.4;
      const rows = Math.ceil(n / perRow);
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / perRow);
        const inRow = row === rows - 1 ? n - row * perRow : perRow;
        const col = i - row * perRow;
        pos.push({ x: 50 + (col - (inRow - 1) / 2) * (cw + 1.4), y: lift + ch / 2 + row * (ch + 2), r: 0 });
      }
      height = lift + rows * (ch + 2) + 2;
      break;
    }
    case 'abanico': {
      cw = (n > 10 ? 9.5 : 11) * k;
      const ch = cw * 1.4;
      const spread = Math.min(84, n * 9);
      const R = 62;
      const py = R + ch / 2 + lift + 1;
      let maxY = 0;
      for (let i = 0; i < n; i++) {
        const a = n === 1 ? 0 : -spread / 2 + (spread * i) / (n - 1);
        const rad = (a * Math.PI) / 180;
        const y = py - R * Math.cos(rad);
        maxY = Math.max(maxY, y);
        pos.push({ x: 50 + R * Math.sin(rad), y, r: a });
      }
      height = maxY + ch / 2 + 3;
      break;
    }
    case 'escalera': {
      cw = 10 * k;
      const ch = cw * 1.4;
      const step = Math.min(3.2 * k, (26 * k) / Math.max(1, n - 1));
      const span = 100 - cw - 8;
      for (let i = 0; i < n; i++) {
        const x = cw / 2 + 4 + (n === 1 ? span / 2 : (span * i) / (n - 1));
        pos.push({ x, y: lift + ch / 2 + i * step, r: -6 });
      }
      height = lift + ch + (n - 1) * step + 3;
      break;
    }
    case 'circulo': {
      cw = (n > 10 ? 8.5 : 9.5) * k;
      const ch = cw * 1.4;
      const rx = 38;
      const ry = Math.max(13, Math.min(20, n * 1.6)) * k;
      const cy = lift + ch / 2 + ry;
      for (let i = 0; i < n; i++) {
        const t = (-90 + (360 * i) / n) * (Math.PI / 180);
        pos.push({ x: 50 + rx * Math.cos(t), y: cy + ry * Math.sin(t), r: Math.cos(t) * 12 });
      }
      height = cy + ry + ch / 2 + 3;
      break;
    }
    case 'monton': {
      cw = 13 * k;
      const ch = cw * 1.4;
      const step = Math.min(4.2 * k, 56 / n);
      const rand = rng(seed + n);
      for (let i = 0; i < n; i++) {
        pos.push({ x: 50 + (i - (n - 1) / 2) * step, y: lift + ch / 2 + 2 + (rand() - 0.5) * 3, r: (rand() - 0.5) * 12 });
      }
      height = lift + ch + 8;
      break;
    }
    case 'libre': {
      // como los colocó su dueño (x, y entre 0 y 1). Su cesto tiene otra forma que este dibujo:
      // se busca el calcetín más grande y el alto justo para que ninguno tape a otro
      const fs = Array.from({ length: n }, (_, i) => free?.[i] ?? ([n === 1 ? 0.5 : i / (n - 1), 0.5] as FreePos));
      const MAX_H = 60 * k;
      let h = 0;
      for (cw = 11 * k; cw >= 5; cw -= 0.5) {
        const ch = cw * 1.4;
        const spanX = 100 - cw - 4;
        h = 0;
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            if (Math.abs(fs[i][0] - fs[j][0]) * spanX >= cw * 1.06) continue;
            const dy = Math.abs(fs[i][1] - fs[j][1]);
            h = Math.max(h, dy > 0.001 ? (ch * 1.06) / dy : Infinity);
          }
        }
        if (h <= MAX_H) break;
      }
      h = Math.min(h, MAX_H);
      const ch = cw * 1.4;
      for (let i = 0; i < n; i++) {
        pos.push({ x: cw / 2 + 2 + fs[i][0] * (100 - cw - 4), y: lift + ch / 2 + fs[i][1] * h, r: 0 });
      }
      height = lift + ch + h + 3;
      break;
    }
    case 'desorden': {
      cw = 10 * k;
      const ch = cw * 1.4;
      const rand = rng(seed * 31 + n);
      const h = 24 * k;
      for (let i = 0; i < n; i++) {
        pos.push({ x: cw / 2 + 3 + rand() * (100 - cw - 6), y: lift + ch / 2 + rand() * h, r: (rand() - 0.5) * 50 });
      }
      height = lift + ch + h + 4;
      break;
    }
  }
  return { cw, ch: cw * 1.4, height, pos };
}

interface Props {
  count: number;
  back: string;
  layout: Layout;
  seed: number;
  offer: number | null;
  aim: number | null;
  free?: (FreePos | null)[] | null;
  pickable?: boolean;
  /** Etiqueta sobre el calcetín al que se apunta / el ofrecido. */
  aimLabel?: string;
  offerLabel?: string;
  onAim?: (i: number | null) => void;
  onPick?: (i: number) => void;
  maxWidth?: number;
  /** Calcetines más grandes (ver `k` en computeLayout). */
  zoom?: number;
}

/** Los calcetines de alguien boca abajo, colocados según la forma que eligió. */
export function BacksLayout({ count, back, layout, seed, offer, aim, free, pickable, aimLabel, offerLabel, onAim, onPick, maxWidth = 620, zoom = 1 }: Props) {
  const { cw, ch, height, pos } = computeLayout(layout, count, seed, free, zoom);
  return (
    <div className="backs-wrap" style={{ maxWidth, ['--bh' as string]: height }} onMouseLeave={() => onAim?.(null)}>
      <div className="backs" style={{ height: `${height}cqw` }}>
        {pos.map((p, i) => (
          <CardBack
            key={i}
            back={back}
            // en la fila de arriba el letrero va debajo del calcetín: encima se cortaría
            className={`${pickable ? 'pickable' : ''} ${aim === i ? 'targeted' : ''} ${offer === i ? 'offered' : ''} ${p.y - ch / 2 < 12 ? 'tag-below' : ''}`}
            style={{
              position: 'absolute',
              left: `${p.x - cw / 2}cqw`,
              top: `${p.y - ch / 2}cqw`,
              zIndex: aim === i ? 50 : i + 1,
              ['--card-w' as string]: `${cw}cqw`,
              ['--r' as string]: `${p.r}deg`,
            }}
            onMouseEnter={pickable ? () => onAim?.(i) : undefined}
            onClick={pickable ? () => onPick?.(i) : undefined}
          >
            {aim === i && aimLabel ? (
              <span className="card-tag aim-tag">{aimLabel}</span>
            ) : offer === i && offerLabel ? (
              <span className="card-tag offer-tag">{offerLabel}</span>
            ) : null}
          </CardBack>
        ))}
      </div>
    </div>
  );
}
