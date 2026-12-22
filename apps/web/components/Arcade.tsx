'use client';

// Modo arcade: suavizantes que salen de la lavadora (ver art-src/PLAN-arcade.md).
// La ranura de cada jugador, los botones para usar o robar un suavizante y la animación de cada efecto.

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CICLO_MIN, GENIO_MIN, PESTE_ID, isArcade, itemUsable, type ClientMsg, type GameEvent, type ItemKind, type PublicPlayer, type PublicView } from '@pp/engine';
import { Rich, useT, type T } from '@/lib/i18n';
import { Icon, ico } from '@/lib/icons';
import { Avatar, CardBack, CardFace } from '@/components/bits';
import { Sock, sockName } from '@/components/Sock';
import { askConfirm } from '@/components/Confirm';
import { buzz, sfx } from '@/lib/sound';

type Send = (m: ClientMsg) => void;

/** Dibujos del modo arcade (public/art/arcade). */
// el Duende y el Cambio de ciclo usan, por ahora, otros dibujos (hasta que tengan el suyo: art-src/PROMPTS-arcade.md)
export const arcadeArt = (name: string) => `/art/arcade/${name}.webp`;

export const ITEM_NAME: Record<ItemKind, string> = { genio: 'Genio', centrifugado: 'Centrifugado', gancho: 'Gancho', duende: 'Duende', ciclo: 'Cambio de ciclo' };
export const ITEM_TEXT: Record<ItemKind, string> = {
  genio: 'Elige 3 de tus calcetines: el genio trae sus parejas desde otros cestos o la lavadora',
  centrifugado: 'Todos los calcetines de todos los cestos entran a la lavadora y se revuelven: a cada uno le vuelven tantos como tenía. Los pares se guardan solos',
  gancho: 'Elige a alguien: ves su cesto boca arriba y te llevas el que quieras. Si hace par con uno tuyo se guarda; si no, te lo quedas',
  duende: 'Elige uno de tus calcetines (también La Peste): el duende lo esconde en el cesto de alguien al azar o en la lavadora',
  ciclo: 'La ronda gira al revés: quien te robaba pasa a ser tu víctima, y a quien le robabas ahora te roba a ti',
};

/** Qué hace cada suavizante, contado para quien lo ve usar (no para quien lo usa). */
const ITEM_SEEN: Record<ItemKind, string> = {
  genio: 'El genio trae la pareja de 3 de sus calcetines, desde otros cestos o la lavadora',
  centrifugado: 'Todos los calcetines de todos los cestos entran a la lavadora y se revuelven: a cada uno le vuelven tantos como tenía. Los pares se guardan solos',
  gancho: 'Mira un cesto boca arriba y se lleva el calcetín que elija. Si le hace par se guarda; si no, se lo queda',
  duende: 'Esconde uno de sus calcetines en el cesto de alguien al azar o en la lavadora. Si le hace par a quien lo recibe, se le guarda',
  ciclo: 'La ronda gira al revés: ahora cada uno le roba a su otro vecino',
};

export const arcadeOn = (view: Pick<PublicView, 'settings'>) => isArcade(view.settings);

/** Quiénes siguen en juego (con calcetines), en el orden de la mesa. */
const playingOf = (view: PublicView) => view.players.filter((p) => !p.out && !p.left && p.count > 0);
/** Por qué no se puede usar un suavizante ahora. */
const unusableText = (kind: ItemKind, t: T) =>
  kind === 'genio' ? t('El Genio necesita al menos 3 calcetines que no sean La Peste') : kind === 'ciclo' ? t('Con dos jugadores el sentido no cambia nada') : t('Ahora no puedes usar este suavizante');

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
  const usable = !!mine?.kind && !mine.fresh && itemUsable(mine.kind, view.hand, playingOf(view).length);
  const canGrab = !arranging && !mine && !!victim.item && !victim.item.fresh;
  if (!mine && !victim.item) return null;
  return (
    <div className="arcade-bar" role="toolbar" aria-label={t('Suavizantes')}>
      {mine?.kind && (
        <button
          type="button"
          className={`btn item-use ${usable ? 'pulse' : 'ghost'}`}
          aria-disabled={!usable}
          title={usable ? t(ITEM_TEXT[mine.kind]) : unusableText(mine.kind, t)}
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
 * Genio = 3 de tus calcetines, Gancho = a quién, Duende = un calcetín tuyo y adónde, Cambio de ciclo y Centrifugado = sin elegir.
 */
export function ItemModal({ view, send, canUse, onClose }: { view: PublicView; send: Send; canUse: boolean; onClose: () => void }) {
  const t = useT();
  const me = view.players.find((p) => p.id === view.you);
  const kind = me?.item?.kind;
  const [picked, setPicked] = useState<string[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  const [dest, setDest] = useState<'player' | 'pile' | null>(null);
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
  const ready = !canUse
    ? false
    : kind === 'genio'
      ? picked.length === GENIO_MIN
      : kind === 'gancho'
        ? !!target
        : kind === 'duende'
          ? picked.length === 1 && !!dest
          : true;
  const use = () => {
    if (!ready || !kind) return;
    buzz(30);
    if (kind === 'genio') send({ t: 'item', cards: picked });
    else if (kind === 'gancho') send({ t: 'item', target: target! });
    else if (kind === 'duende') send({ t: 'item', cards: picked, to: dest! });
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
                    <Sock kind={c.kind} skin={c.skin} />
                  </button>
                );
              })}
            </div>
          </>
        )}
        {canUse && kind === 'duende' && (
          <>
            <p className="item-ask">{ico(t('🧦 ¿Qué calcetín se lleva el duende?'))}</p>
            <div className="item-socks">
              {view.hand.map((c) => {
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
                      setPicked(on ? [] : [c.id]);
                    }}
                  >
                    <Sock kind={c.kind} skin={c.skin} />
                  </button>
                );
              })}
            </div>
            <p className="item-ask">{ico(t('📍 ¿Adónde lo esconde?'))}</p>
            <div className="item-targets item-dest">
              <button type="button" className={`item-target ${dest === 'player' ? 'on' : ''}`} aria-pressed={dest === 'player'} onClick={() => (sfx.select(), setDest('player'))}>
                <span className="item-dest-faces" aria-hidden>
                  {rivals.slice(0, 4).map((p) => (
                    <Avatar key={p.id} emoji={p.avatar} frame={p.cosmetics.frame} size={28} />
                  ))}
                </span>
                <b>{t('A alguien al azar')}</b>
                <small className="muted">{t('Si le hace par, se le guarda')}</small>
              </button>
              <button type="button" className={`item-target ${dest === 'pile' ? 'on' : ''}`} aria-pressed={dest === 'pile'} onClick={() => (sfx.select(), setDest('pile'))}>
                <ArcadeArt name="washer-in" className="item-dest-washer" />
                <b>{t('A la lavadora')}</b>
                <small className="muted">{t('Puede salirle a cualquiera… también a ti')}</small>
              </button>
            </div>
          </>
        )}
        {canUse && kind === 'ciclo' && <CicloPreview view={view} />}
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
  if ((e.item === 'gancho' || e.item === 'duende') && e.target === you) return 'victim';
  if (e.item === 'genio' && e.took?.some((x) => x.from === you)) return 'victim';
  if (e.item === 'centrifugado' && e.spin?.some((x) => x.id === you)) return 'victim';
  if (e.item === 'ciclo' && e.ring?.includes(you)) return 'victim';
  return 'watch';
}

/** Resumen en una línea de lo que hizo un suavizante (para el narrador y el chat). */
function itemUseSummary(e: UseEv, you: string, name: (id: string) => string, t: T): string {
  const who = (id: string) => (id === you ? t('Tú') : name(id));
  const sock = (k: string) => t(sockName(k));
  const took = e.took ?? [];
  if (e.item === 'genio') {
    if (!took.length) return t('El genio no encontró ninguna pareja');
    return took
      .map((x) => {
        const from = x.from === 'pile' ? t('la lavadora') : who(x.from);
        return x.kind ? t('{sock} de {name}', { sock: sock(x.kind), name: from }) : t('Un calcetín de {name}', { name: from });
      })
      .join(' · ');
  }
  if (e.item === 'ciclo') return cicloNote(e, you, name, t).join(' · ');
  if (e.item === 'gancho') return hookNote(e, you, t);
  if (e.item === 'duende') return duendeNote(e, you, name, t);
  const spin = e.spin ?? [];
  const mine = spin.find((x) => x.id === you && x.gave && x.got);
  const got = spin.filter((x) => x.pairs.length);
  const parts: string[] = [];
  const peste = mine && spinPeste(mine);
  if (peste) parts.push(t(peste));
  parts.push(got.length ? t('Pares nuevos: {list}', { list: got.map((x) => `${who(x.id)} +${x.pairs.length}`).join(', ') }) : t('Nadie juntó pares'));
  return parts.join(' · ');
}

/** Con el Centrifugado: si te salió La Peste o te libraste de ella (null si nada cambió). */
function spinPeste(x: { gave?: string[]; got?: string[] }): string | null {
  const had = !!x.gave?.includes(PESTE_ID);
  const has = !!x.got?.includes(PESTE_ID);
  if (has && !had) return '🪰 ¡Te salió La Peste!';
  if (had && !has) return '😮‍💨 ¡Te libraste de La Peste!';
  return null;
}

/** Qué se llevó el Gancho, contado según quién lo lee. */
function hookNote(e: UseEv, you: string, t: T): string {
  const sock = (k: string) => t(sockName(k));
  const paired = !!e.took?.length;
  if (e.by === you) {
    if (!e.card) return '';
    if (paired) return t('Te llevaste {sock} e hiciste par', { sock: sock(e.card) });
    if (e.card === PESTE_ID) return t('¡Te llevaste La Peste!');
    return t('Te llevaste {sock}: no te hizo par', { sock: sock(e.card) });
  }
  if (e.target === you && e.card) return e.card === PESTE_ID ? t('¡Se llevó tu Peste!') : t('Te quitó tu {sock}', { sock: sock(e.card) });
  if (paired) return e.took![0].kind ? t('Se llevó {sock} e hizo par', { sock: sock(e.took![0].kind) }) : t('Se llevó un calcetín e hizo par');
  return t('Se llevó un calcetín: no le hizo par');
}

/** Adónde fue el calcetín del Duende, contado según quién lo lee (qué calcetín, solo para los implicados). */
function duendeNote(e: UseEv, you: string, name: (id: string) => string, t: T): string {
  const sock = (k: string) => t(sockName(k));
  const paired = !!e.took?.length;
  const pile = e.target === 'pile';
  const to = e.target && !pile ? name(e.target) : '';
  if (e.by === you) {
    if (!e.card) return '';
    if (pile) return e.card === PESTE_ID ? t('Escondiste La Peste en la lavadora') : t('Escondiste {sock} en la lavadora', { sock: sock(e.card) });
    if (paired) return t('Le diste {sock} a {name}… y le hizo par', { sock: sock(e.card), name: to });
    if (e.card === PESTE_ID) return t('¡Le pasaste La Peste a {name}!', { name: to });
    return t('Le diste {sock} a {name}', { sock: sock(e.card), name: to });
  }
  if (e.target === you && e.card) {
    if (paired) return t('Te llegó {sock} e hiciste par', { sock: sock(e.card) });
    return e.card === PESTE_ID ? t('¡Te llegó La Peste!') : t('Te llegó {sock}', { sock: sock(e.card) });
  }
  if (pile) return t('Escondió un calcetín en la lavadora');
  if (paired) return t('A {name} le hizo par', { name: to });
  return t('Escondió un calcetín en el cesto de {name}', { name: to });
}

/** Con el Cambio de ciclo: a quién le robas ahora y quién te roba (si juegas), y quién sigue. */
function cicloNote(e: UseEv, you: string, name: (id: string) => string, t: T): string[] {
  const ring = e.ring ?? [];
  const n = ring.length;
  const out: string[] = [];
  const i = ring.indexOf(you);
  if (i >= 0 && n >= CICLO_MIN) out.push(t('Ahora le robas a {a} y te roba {b}', { a: name(ring[(i - 1 + n) % n]), b: name(ring[(i + 1) % n]) }));
  if (n >= 2) {
    if (ring[1] === you) out.push(t('Sigues tú: le robas a {name}', { name: name(ring[0]) }));
    else if (ring[0] === you) out.push(t('Sigue {name}: te roba a ti', { name: name(ring[1]) }));
    else out.push(t('Sigue {a}: le roba a {b}', { a: name(ring[1]), b: name(ring[0]) }));
  }
  return out;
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
  if (e.item === 'duende') {
    const pile = e.target === 'pile';
    if (mine) return pile ? t('Tu duende fue a la lavadora') : t('Tu duende visitó el cesto de {name}', { name: e.target ? name(e.target) : '' });
    if (e.target === you) return t('¡El duende de {name} te dejó un calcetín!', { name: name(e.by) });
    return pile ? t('¡El duende de {name} escondió un calcetín en la lavadora!', { name: name(e.by) }) : t('¡El duende de {a} visitó a {b}!', { a: name(e.by), b: e.target ? name(e.target) : '' });
  }
  if (e.item === 'ciclo') return mine ? t('¡Cambiaste el ciclo!') : t('¡{name} cambió el ciclo!', { name: name(e.by) });
  return mine ? t('¡Centrifugado!') : t('¡{name} centrifugó la lavadora!', { name: name(e.by) });
}

type Queued = { ev: ItemEv; outs: string[] };

/** Cada Peste se dibuja con su estilo (el de quien la recibió primero); los demás calcetines, tal cual. */
const skinAt = (kind: string, skins: string[] | undefined, i: number) => (kind === PESTE_ID ? skins?.[i] || undefined : undefined);

/** Cuánto dura la escena de cada suavizante (luego se cierra sola; «Entendido» la cierra antes). */
function sceneMs(e: UseEv, you: string): number {
  if (e.item === 'genio') return 5200 + (e.took?.length ?? 0) * 700;
  if (e.item === 'gancho') return e.by === you && e.seen ? 7600 : 6200;
  if (e.item === 'duende') return 6200;
  if (e.item === 'ciclo') return 7000;
  return 7000;
}

/**
 * Lo que pasa con los suavizantes, en el centro de la mesa. Que salga uno o que lo roben: un aviso corto.
 * Que lo usen: una escena que todos ven (quien lo lanza, a quien le toca y quien mira), con de dónde sale
 * cada calcetín y un resumen al final.
 */
export function ItemBurst({ view }: { view: PublicView }) {
  const t = useT();
  const last = useRef<number | null>(null);
  const [cur, setCurState] = useState<(Queued & { key: number }) | null>(null);
  const curRef = useRef<(Queued & { key: number }) | null>(null);
  const setCur = (c: (Queued & { key: number }) | null) => {
    curRef.current = c;
    setCurState(c);
  };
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
    if (!timer.current && !hooking.current) showNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.events]);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  // Mientras alguien elige con el Gancho, los resúmenes esperan: no tapan a quien elige ni se pierden detrás
  const hookOn = view.step === 'hook' && !!view.hook;
  const hooking = useRef(hookOn);
  useEffect(() => {
    hooking.current = hookOn;
    if (hookOn) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      const c = curRef.current;
      if (c) queue.current.unshift({ ev: c.ev, outs: c.outs });
      setCur(null);
    } else if (!timer.current && queue.current.length) showNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hookOn]);

  if (!cur || hookOn) return null;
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
  else if (ev.item === 'duende') {
    add(ev.by, 0, 1);
    if (took.length && ev.target) add(ev.target, took.length, 0);
  }
  else if (ev.item === 'gancho' && ev.target) {
    if (took.length) add(ev.by, took.length, 0);
    add(ev.target, 0, 1);
  } else if (took.length) {
    add(ev.by, took.length, 0);
    for (const x of took) add(x.from, 0, 1);
  }
  const rows = ev.item === 'ciclo' ? 1 : ev.item === 'genio' ? took.length : ev.item === 'centrifugado' ? spin.length : 1;
  const sumAt = ev.item === 'genio' ? 0.6 + rows * 0.7 + 0.4 : ev.item === 'centrifugado' ? SP.sum : 1.8;

  const tag = role === 'caster' ? t('Tu suavizante') : role === 'victim' ? t('Te toca') : t('Mirando');
  // un calcetín que no es tuyo ni te toca va boca abajo: nadie ve las cartas de los demás
  const face = (kind: string | undefined, owner: string) => (kind ? <Sock kind={kind} skin={kind === PESTE_ID ? ev.cardSkin : undefined} /> : <CardBack back={pl(owner)?.cosmetics.back} className="fx-back" />);
  const fly = (kind: string, i: number, owner: string, hit?: boolean) => (
    <span className={`fx-path ${hit ? 'hit' : ''}`} style={{ ['--d' as string]: `${0.6 + i * 0.7}s` }}>
      <span className="fx-fly">{face(kind, owner)}</span>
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
                {fly(x.kind, i, x.from, x.from === you)}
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
            <div className={`fx-row hook ${ev.target === you ? 'hit' : ''} ${took.length ? 'paired' : ''}`} style={{ ['--d' as string]: '0.3s' }}>
              <Who id={ev.target ?? ''} />
              <span className={`fx-path ${ev.target === you ? 'hit' : ''}`} style={{ ['--d' as string]: '0.6s' }}>
                <span className="fx-fly">
                  {face(ev.card || took[0]?.kind, ev.target ?? '')}
                </span>
              </span>
              <Who id={ev.by} />
              <span className="fx-note">{hookNote(ev, you, t)}</span>
            </div>
            {ev.seen && (
              <div className="fx-seen">
                <small>{t('Su cesto (solo lo ves tú)')}</small>
                <span className="fx-socks">
                  {ev.seen.map((k, i) => (
                    <span key={i} className={ev.card === k ? 'took' : ''}>
                      <Sock kind={k} skin={skinAt(k, ev.seenSkins, i)} />
                    </span>
                  ))}
                </span>
              </div>
            )}
          </>
        )}

        {ev.item === 'duende' && (
          <div className={`fx-row hook duende ${ev.target === you ? 'hit' : ''} ${took.length ? 'paired' : ''}`} style={{ ['--d' as string]: '0.3s' }}>
            <Who id={ev.by} />
            <span className={`fx-path ${ev.target === you ? 'hit' : ''}`} style={{ ['--d' as string]: '0.6s' }}>
              <span className="fx-fly">{face(ev.card || took[0]?.kind, ev.by)}</span>
            </span>
            <Who id={ev.target ?? 'pile'} />
            <span className="fx-note">{duendeNote(ev, you, name, t)}</span>
          </div>
        )}

        {ev.item === 'ciclo' && <CicloRing view={view} ev={ev} />}

        {ev.item === 'centrifugado' && <SpinStage view={view} ev={ev} />}

        {ev.item !== 'ciclo' && (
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
        )}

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

/** Los tiempos del Centrifugado (en segundos): entran, gira, salen, los pares se guardan y el resumen. */
const SP = { in: 0.5, inWin: 1, spin: 1.7, out: 3.4, outWin: 1, pair: 4.8, sum: 5.4 };

/**
 * CENTRIFUGADO, EN GRANDE
 * Arriba los cestos de los demás, en medio la lavadora y abajo tu mano. Tus calcetines (boca arriba: son tuyos)
 * vuelan a la lavadora, la lavadora gira como loca y te salen otros, que se dan la vuelta al llegar; los que
 * te hacen par saltan y se guardan. De los demás solo se ven los dorsos y cuántos tienen.
 */
function SpinStage({ view, ev }: { view: PublicView; ev: UseEv }) {
  const t = useT();
  const you = view.you;
  const spin = ev.spin ?? [];
  const pl = (id: string) => view.players.find((p) => p.id === id);
  const mine = spin.find((x) => x.id === you && x.gave && x.got);
  const others = spin.filter((x) => x !== mine);
  const gave = mine?.gave ?? [];
  const got = mine?.got ?? [];
  const myBack = pl(you)?.cosmetics.back;
  const peste = mine ? spinPeste(mine) : null;
  // los que te volvieron y te hicieron par (dos de cada clase que se guardó)
  const paired = new Map<number, number>();
  (mine?.pairs ?? []).forEach((k, p) => {
    let c = 0;
    got.forEach((g, i) => {
      if (c < 2 && g === k && !paired.has(i)) {
        paired.set(i, p);
        c++;
      }
    });
  });
  const step = (n: number) => Math.min(34, 300 / Math.max(1, n));
  const dx = (i: number, n: number, s: number) => `${(i - (n - 1) / 2) * s}px`;
  const slot = Math.min(66, 330 / Math.max(1, others.length));
  const v = (o: Record<string, string>) => o as CSSProperties;
  const tl = v({
    '--in': `${SP.in}s`,
    '--spin': `${SP.spin}s`,
    '--out': `${SP.out}s`,
    '--pair': `${SP.pair}s`,
  });

  return (
    <div className={`sp-stage ${mine ? 'has-me' : ''}`} style={tl} aria-hidden>
      {/* arriba: los cestos de los demás (solo dorsos) */}
      <div className="sp-band sp-others">
        {others.map((x, j) => {
          const p = pl(x.id);
          const n = (x.got?.length ?? p?.count ?? 0) + (x.got ? 0 : x.pairs.length * 2);
          const backs = Math.min(3, n);
          const at = dx(j, others.length, slot);
          return (
            <div key={x.id} className="sp-who" style={v({ '--dx': at, width: `${slot}px` })}>
              {p && <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={30} />}
              <small>{x.id === you ? t('Tú') : p?.name ?? t('Alguien')}</small>
              <b className="sp-n">×{n}</b>
              {x.pairs.length > 0 && (
                <span className="sp-plus" style={v({ '--d': `${SP.pair + j * 0.15}s` })}>
                  +{x.pairs.length} <ArcadeArt name="pairs-fan" />
                </span>
              )}
              {Array.from({ length: backs }, (_, k) => (
                <span key={`i${k}`} className="sp-card sp-o-in" style={v({ '--d': `${SP.in + j * 0.12 + k * 0.12}s` })}>
                  <CardBack back={p?.cosmetics.back} className="sp-back" />
                </span>
              ))}
              {Array.from({ length: backs }, (_, k) => (
                <span key={`o${k}`} className="sp-card sp-o-out" style={v({ '--d': `${SP.out + j * 0.12 + k * 0.12}s` })}>
                  <CardBack back={p?.cosmetics.back} className="sp-back" />
                </span>
              ))}
            </div>
          );
        })}
      </div>

      {/* en medio: la lavadora (abierta, girando como loca y escupiendo calcetines) */}
      <div className="sp-band sp-wash">
        <div className="sp-washer">
          <ArcadeArt name="whirl" className="sp-whirl" />
          <ArcadeArt name="washer-in" className="sp-w sp-w-in" />
          <span className="sp-shake">
            <ArcadeArt name="washer-frenzy" className="sp-w sp-w-spin" />
            <span className="sp-drum">
              {[...gave.slice(0, 4), '', '', '', ''].slice(0, 6).map((k, i) => (
                <span key={i} className="sp-mini" style={v({ '--a': `${i * 60}deg` })}>
                  {k ? <Sock kind={k} skin={skinAt(k, mine?.gaveSkins, i)} /> : <CardBack className="sp-back" />}
                </span>
              ))}
            </span>
          </span>
          <ArcadeArt name="washer-out" className="sp-w sp-w-out" />
        </div>
      </div>

      {/* abajo: tu mano, que entra… y la que te vuelve */}
      {mine && (
        <div className="sp-band sp-mine">
          {gave.map((k, i) => (
            <span key={`g${i}`} className="sp-card sp-m-in" style={v({ '--dx': dx(i, gave.length, step(gave.length)), '--d': `${SP.in + (i * SP.inWin) / Math.max(1, gave.length)}s` })}>
              <Sock kind={k} skin={skinAt(k, mine.gaveSkins, i)} />
            </span>
          ))}
          {got.map((k, i) => {
            const p = paired.get(i);
            return (
              <span
                key={`n${i}`}
                className={`sp-card sp-m-out ${p !== undefined ? 'paired' : ''} ${k === PESTE_ID ? 'peste' : ''}`}
                style={v({ '--dx': dx(i, got.length, step(got.length)), '--d': `${SP.out + (i * SP.outWin) / Math.max(1, got.length)}s`, '--pd': `${SP.pair + (p ?? 0) * 0.3}s` })}
              >
                <span className="sp-pop">
                  <span className="sp-flip">
                    <span className="sp-face">
                      <Sock kind={k} skin={skinAt(k, mine.gotSkins, i)} />
                    </span>
                    <CardBack back={myBack} className="sp-back sp-flip-back" />
                  </span>
                </span>
              </span>
            );
          })}
          {mine.pairs.length > 0 && (
            <span className="sp-plus me" style={v({ '--d': `${SP.pair + 0.2}s` })}>
              +{mine.pairs.length} <ArcadeArt name="pairs-fan" />
            </span>
          )}
        </div>
      )}

      {/* lo que va pasando, en una línea */}
      <div className="sp-say">
        <span className="sp-say-1">{ico(mine ? t('🧦 Tus calcetines entran a la lavadora') : t('🧦 Todos los calcetines entran a la lavadora'))}</span>
        <span className="sp-say-2">{ico(t('🫧 ¡A girar!'))}</span>
        <span className="sp-say-3">{peste ? ico(t(peste)) : mine ? t('Te vuelven otros calcetines') : t('A cada uno le vuelven otros')}</span>
      </div>
    </div>
  );
}

/**
 * EL GANCHO, CARA A CARA
 * Mientras quien lo lanzó elige qué calcetín llevarse, la mesa se convierte en un cara a cara:
 * - quien lo lanzó ve el cesto del otro boca arriba (arriba) y el suyo (abajo), y elige uno: puede ser la
 *   pareja que buscaba… o uno que no le sirve (también si ninguno le sirve, se lleva uno);
 * - a quien se lo lanzaron solo ve sus calcetines, esperando cuál se va;
 * - los demás ven los dos cestos boca abajo, frente a frente.
 */
export function HookStage({ view, send, serverNow }: { view: PublicView; send: Send; serverNow: () => number }) {
  const t = useT();
  const h = view.step === 'hook' ? view.hook : null;
  const [sel, setSel] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [, tick] = useState(0);
  const key = h ? `${h.by}-${h.target}-${view.deadline}` : '';
  useEffect(() => {
    setSel(null);
    setSent(false);
  }, [key]);
  useEffect(() => {
    if (!h) return;
    const i = setInterval(() => tick((x) => x + 1), 500);
    return () => clearInterval(i);
  }, [h]);
  if (!h) return null;
  const you = view.you;
  const by = view.players.find((p) => p.id === h.by);
  const tg = view.players.find((p) => p.id === h.target);
  if (!by || !tg) return null;
  const role: ItemRole = h.by === you ? 'caster' : h.target === you ? 'victim' : 'watch';
  const left = view.deadline ? Math.max(0, Math.ceil((view.deadline - serverNow()) / 1000)) : null;
  const theirs = h.cards ?? [];

  const take = () => {
    if (!sel || sent) return;
    setSent(true);
    sfx.select();
    buzz(20);
    send({ t: 'hookPick', card: sel });
  };

  /** Una fila de calcetines boca abajo (cuántos tiene alguien). */
  const backs = (p: PublicPlayer) => (
    <div className="hk-cards backs" aria-label={t('{n} calcetines', { n: p.count })}>
      {Array.from({ length: p.count }, (_, i) => (
        <CardBack key={i} back={p.cosmetics.back} className="hk-card" style={{ ['--i' as string]: i }} />
      ))}
    </div>
  );
  const who = (p: PublicPlayer, label: string) => (
    <div className="hk-who">
      <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={34} />
      <b>{p.id === you ? t('Tú') : p.name}</b>
      <small className="muted">{label}</small>
    </div>
  );

  const title =
    role === 'caster'
      ? t('🪝 Gancho en el cesto de {name}', { name: tg.name })
      : role === 'victim'
        ? t('🪝 ¡{name} te lanzó el Gancho!', { name: by.name })
        : t('🪝 {a} lanzó el Gancho a {b}', { a: by.name, b: tg.name });
  const sub =
    role === 'caster'
      ? t('Elige cuál llevarte: si hace par con uno tuyo se guarda; si no, te lo quedas')
      : role === 'victim'
        ? t('Está mirando tu cesto y elige cuál llevarse')
        : t('Está eligiendo un calcetín de su cesto');

  return (
    <div className="fx-backdrop hk-backdrop">
      <div className={`hk-stage role-${role}`} role="dialog" aria-label={title}>
        <div className="hk-head">
          <span className="fx-art">
            <ArcadeArt name="pop" className="fx-art-back" />
            <ArcadeArt name="gancho" className="fx-art-main" />
          </span>
          <div>
            <b className="fx-title">{ico(title)}</b>
            <span className="fx-sub">{sub}</span>
          </div>
          {left !== null && (
            <span className={`hk-time ${left <= 5 ? 'low' : ''}`} aria-live="polite">
              <Icon name="waiting" /> {left}s
            </span>
          )}
        </div>

        {/* arriba: el cesto al que va el gancho (o, si te lo lanzaron, quien lo lanzó) */}
        <section className="hk-side top">
          {role === 'victim' ? who(by, t('Elige uno de tus calcetines')) : who(tg, role === 'caster' ? t('Su cesto, boca arriba') : t('Su cesto'))}
          {role === 'caster' ? (
            <div className="hk-cards pick" role="radiogroup" aria-label={t('Su cesto, boca arriba')}>
              {theirs.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={sel === c.id}
                  className={`hk-pick ${sel === c.id ? 'on' : ''}`}
                  style={{ ['--i' as string]: i }}
                  disabled={sent}
                  onClick={() => {
                    sfx.select();
                    setSel(c.id);
                  }}
                >
                  <CardFace kind={c.kind} skin={c.skin} className="hk-card" />
                </button>
              ))}
            </div>
          ) : role === 'victim' ? (
            <span className="hk-hook" aria-hidden>
              <ArcadeArt name="hook" />
            </span>
          ) : (
            backs(tg)
          )}
        </section>

        {role === 'watch' && (
          <span className="hk-vs" aria-hidden>
            <ArcadeArt name="hook" />
          </span>
        )}

        {/* abajo: tus calcetines (o, si miras, los de quien lanzó el gancho) */}
        <section className="hk-side bottom">
          {role === 'watch' ? who(by, t('Lanzó el Gancho')) : who(view.players.find((p) => p.id === you)!, t('Tus calcetines'))}
          {role === 'watch' ? (
            backs(by)
          ) : (
            <div className="hk-cards mine">
              {view.hand.map((c, i) => (
                <CardFace key={c.id} kind={c.kind} skin={c.skin} className="hk-card" style={{ ['--i' as string]: i }} />
              ))}
            </div>
          )}
        </section>

        {role === 'caster' && (
          <div className="fx-foot hk-foot">
            <button type="button" className="btn" disabled={!sel || sent} onClick={take}>
              {ico(t('🪝 Llevarme este'))}
            </button>
          </div>
        )}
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

/**
 * La mesa del Cambio de ciclo: los jugadores en ronda y, entre cada dos, una flecha de quién le roba a quién.
 * Primero apuntan como antes; luego se dan la vuelta todas, una tras otra. Debajo, a quién le robas ahora
 * (si juegas) y quién sigue.
 */
function CicloRing({ view, ev }: { view: PublicView; ev: UseEv }) {
  const t = useT();
  const you = view.you;
  const ring = ev.ring ?? [];
  const n = ring.length;
  const pl = (id: string) => view.players.find((p) => p.id === id);
  const name = (id: string) => (id === you ? t('Tú') : (pl(id)?.name ?? t('Alguien')));
  const at = (i: number) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    return { x: 50 + 38 * Math.cos(a), y: 50 + 38 * Math.sin(a), deg: (a * 180) / Math.PI };
  };
  const notes = cicloNote(ev, you, (id) => pl(id)?.name ?? t('Alguien'), t);
  return (
    <div className="cy">
      <div className="cy-ring" aria-hidden>
        <ArcadeArt name="ciclo" className="cy-core" />
        {ring.map((id, i) => {
          // a medio camino entre i e i+1: antes i le robaba a i+1 (flecha hacia i+1); ahora i+1 le roba a i
          const m = at(i + 0.5);
          return (
            <span
              key={`a${id}`}
              className={`cy-arrow ${i === 0 ? 'first' : ''}`}
              style={{ left: `${m.x}%`, top: `${m.y}%`, ['--a0' as string]: `${m.deg + 90}deg`, ['--a1' as string]: `${m.deg + 270}deg`, ['--d' as string]: `${1.3 + i * 0.12}s` }}
            >
              <Icon name="arrow-right" />
            </span>
          );
        })}
        {ring.map((id, i) => {
          const p = at(i);
          const who = pl(id);
          return (
            <span key={id} className={`cy-seat ${id === you ? 'me' : ''} ${id === ev.by ? 'by' : ''} ${i <= 1 ? 'next' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              {who ? <Avatar emoji={who.avatar} frame={who.cosmetics.frame} size={n > 6 ? 30 : 36} /> : null}
              <small>{name(id)}</small>
            </span>
          );
        })}
      </div>
      <ul className="cy-notes">
        {notes.map((x, i) => (
          <li key={i} className={i === 0 && ring.includes(you) ? 'me' : ''} style={{ ['--d' as string]: `${2.2 + i * 0.3}s` }}>
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** En la ventana del Cambio de ciclo: a quién le robas ahora y a quién después (antes de usarlo). */
function CicloPreview({ view }: { view: PublicView }) {
  const t = useT();
  const live = playingOf(view);
  const i = live.findIndex((p) => p.id === view.you);
  if (i < 0 || live.length < CICLO_MIN) return null;
  const n = live.length;
  const d = view.dir;
  const victim = live[(i + d + n) % n];
  const robber = live[(i - d + n) % n];
  const Row = ({ label, a, b }: { label: string; a: PublicPlayer; b: PublicPlayer }) => (
    <li>
      <small className="muted">{label}</small>
      <span>
        {t('Le robas a')} <Avatar emoji={a.avatar} frame={a.cosmetics.frame} size={26} /> <b>{a.name}</b>
      </span>
      <span>
        {t('Te roba')} <Avatar emoji={b.avatar} frame={b.cosmetics.frame} size={26} /> <b>{b.name}</b>
      </span>
    </li>
  );
  return (
    <ul className="cy-preview">
      <Row label={t('Ahora')} a={victim} b={robber} />
      <li className="cy-preview-flip" aria-hidden>
        <ArcadeArt name="ciclo" />
      </li>
      <Row label={t('Con el cambio')} a={robber} b={victim} />
    </ul>
  );
}
