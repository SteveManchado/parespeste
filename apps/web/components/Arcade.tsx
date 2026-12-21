'use client';

// Modo arcade: suavizantes que salen de la lavadora (ver art-src/PLAN-arcade.md).
// La ranura de cada jugador, los botones para usar o robar un suavizante y la animación de cada efecto.

import { useEffect, useRef, useState } from 'react';
import { GENIO_MIN, PESTE_ID, isArcade, itemUsable, type ClientMsg, type GameEvent, type ItemKind, type PublicPlayer, type PublicView } from '@pp/engine';
import { Rich, useT, type T } from '@/lib/i18n';
import { Icon, ico } from '@/lib/icons';
import { Avatar, CardBack } from '@/components/bits';
import { Sock, sockName } from '@/components/Sock';
import { askConfirm } from '@/components/Confirm';
import { buzz, sfx } from '@/lib/sound';

type Send = (m: ClientMsg) => void;

/** Dibujos del modo arcade (public/art/arcade). */
export const arcadeArt = (name: string) => `/art/arcade/${name}.webp`;

export const ITEM_NAME: Record<ItemKind, string> = { genio: 'Genio', centrifugado: 'Centrifugado', gancho: 'Gancho' };
export const ITEM_TEXT: Record<ItemKind, string> = {
  genio: 'Elige 3 de tus calcetines: el genio trae sus parejas desde otros cestos o la lavadora',
  centrifugado: 'Cada jugador mete un calcetín al azar en la lavadora y le sale otro. Los pares se guardan solos',
  gancho: 'Elige a alguien: ves su cesto y te llevas la pareja de uno de tus calcetines',
};

/** Qué hace cada suavizante, contado para quien lo ve usar (no para quien lo usa). */
const ITEM_SEEN: Record<ItemKind, string> = {
  genio: 'El genio trae la pareja de 3 de sus calcetines, desde otros cestos o la lavadora',
  centrifugado: 'Cada jugador mete un calcetín al azar en la lavadora y le sale otro. Los pares se guardan solos',
  gancho: 'Mira un cesto y se lleva la pareja de uno de sus calcetines',
};

export const arcadeOn = (view: Pick<PublicView, 'settings'>) => isArcade(view.settings);

/** Un dibujo del modo arcade. */
export function ArcadeArt({ name, size, className = '' }: { name: string; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`arcade-art ${className}`} src={arcadeArt(name)} alt="" aria-hidden width={size} height={size} draggable={false} />;
}

/** Insignia en la ficha de quien tiene un suavizante (tendido = recién lavado, aún no se puede robar). */
export function SeatItem({ p }: { p: PublicPlayer }) {
  const t = useT();
  if (!p.item) return null;
  const label = p.item.fresh ? t('Suavizante recién lavado: todavía no se puede robar') : t('Tiene un suavizante');
  return (
    <span className={`seat-item ${p.item.fresh ? 'fresh' : ''}`} title={label} aria-label={label} role="img">
      <ArcadeArt name={p.item.fresh ? 'bottle-dry' : 'seat-badge'} />
    </span>
  );
}

/** Tu ranura en el estante: qué suavizante tienes. Al tocarla te explica qué hace. */
export function ItemSlot({ me, onOpen }: { me: PublicPlayer; onOpen: () => void }) {
  const t = useT();
  const it = me.item;
  const label = it?.kind ? t(ITEM_NAME[it.kind]) : t('Suavizante');
  return (
    <button
      type="button"
      className={`tool tool-item ${it ? 'full' : 'empty'} ${it?.fresh ? 'fresh' : ''}`}
      title={it ? (it.fresh ? t('Se está secando: lo podrás usar en tu próximo turno') : t('Úsalo al empezar tu turno, en lugar de robar')) : t('Sin suavizante: a veces sale uno de la lavadora')}
      onClick={() => {
        sfx.select();
        onOpen();
      }}
    >
      <span className="slot-ico" aria-hidden>
        {it ? <ArcadeArt name={it.fresh ? 'bottle-dry' : it.kind ?? 'bottle'} /> : null}
      </span>
      <span className="tool-lbl">{label}</span>
    </button>
  );
}

/**
 * Lo que puede hacer quien roba con los suavizantes, en lugar de robar un calcetín: usar el suyo o
 * llevarse el de su víctima. Va debajo del cesto del robado.
 */
export function ArcadeBar({ view, send, arranging, onUse }: { view: PublicView; send: Send; arranging: boolean; onUse: () => void }) {
  const t = useT();
  const me = view.players.find((p) => p.id === view.you);
  const victim = view.players.find((p) => p.id === view.victimId);
  if (!me || !victim || view.robberId !== view.you || view.step !== 'steal') return null;
  const mine = me.item;
  const usable = !!mine?.kind && !mine.fresh && itemUsable(mine.kind, view.hand);
  const canGrab = !arranging && !mine && !!victim.item && !victim.item.fresh;
  if (!mine && !victim.item) return null;
  return (
    <div className="arcade-bar" role="toolbar" aria-label={t('Suavizantes')}>
      {mine?.kind && (
        <button
          type="button"
          className={`btn item-use ${usable ? 'pulse' : 'ghost'}`}
          aria-disabled={!usable}
          title={usable ? t(ITEM_TEXT[mine.kind]) : mine.kind === 'genio' ? t('El Genio necesita al menos 3 calcetines que no sean La Peste') : t('Ahora no puedes usar este suavizante')}
          onClick={() => {
            if (!usable) {
              sfx.nope();
              return;
            }
            sfx.select();
            onUse();
          }}
        >
          <ArcadeArt name={mine.kind} />
          <span>{t('Usar {item}', { item: t(ITEM_NAME[mine.kind]) })}</span>
        </button>
      )}
      {victim.item &&
        (canGrab ? (
          <button
            type="button"
            className="btn ghost item-grab"
            onClick={async () => {
              const ok = await askConfirm(t('¿Robarle el suavizante a {name}? Gastas tu turno: no robas ningún calcetín', { name: victim.name }), {
                icon: '🧴',
                yes: t('Robar suavizante'),
                no: t('Mejor no'),
              });
              if (ok) send({ t: 'grab' });
            }}
          >
            <ArcadeArt name="snatch" />
            <span>{t('Robar su suavizante')}</span>
          </button>
        ) : (
          <span className="item-note">
            <ArcadeArt name={victim.item.fresh ? 'bottle-dry' : 'seat-badge'} />
            {victim.item.fresh
              ? t('El suavizante de {name} está recién lavado: todavía no se puede robar', { name: victim.name })
              : mine
                ? t('Para robar el suavizante de {name} tu ranura debe estar vacía', { name: victim.name })
                : t('Cuando ponga sus calcetines en la mesa podrás robarle el suavizante')}
          </span>
        ))}
    </div>
  );
}

/**
 * Ventana del suavizante. Sin `canUse` solo explica qué es (al tocar tu ranura); con él, eliges y lo usas:
 * Genio = 3 de tus calcetines, Gancho = a quién, Centrifugado = sin elegir.
 */
export function ItemModal({ view, send, canUse, onClose }: { view: PublicView; send: Send; canUse: boolean; onClose: () => void }) {
  const t = useT();
  const me = view.players.find((p) => p.id === view.you);
  const kind = me?.item?.kind;
  const [picked, setPicked] = useState<string[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  // si ya no se puede usar (se acabó el turno, te lo robaron…) la ventana se cierra sola
  useEffect(() => {
    if (canUse && !kind) onClose();
  }, [canUse, kind, onClose]);
  const rivals = view.players.filter((p) => p.id !== view.you && !p.out && !p.left && p.count > 0);
  const socks = view.hand.filter((c) => c.kind !== PESTE_ID);
  const ready = !canUse ? false : kind === 'genio' ? picked.length === GENIO_MIN : kind === 'gancho' ? !!target : true;
  const use = () => {
    if (!ready || !kind) return;
    buzz(30);
    if (kind === 'genio') send({ t: 'item', cards: picked });
    else if (kind === 'gancho') send({ t: 'item', target: target! });
    else send({ t: 'item' });
    onClose();
  };

  return (
    <div className="modal-backdrop item-backdrop" onClick={onClose}>
      <div className="modal panel item-modal" role="dialog" aria-label={kind ? t(ITEM_NAME[kind]) : t('Suavizante')} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-x" onClick={onClose} aria-label={t('Cerrar')}>
          <Icon name="close" />
        </button>
        <div className="item-head">
          <ArcadeArt name={kind ?? 'slot-empty'} className="item-hero" />
          <div>
            <h2>{kind ? t(ITEM_NAME[kind]) : t('Suavizante')}</h2>
            <p className="muted">
              {kind ? t(ITEM_TEXT[kind]) : t('A veces el calcetín que sacas de la lavadora trae un suavizante. Solo tú sabes cuál es')}
            </p>
          </div>
        </div>
        {!canUse && (
          <ul className="item-rules">
            <li>
              <ArcadeArt name="bottle-dry" />
              <span>{t('Recién lavado: lo usas desde tu próximo turno. Mientras se seca nadie te lo puede robar')}</span>
            </li>
            <li>
              <ArcadeArt name="bolt" />
              <span>{t('Usarlo gasta tu turno: en lugar de robar un calcetín')}</span>
            </li>
            <li>
              <ArcadeArt name="snatch" />
              <span>{t('Si lo guardas, quien te robe puede llevárselo en lugar de un calcetín')}</span>
            </li>
          </ul>
        )}
        {canUse && kind === 'genio' && (
          <>
            <p className="item-ask">{ico(t('🧞 Elige 3 calcetines ({n}/3)', { n: picked.length }))}</p>
            <div className="item-socks">
              {socks.map((c) => {
                const on = picked.includes(c.id);
                return (
                  <button
                    type="button"
                    key={c.id}
                    className={`item-sock ${on ? 'on' : ''}`}
                    aria-pressed={on}
                    aria-label={t(sockName(c.kind))}
                    onClick={() => {
                      sfx.select();
                      setPicked((p) => (on ? p.filter((x) => x !== c.id) : p.length < GENIO_MIN ? [...p, c.id] : [...p.slice(1), c.id]));
                    }}
                  >
                    <Sock kind={c.kind} />
                  </button>
                );
              })}
            </div>
          </>
        )}
        {canUse && kind === 'gancho' && (
          <>
            <p className="item-ask">{ico(t('🪝 ¿El cesto de quién?'))}</p>
            <div className="item-targets">
              {rivals.map((p) => (
                <button type="button" key={p.id} className={`item-target ${target === p.id ? 'on' : ''}`} aria-pressed={target === p.id} onClick={() => (sfx.select(), setTarget(p.id))}>
                  <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={40} />
                  <b>{p.name}</b>
                  <small className="muted">{t('{n} calcetines', { n: p.count })}</small>
                </button>
              ))}
            </div>
          </>
        )}
        <div className="actions item-actions">
          {canUse ? (
            <>
              <button type="button" className="btn ghost" onClick={onClose}>
                {t('Ahora no')}
              </button>
              <button type="button" className={`btn ${ready ? 'pulse' : ''}`} disabled={!ready} onClick={use}>
                {kind ? t('Usar {item}', { item: t(ITEM_NAME[kind]) }) : t('Usar')}
              </button>
            </>
          ) : (
            <button type="button" className="btn" onClick={onClose}>
              {t('Entendido')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- lo que pasa con los suavizantes (escena del efecto, aviso y narrador) ----------

type ItemEv = Extract<GameEvent, { type: 'item' | 'grab' | 'use' }>;
type UseEv = Extract<GameEvent, { type: 'use' }>;

export function isItemEvent(e: GameEvent): e is ItemEv {
  return e.type === 'item' || e.type === 'grab' || e.type === 'use';
}

/** Cómo vive cada uno un suavizante: quien lo lanza, a quien le toca (le quitan o le revuelven) o quien mira. */
export type ItemRole = 'caster' | 'victim' | 'watch';
export function itemRole(e: UseEv, you: string): ItemRole {
  if (e.by === you) return 'caster';
  if (e.item === 'gancho' && e.target === you) return 'victim';
  if (e.item === 'genio' && e.took?.some((x) => x.from === you)) return 'victim';
  if (e.item === 'centrifugado' && e.spin?.some((x) => x.id === you)) return 'victim';
  return 'watch';
}

/** Resumen en una línea de lo que hizo un suavizante (para el narrador y el chat). */
function itemUseSummary(e: UseEv, you: string, name: (id: string) => string, t: T): string {
  const who = (id: string) => (id === you ? t('Tú') : name(id));
  const sock = (k: string) => t(sockName(k));
  const took = e.took ?? [];
  if (e.item === 'genio') {
    if (!took.length) return t('El genio no encontró ninguna pareja');
    return took.map((x) => t('{sock} de {name}', { sock: sock(x.kind), name: x.from === 'pile' ? t('la lavadora') : who(x.from) })).join(' · ');
  }
  if (e.item === 'gancho') {
    if (!took.length) return t('No pescó nada');
    return e.target === you ? t('Te quitó tu {sock}', { sock: sock(took[0].kind) }) : t('Pescó la pareja de {sock}', { sock: sock(took[0].kind) });
  }
  const spin = e.spin ?? [];
  const mine = spin.find((x) => x.id === you && x.gave && x.got);
  const got = spin.filter((x) => x.pairs.length);
  const parts: string[] = [];
  if (mine) parts.push(t('Metiste {a} y te salió {b}', { a: sock(mine.gave!), b: sock(mine.got!) }));
  parts.push(got.length ? t('Pares nuevos: {list}', { list: got.map((x) => `${who(x.id)} +${x.pairs.length}`).join(', ') }) : t('Nadie juntó pares'));
  return parts.join(' · ');
}

/** Texto de un evento de suavizante: título, detalle y dibujo (null = no se anuncia). */
export function itemEventText(e: ItemEv, you: string, name: (id: string) => string, t: T): { art: string; title: string; sub?: string; me: boolean } | null {
  switch (e.type) {
    case 'item':
      if (e.lost) return e.by === you ? { art: 'splash', title: t('Ya tenías un suavizante: este se derramó'), me: true } : null;
      if (e.by === you && e.kind)
        return { art: e.kind, title: t('¡Tu calcetín traía un suavizante: {item}!', { item: t(ITEM_NAME[e.kind]) }), sub: t('Se está secando: lo podrás usar en tu próximo turno'), me: true };
      return { art: 'card-bottle', title: t('{name} sacó un suavizante', { name: name(e.by) }), me: false };
    case 'grab':
      return {
        art: 'snatch',
        title: e.victim === you ? t('{name} te robó el suavizante', { name: name(e.robber) }) : e.robber === you ? t('Le robaste el suavizante a {name}', { name: name(e.victim) }) : t('{a} le robó el suavizante a {b}', { a: name(e.robber), b: name(e.victim) }),
        me: e.robber === you || e.victim === you,
      };
    case 'use':
      return { art: e.item, title: itemUseTitle(e, you, name, t), sub: itemUseSummary(e, you, name, t), me: itemRole(e, you) !== 'watch' };
  }
}

function itemUseTitle(e: UseEv, you: string, name: (id: string) => string, t: T): string {
  const mine = e.by === you;
  if (e.item === 'genio') return mine ? t('¡Tus deseos se cumplieron!') : t('¡{name} usó el Genio!', { name: name(e.by) });
  if (e.item === 'gancho') {
    if (mine) return t('Gancho en el cesto de {name}', { name: e.target ? name(e.target) : '' });
    if (e.target === you) return t('¡{name} te lanzó el Gancho!', { name: name(e.by) });
    return t('{a} lanzó el Gancho a {b}', { a: name(e.by), b: e.target ? name(e.target) : '' });
  }
  return mine ? t('¡Centrifugado!') : t('¡{name} centrifugó la lavadora!', { name: name(e.by) });
}

type Queued = { ev: ItemEv; outs: string[] };

/** Cuánto dura la escena de cada suavizante (luego se cierra sola; «Entendido» la cierra antes). */
function sceneMs(e: UseEv, you: string): number {
  if (e.item === 'genio') return 5200 + (e.took?.length ?? 0) * 700;
  if (e.item === 'gancho') return e.by === you && e.seen ? 7600 : 6200;
  return 6200 + (e.spin?.length ?? 0) * 250;
}

/**
 * Lo que pasa con los suavizantes, en el centro de la mesa. Que salga uno o que lo roben: un aviso corto.
 * Que lo usen: una escena que todos ven (quien lo lanza, a quien le toca y quien mira), con de dónde sale
 * cada calcetín y un resumen al final.
 */
export function ItemBurst({ view }: { view: PublicView }) {
  const t = useT();
  const last = useRef<number | null>(null);
  const [cur, setCur] = useState<(Queued & { key: number }) | null>(null);
  const queue = useRef<Queued[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? t('Alguien');

  const showNext = () => {
    if (timer.current) clearTimeout(timer.current);
    const q = queue.current.shift();
    if (!q) {
      setCur(null);
      timer.current = null;
      return;
    }
    const ev = q.ev;
    setCur({ ...q, key: ev.seq });
    if (ev.type === 'use' || (ev.type === 'item' && ev.by === view.you)) sfx.pair();
    timer.current = setTimeout(showNext, ev.type === 'use' ? sceneMs(ev, view.you) : 2400);
  };

  useEffect(() => {
    const evs = view.events;
    if (last.current === null) {
      last.current = evs.length ? evs[evs.length - 1].seq : 0;
      return;
    }
    const news = evs.filter((e) => e.seq > last.current!);
    if (!news.length) return;
    last.current = news[news.length - 1].seq;
    const items: Queued[] = [];
    news.forEach((e, i) => {
      if (!isItemEvent(e) || !itemEventText(e, view.you, name, t)) return;
      // quién se quedó sin calcetines por este suavizante (hasta el turno siguiente)
      const outs: string[] = [];
      if (e.type === 'use') {
        for (const x of news.slice(i + 1)) {
          if (x.type === 'turn' || isItemEvent(x)) break;
          if (x.type === 'out') outs.push(x.id);
        }
      }
      items.push({ ev: e, outs });
    });
    if (!items.length) return;
    queue.current.push(...items);
    if (!timer.current) showNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.events]);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  if (!cur) return null;
  const ev = cur.ev;
  if (ev.type === 'use') return <ItemScene key={cur.key} view={view} ev={ev} outs={cur.outs} onClose={showNext} />;
  const txt = itemEventText(ev, view.you, name, t);
  if (!txt) return null;
  return (
    <div className={`item-burst ${ev.type}`} key={cur.key} role="status" aria-live="polite">
      <div className="ib-art">
        <ArcadeArt name="pop" className="ib-back" />
        <ArcadeArt name={txt.art} className="ib-main" />
      </div>
      <b className="ib-title">{ico(txt.title)}</b>
      {txt.sub && <span className="ib-sub">{txt.sub}</span>}
    </div>
  );
}

/** Escena de un suavizante usado: cada calcetín viaja de donde estaba a quien lo usó, y al final, el resumen. */
function ItemScene({ view, ev, outs, onClose }: { view: PublicView; ev: UseEv; outs: string[]; onClose: () => void }) {
  const t = useT();
  const you = view.you;
  const pl = (id: string) => view.players.find((p) => p.id === id);
  const name = (id: string) => pl(id)?.name ?? t('Alguien');
  const role = itemRole(ev, you);
  const took = ev.took ?? [];
  const spin = ev.spin ?? [];
  const ms = sceneMs(ev, you);

  /** Un jugador (o la lavadora) con su nombre. */
  const Who = ({ id, small }: { id: string; small?: boolean }) => {
    if (id === 'pile')
      return (
        <span className={`fx-who pile ${small ? 'small' : ''}`}>
          <ArcadeArt name="washer-out" className="fx-washer-mini" />
          <small>{t('Lavadora')}</small>
        </span>
      );
    const p = pl(id);
    return (
      <span className={`fx-who ${id === you ? 'me' : ''} ${small ? 'small' : ''}`}>
        {p ? <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={small ? 26 : 40} /> : null}
        <small>{id === you ? t('Tú') : name(id)}</small>
      </span>
    );
  };

  // el balance de cada uno: pares que guardó y calcetines que perdió
  const tally = new Map<string, { pairs: number; lost: number }>();
  const add = (id: string, pairs: number, lost: number) => {
    const x = tally.get(id) ?? { pairs: 0, lost: 0 };
    tally.set(id, { pairs: x.pairs + pairs, lost: x.lost + lost });
  };
  if (ev.item === 'centrifugado') for (const x of spin) x.pairs.length && add(x.id, x.pairs.length, 0);
  else if (took.length) {
    add(ev.by, took.length, 0);
    for (const x of took) add(x.from, 0, 1);
  }
  const rows = ev.item === 'genio' ? took.length : ev.item === 'centrifugado' ? spin.length : 1;
  const sumAt = ev.item === 'genio' ? 0.6 + rows * 0.7 + 0.4 : ev.item === 'centrifugado' ? 1.6 + rows * 0.25 : 1.8;

  const tag = role === 'caster' ? t('Tu suavizante') : role === 'victim' ? t('Te toca') : t('Mirando');
  const fly = (kind: string, i: number, hit?: boolean) => (
    <span className={`fx-path ${hit ? 'hit' : ''}`} style={{ ['--d' as string]: `${0.6 + i * 0.7}s` }}>
      <span className="fx-fly">
        <Sock kind={kind} />
      </span>
    </span>
  );

  return (
    <div className="fx-backdrop" onClick={onClose}>
      <div
        className={`fx-scene ${ev.item} role-${role}`}
        role="dialog"
        aria-live="polite"
        aria-label={itemUseTitle(ev, you, name, t)}
        style={{ ['--ms' as string]: `${ms}ms`, ['--sum' as string]: `${sumAt}s` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="fx-head">
          <span className="fx-art">
            <ArcadeArt name={ev.item === 'centrifugado' ? 'whirl' : 'pop'} className="fx-art-back" />
            <ArcadeArt name={ev.item} className="fx-art-main" />
          </span>
          <div>
            <span className={`fx-tag ${role}`}>{tag}</span>
            <b className="fx-title">{ico(itemUseTitle(ev, you, name, t))}</b>
            {(role !== 'caster' || ev.item === 'centrifugado') && <span className="fx-sub">{t(ITEM_SEEN[ev.item])}</span>}
          </div>
        </div>

        {ev.item === 'genio' && (
          <ol className="fx-rows">
            {took.map((x, i) => (
              <li key={i} className={`fx-row ${x.from === you ? 'hit' : ''}`} style={{ ['--d' as string]: `${0.4 + i * 0.7}s` }}>
                <Who id={x.from} />
                {fly(x.kind, i, x.from === you)}
                <Who id={ev.by} />
                {x.from === you && <span className="fx-note">{t('Te quitó tu {sock}', { sock: t(sockName(x.kind)) })}</span>}
              </li>
            ))}
            {took.length < GENIO_MIN && (
              <li className="fx-row miss" style={{ ['--d' as string]: `${0.4 + took.length * 0.7}s` }}>
                <ArcadeArt name="smoke" />
                <span>{t('{n} deseos se quedaron sin pareja', { n: GENIO_MIN - took.length })}</span>
              </li>
            )}
          </ol>
        )}

        {ev.item === 'gancho' && (
          <>
            <div className={`fx-row hook ${ev.target === you ? 'hit' : ''}`} style={{ ['--d' as string]: '0.3s' }}>
              <Who id={ev.target ?? ''} />
              {took[0] ? (
                fly(took[0].kind, 0, ev.target === you)
              ) : (
                <span className="fx-path empty">
                  <ArcadeArt name="hook" className="fx-hook-miss" />
                </span>
              )}
              <Who id={ev.by} />
              {took[0] && (
                <span className="fx-note">
                  {ev.target === you ? t('Te quitó tu {sock}', { sock: t(sockName(took[0].kind)) }) : t('Se llevó {sock}', { sock: t(sockName(took[0].kind)) })}
                </span>
              )}
            </div>
            {ev.seen && (
              <div className="fx-seen">
                <small>{t('Su cesto (solo lo ves tú)')}</small>
                <span className="fx-socks">
                  {ev.seen.map((k, i) => (
                    <span key={i} className={took[0]?.kind === k ? 'took' : ''}>
                      <Sock kind={k} />
                    </span>
                  ))}
                </span>
              </div>
            )}
            {!took.length && <p className="fx-miss">{t('No pescó nada: no tenía ninguna pareja de sus calcetines')}</p>}
          </>
        )}

        {ev.item === 'centrifugado' && (
          <>
            <div className="fx-washer" aria-hidden>
              <ArcadeArt name="whirl" className="fx-whirl" />
              <ArcadeArt name="washer-frenzy" className="fx-washer-main" />
            </div>
            <ul className="fx-spin">
              <li className="fx-spin-head" aria-hidden>
                <span />
                <small>{t('Metió → Le salió')}</small>
                <small>{t('Pares')}</small>
              </li>
              {spin.map((x, i) => {
                const back = pl(x.id)?.cosmetics.back;
                return (
                  <li key={x.id} className={x.id === you ? 'me' : ''} style={{ ['--d' as string]: `${0.8 + i * 0.25}s` }}>
                    <Who id={x.id} small />
                    <span className="fx-swap">
                      {x.gave ? <Sock kind={x.gave} /> : <CardBack back={back} className="fx-back" />}
                      <span className="fx-arrow" aria-hidden>
                        ↻
                      </span>
                      {x.got ? <Sock kind={x.got} /> : <CardBack back={back} className="fx-back" />}
                    </span>
                    <span className="fx-got">
                      {x.pairs.length ? x.pairs.map((k, j) => <Sock key={j} kind={k} />) : <span className="muted">—</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        <div className="fx-sum">
          <b>{t('Resumen')}</b>
          {tally.size ? (
            <ul>
              {[...tally.entries()].map(([id, x]) => (
                <li key={id} className={id === you ? 'me' : ''}>
                  <Who id={id} small />
                  {x.pairs > 0 && (
                    <span className="fx-delta up" aria-label={t('{n} pares', { n: x.pairs })}>
                      +{x.pairs} <ArcadeArt name="pairs-fan" />
                    </span>
                  )}
                  {x.lost > 0 && (
                    <span className="fx-delta down" aria-label={t('{n} calcetines', { n: x.lost })}>
                      −{x.lost} {ico('🧦')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{ev.item === 'centrifugado' ? t('Nadie juntó pares') : t('Nadie perdió nada')}</p>
          )}
          {outs.map((id) => (
            <p key={id} className="fx-out">
              {ico(id === you ? t('🎉 ¡Te quedaste sin calcetines!') : t('🎉 ¡{name} se quedó sin calcetines!', { name: name(id) }))}
            </p>
          ))}
        </div>

        <div className="fx-foot">
          <span className="fx-timer" aria-hidden />
          <button type="button" className="btn small" onClick={onClose}>
            {t('Entendido')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Una línea para el historial del chat (o null). */
export function itemLogText(e: GameEvent, you: string, name: (id: string) => string, t: T): string | null {
  if (!isItemEvent(e)) return null;
  const x = itemEventText(e, you, name, t);
  if (!x) return null;
  return e.type === 'use' && x.sub ? `🧴 ${x.title} · ${x.sub}` : `🧴 ${x.title}`;
}

/** Elige el modo de juego en la sala de espera. */
export function ModePicker({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (m: 'clasico' | 'arcade') => void }) {
  const t = useT();
  const modes: { id: string; name: string; text: string; soon?: boolean }[] = [
    { id: 'clasico', name: 'Clásico', text: 'Roba, junta pares y no te quedes con La Peste' },
    { id: 'arcade', name: 'Arcade', text: 'De la lavadora salen suavizantes con poderes' },
    { id: 'duelo', name: 'Duelo', text: 'Uno contra uno, al mejor de 3', soon: true },
    { id: 'equipos', name: 'Equipos', text: 'Juega en pareja contra otros equipos', soon: true },
  ];
  return (
    <div className="gm-pick" role="radiogroup" aria-label={t('Modo de juego')}>
      {modes.map((m) => {
        const on = value === m.id;
        return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={on}
            className={`gm-card ${on ? 'on' : ''} ${m.soon ? 'soon' : ''}`}
            disabled={disabled || m.soon}
            title={t(m.text)}
            onClick={() => !m.soon && onChange(m.id as 'clasico' | 'arcade')}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/art/modos/${m.id}.webp`} alt="" aria-hidden draggable={false} />
            <span className="gm-name">{t(m.name)}</span>
            {m.soon && <span className="gm-soon">{t('Pronto')}</span>}
          </button>
        );
      })}
      <p className="gm-text muted">
        <Rich text={t(modes.find((m) => m.id === value)?.text ?? modes[0].text)} />
        {value === 'arcade' && (
          <>
            <br />
            <small>{t('Por ahora no cuenta para el ranking ni los retos: solo ganas pelusas')}</small>
          </>
        )}
      </p>
    </div>
  );
}
