'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Card } from '@pp/engine';
import { BackFx } from './BackFx';
import { CardBack, CardFace } from './bits';
import { Icon, ico } from '@/lib/icons';
import { CARD_RATIO, FIELD_RATIO, canPlace, cardW, clampSpot, placeFree, type Spot } from '@/lib/field';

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
  /** El dueño, en forma libre: arrastra y gira. Se avisa al soltar (o al terminar de girar). Nada de
   *  apilar: si la suelta encima de otras, se corre al hueco permitido más cercano. */
  onChange?: (i: number, s: Spot) => void;
  /** El dueño, en una forma (fila, abanico…): arrastrar cambia su lugar dentro de la forma. */
  onReorder?: (from: number, to: number) => void;
  /** Al reordenar se intercambian los dos (en «Desorden», donde correr a todos parecería barajar). */
  swap?: boolean;
  /** Los ids de las cartas (en orden): mantienen cada una en su sitio mientras se reordena. */
  ids?: string[];
  /** El dueño tocó un calcetín sin moverlo (también sin `onChange`: solo se toca, no se mueve). */
  onTap?: (i: number) => void;
  className?: string;
}

/** Los calcetines de alguien en su campo de proporción fija (ver lib/field.ts). Lo usan quien roba (para
 *  elegir), los que miran y el propio dueño (para acomodarlos: arrastrar y girar). */
export function CardField({ count, spots, back, fx, faces, skin, aim = null, offer = null, aimLabel, offerLabel, pickable, onAim, onPick, onChange, onReorder, swap = false, ids, onTap, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const rotatable = !!onChange;
  const sliding = !onChange && !!onReorder;
  const editable = rotatable || sliding;
  const touchable = editable || !!onTap;
  const cw = cardW(count);
  // lo que se está moviendo ahora (y lo soltado, hasta que el servidor lo confirme)
  const [live, setLive] = useState<{ i: number; s: Spot } | null>(null);
  const [held, setHeld] = useState<{ i: number; s: Spot } | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  // en una forma: la carta `from` va al lugar `to` (mientras se arrastra y hasta que el servidor lo confirma)
  const [slide, setSlideState] = useState<{ from: number; to: number } | null>(null);
  const slideRef = useRef<{ from: number; to: number } | null>(null);
  const setSlide = (x: { from: number; to: number } | null) => {
    slideRef.current = x;
    setSlideState(x);
  };
  const [blocked, setBlocked] = useState(false);
  const idKey = ids?.join(',') ?? '';
  useEffect(() => {
    if (slideRef.current && !grab.current) setSlide(null);
  }, [idKey]);
  useEffect(() => {
    if (!slide || grab.current) return;
    const t = setTimeout(() => setSlide(null), 1500); // por si el servidor no contesta
    return () => clearTimeout(t);
  }, [slide]);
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

  // en qué lugar de la forma va cada carta (con lo que se está reordenando)
  const slotOf = useMemo(() => {
    const ord = Array.from({ length: spots.length }, (_, i) => i);
    if (slide && slide.from < ord.length && slide.to < ord.length) {
      if (swap) [ord[slide.from], ord[slide.to]] = [ord[slide.to], ord[slide.from]];
      else {
        ord.splice(slide.from, 1);
        ord.splice(slide.to, 0, slide.from);
      }
    }
    const out: number[] = [];
    ord.forEach((c, k) => (out[c] = k));
    return out;
  }, [spots.length, slide, swap]);
  const shown = spots.map((_, i) => (live?.i === i ? live.s : held?.i === i ? held.s : spots[slotOf[i]] ?? spots[i]));

  const rect = () => box.current?.getBoundingClientRect();
  const center = (i: number) => {
    const r = rect()!;
    return { x: r.left + shown[i].x * r.width, y: r.top + shown[i].y * r.height };
  };

  const angle = (c: { x: number; y: number }, e: { clientX: number; clientY: number }) => (Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180) / Math.PI;
  const down = (i: number, mode: 'move' | 'turn') => (e: React.PointerEvent) => {
    if (!touchable || e.button > 0) return;
    if (mode === 'turn' && !rotatable) return;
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
      if (sliding) {
        // el lugar de la forma más cercano a donde va el dedo: las demás se corren para dejarlo libre
        const H = 1 / FIELD_RATIO;
        let to = 0;
        spots.forEach((p, k) => {
          if (Math.hypot(p.x - s.x, (p.y - s.y) * H) < Math.hypot(spots[to].x - s.x, (spots[to].y - s.y) * H)) to = k;
        });
        const x = slideRef.current;
        if (x?.from !== g.i || x.to !== to) setSlide({ from: g.i, to });
      }
    } else {
      const c = center(g.i);
      let deg = g.start.r + angle(c, e) - g.a0;
      deg = ((((deg + 180) % 360) + 360) % 360) - 180;
      // cerca de derecho se queda derecho
      if (Math.abs(deg) < 5) deg = 0;
      s = { ...g.start, r: Math.round(deg) };
    }
    if (rotatable) {
      const ok = canPlace(spots, count, g.i, s);
      setBlocked((b) => (b === !ok ? b : !ok));
    }
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => setLive({ i: g.i, s }));
  };
  const up = () => {
    const g = grab.current;
    grab.current = null;
    cancelAnimationFrame(frame.current);
    if (!g) return;
    setBlocked(false);
    if (!g.moved || !editable) {
      setLive(null);
      if (g.mode === 'move' && !g.moved) {
        if (rotatable) setSel(g.i);
        onTap?.(g.i);
      }
      return;
    }
    if (sliding) {
      setLive(null);
      const x = slideRef.current;
      // si cambió de lugar se queda así hasta que llega el orden nuevo
      if (x && x.from !== x.to) {
        onReorder!(x.from, x.to);
        setSlide({ ...x }); // (otro objeto: arranca la espera de respuesta)
      } else setSlide(null);
      return;
    }
    setLive((l) => {
      if (l) {
        // nada de apilar: si tapa o queda tapada, se corre al hueco permitido más cercano
        const s = placeFree(spots, count, l.i, l.s);
        setHeld({ i: l.i, s });
        onChange!(l.i, s);
      }
      return null;
    });
    setSel(g.i);
  };
  // con la rueda del ratón sobre un calcetín, se gira
  const wheel = (i: number) => (e: React.WheelEvent) => {
    if (!rotatable) return;
    const s = placeFree(spots, count, i, { ...shown[i], r: Math.round(((shown[i].r + (e.deltaY > 0 ? 10 : -10) + 540) % 360) - 180) });
    setHeld({ i, s });
    setSel(i);
    onChange!(i, s);
  };

  return (
    <div className={`cfield-wrap ${className}`}>
      <div
        ref={box}
        className={`cfield ${editable ? 'editable' : ''} ${sliding ? 'sliding' : ''} ${touchable && !editable ? 'tappable' : ''} ${pickable ? 'pickable' : ''} fx-on-${fx ?? 'ninguno'}`}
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
              key={ids?.[i] ?? (face ? face.id : i)}
              className={`cfield-card ${moving ? 'moving' : ''} ${moving && blocked ? 'blocked' : ''} ${sel === i && rotatable ? 'sel' : ''} ${s.y < 0.3 ? 'tag-below' : ''}`}
              style={{
                left: `${(s.x - cw / 2) * 100}cqw`,
                top: `${(s.y / FIELD_RATIO - (cw * CARD_RATIO) / 2) * 100}cqw`,
                width: `${cw * 100}cqw`,
                // con letrero va encima de las demás (si no, el letrero queda tapado por la de al lado)
                zIndex: moving ? 80 : sel === i ? 70 : aim === i ? 60 : offer === i && offerLabel ? 55 : (slotOf[i] ?? i) + 1,
                transform: `rotate(${s.r}deg)`,
                ['--unrot' as string]: `${-s.r}deg`,
              }}
              onPointerDown={touchable ? down(i, 'move') : undefined}
              onWheel={rotatable ? wheel(i) : undefined}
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
              {rotatable && sel === i && (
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
