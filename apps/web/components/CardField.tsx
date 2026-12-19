'use client';

import { useEffect, useRef, useState } from 'react';
import type { Card } from '@pp/engine';
import { BackFx } from './BackFx';
import { CardBack, CardFace } from './bits';
import { Icon, ico } from '@/lib/icons';
import { CARD_RATIO, FIELD_RATIO, cardW, clampSpot, type Spot } from '@/lib/field';

interface Props {
  /** Cuántos calcetines hay (en el orden del cesto de su dueño). */
  count: number;
  spots: Spot[];
  back: string;
  /** Efecto de partículas del dorso del dueño. */
  fx?: string | null;
  /** Solo el dueño, con «Mostrar»: sus calcetines boca arriba. */
  faces?: Card[] | null;
  /** Estilo de La Peste si la carta no trae el suyo. */
  skin?: string;
  aim?: number | null;
  offer?: number | null;
  aimLabel?: string;
  offerLabel?: string;
  /** Quien roba: puede apuntar y elegir. */
  pickable?: boolean;
  onAim?: (i: number | null) => void;
  onPick?: (i: number, el: HTMLElement) => void;
  /** El dueño: arrastra y gira. Se avisa al soltar (o al terminar de girar). */
  onChange?: (i: number, s: Spot) => void;
  /** El dueño tocó un calcetín sin moverlo (también sin `onChange`: solo se toca, no se mueve). */
  onTap?: (i: number) => void;
  className?: string;
}

/** Los calcetines de alguien en su campo de proporción fija (ver lib/field.ts). Lo usan quien roba (para
 *  elegir), los que miran y el propio dueño (para acomodarlos: arrastrar y girar). */
export function CardField({ count, spots, back, fx, faces, skin, aim = null, offer = null, aimLabel, offerLabel, pickable, onAim, onPick, onChange, onTap, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const editable = !!onChange;
  const touchable = editable || !!onTap;
  const cw = cardW(count);
  // lo que se está moviendo ahora (y lo soltado, hasta que el servidor lo confirme)
  const [live, setLive] = useState<{ i: number; s: Spot } | null>(null);
  const [held, setHeld] = useState<{ i: number; s: Spot } | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  // a0: ángulo del dedo al empezar a girar (se gira lo que se mueve el dedo, esté donde esté el asa)
  const grab = useRef<{ i: number; mode: 'move' | 'turn'; dx: number; dy: number; sx: number; sy: number; moved: boolean; start: Spot; a0: number } | null>(null);

  const near = (a: Spot, b: Spot) => Math.abs(a.x - b.x) < 0.003 && Math.abs(a.y - b.y) < 0.003 && Math.abs(a.r - b.r) < 1.5;
  useEffect(() => {
    if (!held) return;
    if (spots[held.i] && near(spots[held.i], held.s)) return setHeld(null);
    const t = setTimeout(() => setHeld(null), 1500); // por si el servidor no contesta
    return () => clearTimeout(t);
  }, [spots, held]);
  // si cambia la cantidad (te robaron uno), lo elegido ya no es el mismo
  useEffect(() => setSel(null), [count]);
  // tocar fuera del campo suelta el calcetín elegido
  useEffect(() => {
    if (sel === null) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setSel(null);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [sel]);

  const shown = spots.map((s, i) => (live?.i === i ? live.s : held?.i === i ? held.s : s));

  const rect = () => box.current?.getBoundingClientRect();
  const center = (i: number) => {
    const r = rect()!;
    return { x: r.left + shown[i].x * r.width, y: r.top + shown[i].y * r.height };
  };

  const angle = (c: { x: number; y: number }, e: { clientX: number; clientY: number }) => (Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180) / Math.PI;
  const down = (i: number, mode: 'move' | 'turn') => (e: React.PointerEvent) => {
    if (!touchable || e.button > 0) return;
    if (mode === 'turn' && !editable) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const c = center(i);
    grab.current = { i, mode, dx: e.clientX - c.x, dy: e.clientY - c.y, sx: e.clientX, sy: e.clientY, moved: false, start: shown[i], a0: angle(c, e) };
  };
  const frame = useRef(0);
  const move = (e: React.PointerEvent) => {
    const g = grab.current;
    const r = rect();
    if (!g || !r) return;
    if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return;
    g.moved = true;
    if (!editable) return; // solo se toca: no se mueve
    let s: Spot;
    if (g.mode === 'move') {
      s = clampSpot({ x: (e.clientX - g.dx - r.left) / r.width, y: (e.clientY - g.dy - r.top) / r.height, r: g.start.r }, count);
    } else {
      const c = center(g.i);
      let deg = g.start.r + angle(c, e) - g.a0;
      deg = ((((deg + 180) % 360) + 360) % 360) - 180;
      // cerca de derecho se queda derecho
      if (Math.abs(deg) < 5) deg = 0;
      s = { ...g.start, r: Math.round(deg) };
    }
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => setLive({ i: g.i, s }));
  };
  const up = () => {
    const g = grab.current;
    grab.current = null;
    cancelAnimationFrame(frame.current);
    if (!g) return;
    if (!g.moved || !editable) {
      setLive(null);
      if (g.mode === 'move' && !g.moved) {
        if (editable) setSel(g.i);
        onTap?.(g.i);
      }
      return;
    }
    setLive((l) => {
      if (l) {
        setHeld(l);
        onChange!(l.i, l.s);
      }
      return null;
    });
    setSel(g.i);
  };
  // con la rueda del ratón sobre un calcetín, se gira
  const wheel = (i: number) => (e: React.WheelEvent) => {
    if (!editable) return;
    const s = { ...shown[i], r: Math.round(((shown[i].r + (e.deltaY > 0 ? 10 : -10) + 540) % 360) - 180) };
    setHeld({ i, s });
    setSel(i);
    onChange!(i, s);
  };

  return (
    <div className={`cfield-wrap ${className}`}>
      <div
        ref={box}
        className={`cfield ${editable ? 'editable' : ''} ${touchable && !editable ? 'tappable' : ''} ${pickable ? 'pickable' : ''} fx-on-${fx ?? 'ninguno'}`}
        style={{ ['--ratio' as string]: FIELD_RATIO }}
        onMouseLeave={() => onAim?.(null)}
        onPointerMove={touchable ? move : undefined}
        onPointerUp={touchable ? up : undefined}
        onPointerCancel={touchable ? up : undefined}
      >
        <BackFx fx={fx} />
        {shown.map((s, i) => {
          const face = faces?.[i];
          const moving = live?.i === i;
          const tag =
            aim === i && aimLabel ? (
              <span className="card-tag aim-tag">{ico(aimLabel)}</span>
            ) : offer === i && offerLabel ? (
              <span className="card-tag offer-tag">{ico(offerLabel)}</span>
            ) : offer === i ? (
              // sin letrero (lo ve quien ofrece): un anzuelo en la esquina basta
              <span className="offer-mark" aria-hidden>
                <Icon name="steal" />
              </span>
            ) : null;
          const cls = `${pickable ? 'pickable' : ''} ${aim === i ? 'targeted' : ''} ${offer === i ? 'offered' : ''}`;
          return (
            <div
              key={face ? face.id : i}
              className={`cfield-card ${moving ? 'moving' : ''} ${sel === i && editable ? 'sel' : ''} ${s.y < 0.3 ? 'tag-below' : ''}`}
              style={{
                left: `${(s.x - cw / 2) * 100}cqw`,
                top: `${(s.y / FIELD_RATIO - (cw * CARD_RATIO) / 2) * 100}cqw`,
                width: `${cw * 100}cqw`,
                // con letrero va encima de las demás (si no, el letrero queda tapado por la de al lado)
                zIndex: moving ? 80 : sel === i ? 70 : aim === i ? 60 : offer === i && offerLabel ? 55 : i + 1,
                transform: `rotate(${s.r}deg)`,
                ['--unrot' as string]: `${-s.r}deg`,
              }}
              onPointerDown={touchable ? down(i, 'move') : undefined}
              onWheel={editable ? wheel(i) : undefined}
              onMouseEnter={pickable ? () => onAim?.(i) : undefined}
              onClick={pickable ? (e) => onPick?.(i, e.currentTarget.firstElementChild as HTMLElement) : undefined}
            >
              {face ? (
                <CardFace kind={face.kind} skin={face.skin ?? skin} lock className={cls}>
                  {tag}
                </CardFace>
              ) : (
                <CardBack back={back} className={cls}>
                  {tag}
                </CardBack>
              )}
              {editable && sel === i && (
                <span className="cfield-turn" onPointerDown={down(i, 'turn')} aria-hidden>
                  <Icon name="rematch" />
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
