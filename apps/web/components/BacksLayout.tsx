'use client';

import { BackFx } from './BackFx';
import { useEffect, useRef, useState } from 'react';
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
  /** solo en «libre»: cómo pasar de (x, y) entre 0 y 1 a la posición en el dibujo */
  let span: { x0: number; xw: number; y0: number; yh: number } | null = null;
  let cw = 11;
  let height = 30;
  // margen arriba: el calcetín elegido se levanta un poco
  const lift = 6;
  if (n === 0) return { cw, ch: cw * 1.4, height: 10, pos, span };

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
      // como los colocó su dueño en «Cómo me ven» (x, y entre 0 y 1 dentro de la zona)
      cw = (n > 14 ? 8 : n > 9 ? 9.5 : 11) * k;
      const ch = cw * 1.4;
      const h = 34 * k;
      span = { x0: cw / 2 + 2, xw: 100 - cw - 4, y0: lift + ch / 2, yh: h };
      for (let i = 0; i < n; i++) {
        const f = free?.[i] ?? freeDefault(i, n);
        pos.push({ x: span.x0 + f[0] * span.xw, y: span.y0 + f[1] * span.yh, r: 0 });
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
  return { cw, ch: cw * 1.4, height, pos, span };
}

/** Dónde va un calcetín que aún no se ha movido en forma libre: una cuadrícula ordenada. */
export function freeDefault(i: number, n: number): FreePos {
  const cols = Math.min(n, 6);
  const rows = Math.ceil(n / cols);
  const col = i % cols;
  const row = Math.floor(i / cols);
  return [cols > 1 ? col / (cols - 1) : 0.5, rows > 1 ? row / (rows - 1) : 0.5];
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
  /** Forma libre: el dueño arrastra sus calcetines y aquí se avisa dónde soltó uno. */
  onMove?: (i: number, pos: FreePos) => void;
  /** Efecto de cartas del dueño (partículas sobre sus dorsos). */
  fx?: string;
}

/** Los calcetines de alguien boca abajo, colocados según la forma que eligió. */
export function BacksLayout({ count, back, layout, seed, offer, aim, free, pickable, aimLabel, offerLabel, onAim, onPick, maxWidth = 620, zoom = 1, onMove, fx }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const grab = useRef<{ i: number; dx: number; dy: number } | null>(null);
  const [drag, setDrag] = useState<{ i: number; pos: FreePos } | null>(null);
  // al soltar, el calcetín se queda donde cayó hasta que el servidor lo confirme (si no, vuelve un instante a su sitio viejo)
  const [held, setHeld] = useState<{ i: number; pos: FreePos } | null>(null);
  const editable = layout === 'libre' && !!onMove;
  const same = (a?: FreePos | null, b?: FreePos | null) => !!a && !!b && Math.abs(a[0] - b[0]) < 0.002 && Math.abs(a[1] - b[1]) < 0.002;
  useEffect(() => {
    if (!held) return;
    if (same(free?.[held.i], held.pos)) return setHeld(null);
    const t = setTimeout(() => setHeld(null), 1500); // por si el servidor no responde
    return () => clearTimeout(t);
  }, [free, held]);
  // mientras se arrastra, ese calcetín va donde está el dedo
  const over = drag ?? held;
  const shown = over ? Array.from({ length: count }, (_, i) => (i === over.i ? over.pos : (free?.[i] ?? null))) : free;
  const { cw, ch, height, pos, span } = computeLayout(layout, count, seed, shown, zoom);

  const toFree = (e: React.PointerEvent): FreePos | null => {
    const r = box.current?.getBoundingClientRect();
    const g = grab.current;
    if (!r || !g || !span) return null;
    const x = ((e.clientX - r.left - g.dx) / r.width) * 100;
    const y = ((e.clientY - r.top - g.dy) / r.width) * 100;
    const clamp = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
    return [clamp((x - span.x0) / span.xw), clamp((y - span.y0) / span.yh)];
  };
  const down = (i: number) => (e: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    // dónde se agarró el calcetín respecto a su centro
    grab.current = { i, dx: e.clientX - r.left - (pos[i].x / 100) * r.width, dy: e.clientY - r.top - (pos[i].y / 100) * r.width };
    setDrag({ i, pos: free?.[i] ?? freeDefault(i, count) });
  };
  // un solo dibujo por cuadro de pantalla aunque el ratón mande más eventos
  const frame = useRef(0);
  const move = (e: React.PointerEvent) => {
    if (!grab.current) return;
    const f = toFree(e);
    if (!f) return;
    const i = grab.current.i;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => setDrag({ i, pos: f }));
  };
  const up = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const f = toFree(e);
    grab.current = null;
    cancelAnimationFrame(frame.current);
    setDrag(null);
    if (f) {
      setHeld({ i: g.i, pos: f });
      onMove!(g.i, f);
    }
  };

  return (
    <div className={`backs-wrap ${editable ? 'editable' : ''}`} style={{ maxWidth, ['--bh' as string]: height }} onMouseLeave={() => onAim?.(null)}>
      <div className={`backs fx-on-${fx ?? 'ninguno'}`} ref={box} style={{ height: `${height}cqw` }}>
        <BackFx fx={fx} />
        {pos.map((p, i) => (
          <CardBack
            key={i}
            back={back}
            // en la fila de arriba el letrero va debajo del calcetín: encima se cortaría
            className={`${pickable ? 'pickable' : ''} ${aim === i ? 'targeted' : ''} ${offer === i ? 'offered' : ''} ${p.y - ch / 2 < 12 ? 'tag-below' : ''} ${drag?.i === i ? 'dragging' : ''}`}
            style={{
              position: 'absolute',
              left: `${p.x - cw / 2}cqw`,
              top: `${p.y - ch / 2}cqw`,
              zIndex: aim === i || drag?.i === i ? 50 : i + 1,
              ['--card-w' as string]: `${cw}cqw`,
              ['--r' as string]: `${p.r}deg`,
            }}
            onMouseEnter={pickable ? () => onAim?.(i) : undefined}
            onClick={pickable ? () => onPick?.(i) : undefined}
            onPointerDown={editable ? down(i) : undefined}
            onPointerMove={editable ? move : undefined}
            onPointerUp={editable ? up : undefined}
            onPointerCancel={editable ? up : undefined}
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
