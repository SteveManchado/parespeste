'use client';

import { useEffect, useRef, useState } from 'react';
import type { Card } from '@pp/engine';
import { CardFace } from './bits';

interface Props {
  cards: Card[];
  skin: string;
  selected: string[];
  fresh: Set<string>;
  shaking: Set<string>;
  targetIndex: number | null;
  offerIndex?: number | null;
  canSelect: boolean;
  onTap: (card: Card) => void;
  onReorder: (order: string[]) => void;
}

/** Tu cesto: toca para elegir, arrastra para reordenar. */
export function Hand({ cards, skin, selected, fresh, shaking, targetIndex, offerIndex = null, canSelect, onTap, onReorder }: Props) {
  const [order, setOrder] = useState<Card[]>(cards);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const drag = useRef<{ id: string; sx: number; sy: number; active: boolean } | null>(null);
  const [dragPos, setDragPos] = useState<{ id: string; dx: number; dy: number } | null>(null);

  const key = cards.map((c) => c.id).join(',');
  useEffect(() => {
    setOrder(cards);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const onDown = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = { id, sx: e.clientX, sy: e.clientY, active: false };
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.active && Math.hypot(dx, dy) > 10) d.active = true;
    if (d.active) setDragPos({ id: d.id, dx, dy });
  };

  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setDragPos(null);
    if (!d) return;
    const card = order.find((c) => c.id === d.id);
    if (!card) return;
    if (!d.active) return onTap(card);
    // soltar: buscar la carta más cercana al puntero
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

  return (
    <div className="hand" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)}>
      {order.map((c, i) => {
        const isDrag = dragPos?.id === c.id;
        const cls = [
          canSelect ? 'selectable' : '',
          selected.includes(c.id) ? 'selected' : '',
          fresh.has(c.id) ? 'fresh' : '',
          shaking.has(c.id) ? 'shake' : '',
          targetIndex === i ? 'targeted' : '',
          offerIndex === i && targetIndex !== i ? 'offered' : '',
          isDrag ? 'dragging' : '',
        ].join(' ');
        return (
          <CardFace
            key={c.id}
            kind={c.kind}
            skin={skin}
            className={cls}
            ref={(el: HTMLDivElement | null) => {
              if (el) refs.current.set(c.id, el);
              else refs.current.delete(c.id);
            }}
            onPointerDown={(e) => onDown(e, c.id)}
            style={isDrag ? { transform: `translate(${dragPos!.dx}px, ${dragPos!.dy}px) scale(1.06)` } : undefined}
          />
        );
      })}
    </div>
  );
}
