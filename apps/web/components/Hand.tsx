'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Card, FreePos } from '@pp/engine';
import { CardBack, CardFace } from './bits';
import { useT } from '@/lib/i18n';

import { ico } from '@/lib/icons';
interface Props {
  cards: Card[];
  /** estilo de respaldo para La Peste si el servidor no manda el de la carta */
  skin: string;
  back: string;
  selected: string[];
  fresh: Set<string>;
  shaking: Set<string>;
  targetIndex: number | null;
  offerIndex?: number | null;
  canSelect: boolean;
  /** Forma «libre»: los calcetines se mueven a cualquier sitio de tu zona. */
  free?: boolean;
  /** Tapados: se ven al pasar el ratón o al mantenerlos pulsados. */
  cover?: boolean;
  /** Tipo del calcetín elegido: su pareja brilla. */
  twinKind?: string | null;
  /** Texto sobre el calcetín al que apunta quien te roba. */
  targetLabel?: string;
  /** Estás eligiendo qué calcetín ofrecer al ladrón. */
  offering?: boolean;
  onTap: (card: Card) => void;
  onReorder: (order: string[]) => void;
  onArrange?: (pos: Record<string, FreePos>) => void;
}

// Recuerda dónde dejaste cada calcetín aunque se vuelva a pintar la mesa.
const memory = new Map<string, FreePos>();

/** Zona libre medida: ancho y alto visibles (sin bordes) y ancho de un calcetín, en px. */
type Area = { w: number; h: number; cw: number };

/** Rejilla de la zona libre: columnas, filas y alto del lienzo. Si los calcetines no caben en el
 *  alto visible, el lienzo crece hacia abajo (se desliza) para que cada uno tenga su hueco. */
function freeGrid(a: Area, count: number) {
  const ch = a.cw * 1.4;
  const gapY = a.cw * 0.3;
  const cols = Math.max(2, Math.floor((a.w + a.cw * 0.25) / (a.cw * 1.25)));
  const rows = Math.max(1, Math.ceil(count / cols));
  // media fila de más para poder moverlos con holgura
  const need = rows * ch + (rows - 1) * gapY + (count > cols ? ch * 0.5 : 0);
  const height = Math.max(a.h, Math.ceil(need));
  const fit = Math.max(rows, Math.floor((height + gapY) / (ch + gapY)));
  return { cols, rows: fit, height, ch, gapY };
}

/** Hueco para un calcetín nuevo: el primero libre de la rejilla (por filas); si no hay, el más alejado. */
function gridSpot(taken: FreePos[], a: Area, count: number, height: number): FreePos {
  const g = freeGrid(a, count);
  const spanX = Math.max(1, a.w - a.cw);
  const spanY = Math.max(1, height - g.ch);
  const rows = Math.max(1, Math.floor((height + g.gapY) / (g.ch + g.gapY)));
  let best: FreePos = [0, 0];
  let bestD = -1;
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < g.cols; gx++) {
      const c: FreePos = [g.cols > 1 ? gx / (g.cols - 1) : 0.5, Math.min(1, (gy * (g.ch + g.gapY)) / spanY)];
      const d = taken.length ? Math.min(...taken.map((p) => Math.hypot((p[0] - c[0]) * spanX, (p[1] - c[1]) * spanY))) : Infinity;
      if (d >= a.cw * 0.9) return c;
      if (d > bestD) {
        bestD = d;
        best = c;
      }
    }
  }
  return best;
}

function freeSpot(taken: FreePos[], i: number): FreePos {
  // busca el hueco más alejado de los demás en una rejilla
  let best: FreePos = [((i * 0.37) % 1) * 0.9 + 0.05, 0.5];
  let bestD = -1;
  for (let gy = 0; gy <= 4; gy++) {
    for (let gx = 0; gx <= 9; gx++) {
      const c: FreePos = [gx / 9, 0.1 + (gy / 4) * 0.8];
      const d = taken.length ? Math.min(...taken.map((p) => Math.hypot((p[0] - c[0]) * 2.4, p[1] - c[1]))) : 1;
      if (d > bestD + 1e-6) {
        bestD = d;
        best = c;
      }
    }
  }
  return best;
}

/** Tu cesto: toca para elegir, arrastra para reordenar (o para colocar libremente). */
export function Hand({ cards, skin, back, selected, fresh, shaking, targetIndex, offerIndex = null, canSelect, free = false, cover = false, twinKind = null, targetLabel, offering = false, onTap, onReorder, onArrange }: Props) {
  const t = useT();
  const [order, setOrder] = useState<Card[]>(cards);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const board = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; st: number; active: boolean; y: number } | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [dragPos, setDragPos] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const [, bump] = useState(0);

  // Animación de "repartir": solo la primera vez que una carta llega a la mano.
  // Si se aplicara siempre, al mover la carta en la página la animación vuelve a
  // empezar (invisible) y la carta parpadea.
  const firstSeen = useRef(new Map<string, number>());
  const now = Date.now();
  cards.forEach((c) => {
    if (!firstSeen.current.has(c.id)) firstSeen.current.set(c.id, now);
  });
  const isDealing = (id: string) => now - (firstSeen.current.get(id) ?? 0) < 900;

  // Al soltar: cada carta se desliza desde donde estaba (técnica FLIP)
  const before = useRef<Map<string, DOMRect> | null>(null);
  const snapshot = () => {
    const m = new Map<string, DOMRect>();
    refs.current.forEach((el, id) => m.set(id, el.getBoundingClientRect()));
    before.current = m;
  };

  const key = cards.map((c) => c.id).join(',');
  useEffect(() => {
    setOrder(cards);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // alto del lienzo libre: crece si hacen falta más filas y no se encoge al guardar pares (así no
  // se aprietan); vuelve al alto visible cuando todos caben en una fila
  const grid = free && area ? freeGrid(area, cards.length) : null;
  const peak = useRef(0);
  if (grid) {
    if (cards.length <= grid.cols) peak.current = 0;
    peak.current = Math.max(peak.current, grid.height);
  }
  const canvasH = grid ? peak.current : 0;

  // al girar el celular cambia el número de columnas: las posiciones de antes se encimarían, así
  // que se vuelven a ordenar en la rejilla nueva
  const placedCols = useRef<number | null>(null);
  if (grid && placedCols.current !== grid.cols) {
    if (placedCols.current !== null) cards.forEach((c) => memory.delete(c.id));
    placedCols.current = grid.cols;
  }

  // posiciones libres: las que faltan se colocan en el hueco más amplio
  const positions = useMemo(() => {
    if (!free) return null;
    const out: Record<string, FreePos> = {};
    const placed: FreePos[] = [];
    cards.forEach((c) => {
      const m = memory.get(c.id);
      if (m) {
        out[c.id] = m;
        placed.push(m);
      }
    });
    cards.forEach((c, i) => {
      if (out[c.id]) return;
      const p = area ? gridSpot(placed, area, cards.length, canvasH) : freeSpot(placed, i);
      // sin medir aún la zona, el hueco es provisional: no se recuerda
      if (area) memory.set(c.id, p);
      out[c.id] = p;
      placed.push(p);
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [free, key, dragPos === null, area === null, canvasH, grid?.cols]);

  // zona libre: se mide para repartir los calcetines en una rejilla del tamaño justo
  useLayoutEffect(() => {
    const el = board.current;
    if (!free || !el) return;
    const measure = () => {
      const cs = getComputedStyle(el);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const cw = parseFloat(cs.getPropertyValue('--card-w')) || (el.querySelector('.card') as HTMLElement | null)?.offsetWidth || 68;
      setArea((a) => (a && Math.abs(a.w - w) < 2 && Math.abs(a.h - h) < 2 && a.cw === cw ? a : { w, h, cw }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [free]);

  // arrastrando cerca del borde de arriba o de abajo: la zona se desliza sola
  useEffect(() => {
    if (!free || !dragPos) return;
    let raf = 0;
    const loop = () => {
      const el = board.current;
      const d = drag.current;
      if (el && d?.active) {
        const b = el.getBoundingClientRect();
        const edge = 48;
        const v = d.y > b.bottom - edge ? 1 : d.y < b.top + edge ? -1 : 0;
        if (v && el.scrollHeight > el.clientHeight) {
          const before = el.scrollTop;
          el.scrollTop += v * 9;
          if (el.scrollTop !== before) setDragPos((p) => (p ? { ...p, dy: d.y - d.sy + el.scrollTop - d.st } : p));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [free, dragPos !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // el ladrón ve tus calcetines donde los pusiste
  const sentKey = useRef('');
  useEffect(() => {
    if (!positions || !onArrange) return;
    const k = JSON.stringify(positions);
    if (k === sentKey.current) return;
    sentKey.current = k;
    onArrange(positions);
  }, [positions, onArrange]);

  const onDown = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const el = refs.current.get(id);
    const r = el?.getBoundingClientRect();
    drag.current = { id, sx: e.clientX, sy: e.clientY, ox: r ? e.clientX - r.left : 0, oy: r ? e.clientY - r.top : 0, st: board.current?.scrollTop ?? 0, active: false, y: e.clientY };
    if (cover) setPeek(id);
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    d.y = e.clientY;
    const dx = e.clientX - d.sx;
    // si la zona se deslizó, el calcetín sigue bajo el dedo
    const dy = e.clientY - d.sy + (free ? (board.current?.scrollTop ?? 0) - d.st : 0);
    if (!d.active && Math.hypot(dx, e.clientY - d.sy) > 8) d.active = true;
    if (d.active) setDragPos({ id: d.id, dx, dy });
  };

  const endDrag = () => {
    drag.current = null;
    setDragPos(null);
    setPeek(null);
  };

  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d?.active) snapshot();
    endDrag();
    if (!d) return;
    const card = order.find((c) => c.id === d.id);
    if (!card) return;
    if (!d.active) return onTap(card);

    if (free && board.current) {
      // soltar en cualquier sitio de la zona (el lienzo, que puede ser más alto que lo visible)
      const b = (canvas.current ?? board.current).getBoundingClientRect();
      const el = refs.current.get(d.id);
      const w = el?.offsetWidth ?? 60;
      const h = el?.offsetHeight ?? 84;
      const x = (e.clientX - d.ox - b.left) / Math.max(1, b.width - w);
      const y = (e.clientY - d.oy - b.top) / Math.max(1, b.height - h);
      memory.set(d.id, [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]);
      // el que mueves queda encima
      const next = [...order.filter((c) => c.id !== d.id), card];
      setOrder(next);
      onReorder(next.map((c) => c.id));
      bump((n) => n + 1);
      return;
    }

    // soltar en fila: buscar la carta más cercana al puntero
    let best = -1;
    let bestDist = Infinity;
    order.forEach((c, i) => {
      const el = refs.current.get(c.id);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dist = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
      if (c.id !== d.id && dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    if (best < 0) return;
    const from = order.findIndex((c) => c.id === d.id);
    const next = [...order];
    next.splice(from, 1);
    const tgt = order[best];
    const at = next.findIndex((c) => c.id === tgt.id);
    const r = refs.current.get(tgt.id)!.getBoundingClientRect();
    next.splice(e.clientX > r.left + r.width / 2 ? at + 1 : at, 0, card);
    setOrder(next);
    onReorder(next.map((c) => c.id));
  };

  useLayoutEffect(() => {
    const prev = before.current;
    if (!prev) return;
    before.current = null;
    if (document.documentElement.classList.contains('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    refs.current.forEach((el, id) => {
      const a = prev.get(id);
      if (!a) return;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
        duration: 260,
        easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.15)',
      });
    });
  });

  // Que el cesto quepa siempre: si la zona tiene alto máximo (en partida), los calcetines
  // se achican lo justo para que entren todos sin scroll. Si ni así caben, se desliza dentro.
  const count = order.length;
  useLayoutEffect(() => {
    const el = board.current;
    if (!el) return;
    // en la mesa nueva (.table.stage) los calcetines tienen un tamaño fijo por pantalla y el cesto
    // se desliza hacia abajo si no caben: así no cambian de tamaño al juntar pares o al robarte
    if (free || el.closest('.table.stage')) {
      el.style.removeProperty('--card-w');
      return;
    }
    const fit = () => {
      el.style.removeProperty('--card-w');
      const cs = getComputedStyle(el);
      // alto disponible: su alto máximo o, si el cesto llena el hueco que le dejan (flex 1 1 0), su alto
      const maxH = cs.flexBasis === '0px' ? el.clientHeight : parseFloat(cs.maxHeight);
      // tamaño normal: el de un calcetín ya sin ajuste (--card-w puede ser un clamp())
      const base = (el.querySelector('.card') as HTMLElement | null)?.offsetWidth ?? 0;
      if (!Number.isFinite(maxH) || !maxH || !base || !count) return;
      const gap = parseFloat(cs.columnGap) || 8;
      const rowGap = parseFloat(cs.rowGap) || gap;
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = maxH - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 6; // margen para el calcetín levantado
      let cw = Math.floor(base);
      for (; cw > 34; cw--) {
        const perRow = Math.max(1, Math.floor((w + gap) / (cw + gap)));
        const rows = Math.ceil(count / perRow);
        if (rows * cw * 1.4 + (rows - 1) * rowGap <= h) break;
      }
      if (cw < base) el.style.setProperty('--card-w', `${cw}px`);
    };
    fit();
    // solo reacciona a cambios del hueco, no a los que provoca el propio ajuste
    let last = '';
    const ro = new ResizeObserver(() => {
      const cs = getComputedStyle(el);
      const key = `${el.clientWidth}x${cs.flexBasis === '0px' ? el.clientHeight : ''}`;
      if (key === last) return;
      last = key;
      fit();
    });
    ro.observe(el);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [count, free]);

  return (
    <div
      ref={board}
      className={`hand ${free ? 'free' : ''} ${cover ? 'covered' : ''} ${offering ? 'offering' : ''} ${order.length > 14 ? 'lots' : order.length > 10 ? 'many' : ''}`}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={endDrag}
      aria-label={t('Tu cesto')}
    >
      {free ? (
        <div ref={canvas} className="free-canvas" style={grid ? { height: canvasH } : undefined}>
          {order.length > 0 && <span className="free-hint">{ico(t('✋ Arrastra tus calcetines a donde quieras'))}</span>}
          {cardsEls()}
        </div>
      ) : (
        cardsEls()
      )}
    </div>
  );

  function cardsEls() {
    return order.map((c, i) => {
        const isDrag = dragPos?.id === c.id;
        const hidden = cover && peek !== c.id && !selected.includes(c.id);
        const cls = [
          canSelect ? 'selectable' : '',
          selected.includes(c.id) ? 'selected' : '',
          fresh.has(c.id) ? 'fresh' : '',
          shaking.has(c.id) ? 'shake' : '',
          targetIndex === i ? 'targeted' : '',
          offerIndex === i && targetIndex !== i ? 'offered' : '',
          isDrag ? 'dragging' : '',
          isDealing(c.id) ? 'deal' : '',
          twinKind && c.kind === twinKind && !selected.includes(c.id) ? 'twin' : '',
          hidden ? 'hidden-face' : '',
        ].join(' ');
        const p = positions?.[c.id];
        const style: React.CSSProperties & Record<string, string | number> = { ['--i']: i };
        if (p) {
          style.position = 'absolute';
          style.left = `calc((100% - var(--card-w)) * ${p[0]})`;
          style.top = `calc((100% - var(--card-w) * 1.4) * ${p[1]})`;
          style.zIndex = isDrag ? 60 : i + 1;
        }
        if (isDrag) style.transform = `translate(${dragPos!.dx}px, ${dragPos!.dy}px) scale(1.08) rotate(${Math.max(-8, Math.min(8, dragPos!.dx / 12))}deg)`;
        const tag =
          targetIndex === i ? (
            <span className="card-tag aim-tag">{ico(targetLabel ?? '🎯')}</span>
          ) : offerIndex === i ? (
            <span className="card-tag offer-tag">{ico(t('🎣 Ofrecido'))}</span>
          ) : null;
        const common = {
          className: cls,
          'data-id': c.id,
          ref: (el: HTMLDivElement | null) => {
            if (el) refs.current.set(c.id, el);
            else refs.current.delete(c.id);
          },
          onPointerDown: (e: React.PointerEvent) => onDown(e, c.id),
          onPointerEnter: (e: React.PointerEvent) => cover && e.pointerType === 'mouse' && setPeek(c.id),
          onPointerLeave: (e: React.PointerEvent) => cover && e.pointerType === 'mouse' && !drag.current && setPeek(null),
          style,
        };
        return hidden ? (
          <CardBack key={c.id} back={back} {...common}>
            {tag}
          </CardBack>
        ) : (
          <CardFace key={c.id} kind={c.kind} skin={c.skin ?? skin} lock {...common}>
            {tag}
          </CardFace>
        );
      });
  }
}
