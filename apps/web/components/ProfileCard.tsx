'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { PESTE_ID } from '@pp/engine';
import { authEnabled, useAuth } from '@/lib/auth';
import { DARK_FONDOS, getItem, titleText } from '@/lib/cosmetics';
import { useT } from '@/lib/i18n';
import { levelOf, useProfile, type GameRecord } from '@/lib/profile';
import { acceptFriend, getPublicProfile, requestFriend, sendVisit, useSocial, type PublicProfile } from '@/lib/social';
import { Avatar, AvatarInline, CardBack, CardFace } from './bits';
import { FxBack } from './BackFx';
import { sockName } from './Sock';

import { Icon, ico } from '@/lib/icons';
/**
 * Ficha de perfil de un jugador: se abre al tocar su asiento en la mesa, su fila en la sala
 * o su nombre en tus amigos. Con cuenta muestra su perfil público y deja agregarlo.
 */
export interface ProfileSeed {
  name: string;
  /** emoji del ícono (o «@nombre») */
  avatar?: string;
  /** claves de cosméticos sin categoría («dorado», «cesto»…) */
  frame?: string;
  back?: string;
  peste?: string;
  fondo?: string;
  /** id del título («titulo:clave») */
  titulo?: string;
  /** efecto de cartas (clave) */
  efecto?: string;
  /** vista previa de tu propia tarjeta (desde la tienda): usa lo que trae, sin botones */
  preview?: boolean;
  /** id de la cuenta (Supabase); sin él es invitado o bot */
  account?: string | null;
  bot?: boolean;
  you?: boolean;
  /** botones de la sala (silenciar, sacar…); `confirm` pide un segundo toque */
  roomActions?: { key: string; label: string; tone?: 'ghost' | 'coral'; confirm?: string; onClick: () => void }[];
}

// ---------- quién está abierto (una sola ficha a la vez, en cualquier página) ----------
let current: ProfileSeed | null = null;
const listeners = new Set<() => void>();
export function openProfile(seed: ProfileSeed) {
  current = seed;
  listeners.forEach((l) => l());
}
export function closeProfile() {
  current = null;
  listeners.forEach((l) => l());
}
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function ProfileHost() {
  const seed = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
  if (!seed) return null;
  return createPortal(<ProfileCard key={`${seed.account ?? ''}:${seed.name}`} seed={seed} onClose={closeProfile} />, document.body);
}

const keyOf = (id: string | null | undefined) => (id ? (id.includes(':') ? id.split(':')[1] : id) : undefined);

function ProfileCard({ seed, onClose }: { seed: ProfileSeed; onClose: () => void }) {
  const t = useT();
  const auth = useAuth();
  const social = useSocial();
  // en una sala no hay enlaces que te saquen de la partida
  const path = usePathname() ?? '';
  const inRoom = path.startsWith('/sala');
  const onAccount = path.startsWith('/cuenta');
  const [remote, setProf] = useState<PublicProfile | null>(null);
  const local = useProfile();
  const [loading, setLoading] = useState(!!seed.account);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [stateOverride, setStateOverride] = useState<PublicProfile['state'] | undefined>(undefined);

  // también sin sesión: la ficha es pública (al entrar o salir de la cuenta se vuelve a pedir,
  // por la amistad)
  const viewer = auth.user?.id ?? null;
  useEffect(() => {
    if (!seed.account || !authEnabled || seed.preview) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    getPublicProfile(seed.account).then((p) => {
      if (!alive) return;
      setProf(p);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [seed.account, viewer]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const me = !!(seed.you || remote?.me || (seed.account && seed.account === auth.user?.id));
  // abrir la ficha de otra cuenta le avisa (si tiene activado «Visitas a tu perfil»)
  const visitTo = !seed.preview && !me && auth.user ? seed.account : undefined;
  useEffect(() => {
    if (visitTo) sendVisit(visitTo);
  }, [visitTo]);
  // tu propia ficha: con tus datos de este dispositivo (lo último que escribiste)
  const prof: PublicProfile | null =
    me && local
      ? {
          id: auth.user?.id ?? '',
          username: local.name,
          tag: remote?.tag ?? (auth.user ? auth.user.id.replace(/-/g, '').slice(0, 4).toUpperCase() : ''),
          avatar: local.equipped.avatar,
          frame: local.equipped.frame,
          back: local.equipped.back,
          peste: local.equipped.peste,
          fondo: local.equipped.fondo,
          titulo: local.equipped.titulo,
          efecto: local.equipped.efecto,
          xp: local.xp,
          games: local.stats.games,
          pairs: local.stats.pairs,
          firsts: local.stats.firsts,
          pestes: local.stats.pestes,
          bio: local.bio?.trim() || null,
          fav: local.fav ?? null,
          favSpecial: !!local.fav && !!local.specials?.includes(local.fav),
          history: local.history ?? [],
          since: remote?.since ?? null,
          state: null,
          me: true,
        }
      : remote;
  const name = prof?.username ?? seed.name;
  // en la vista previa manda lo que se está probando
  const pv = seed.preview;
  const avatar = (pv && seed.avatar) || (prof?.avatar && getItem(prof.avatar)?.emoji) || seed.avatar || '🧦';
  const frame = (pv && seed.frame) || keyOf(prof?.frame) || seed.frame || 'none';
  const back = (pv && seed.back) || keyOf(prof?.back) || seed.back || 'cesto';
  const peste = (pv && seed.peste) || keyOf(prof?.peste) || seed.peste || 'clasica';
  const fondo = (pv && seed.fondo) || keyOf(prof?.fondo) || seed.fondo || 'crema';
  // efecto de cartas: partículas sobre el dorso
  const efecto = (pv && seed.efecto) || keyOf(prof?.efecto) || seed.efecto || 'ninguno';
  const title = titleText(pv ? seed.titulo : (prof?.titulo ?? seed.titulo));
  const live = seed.account ? social.friends.find((f) => f.id === seed.account)?.state : undefined;
  const rel = stateOverride !== undefined ? stateOverride : (live ?? prof?.state ?? null);
  const level = prof ? levelOf(prof.xp).level : null;
  const itemName = (cat: string, key: string) => {
    const it = getItem(`${cat}:${key}`);
    return it ? t(it.name) : key;
  };

  const add = async () => {
    if (!seed.account) return;
    setBusy(true);
    setNote(null);
    const r = await requestFriend(seed.account);
    setBusy(false);
    if (r === 'friend' || r === 'outgoing') setStateOverride(r);
    else if (r === 'limit') setNote(t('Llegaste al límite de solicitudes. Espera a que te respondan'));
    else setNote(t('No se pudo enviar la solicitud. Inténtalo otra vez'));
  };
  const accept = async () => {
    if (!seed.account) return;
    setBusy(true);
    await acceptFriend(seed.account);
    setBusy(false);
    setStateOverride('friend');
  };

  const since = prof?.since ? new Date(prof.since) : null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal panel profile-modal fondo-${fondo} ${fondo !== 'crema' ? (DARK_FONDOS.has(fondo) ? 'fondo-dark' : 'fondo-light') : ''}`}
        onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('Perfil de {name}', { name })}>
        <button type="button" className="modal-x" onClick={onClose} aria-label={t('Cerrar')}>
          ✕
        </button>

        {/* cabecera de la tarjeta: su ícono, su nombre y título, y sus cartas en abanico */}
        <div className="pf-hero">
          <Avatar emoji={avatar} frame={frame} size={88} />
          <div className="pf-who">
            <h2 className="pf-name">{name}</h2>
            {title && <span className="pf-title">{t(title)}</span>}
            <div className="pf-tags">
              {prof?.tag && <span className="muted pf-tag">#{prof.tag}</span>}
              {level !== null && <span className="tag butter">{t('Nv {n}', { n: level })}</span>}
              {seed.bot && <span className="tag">{ico(t('🤖 Bot'))}</span>}
              {!seed.bot && !seed.account && !me && <span className="tag">{t('Invitado')}</span>}
              {me && <span className="tag mint">{t('(tú)')}</span>}
              {rel === 'friend' && !me && <span className="tag mint">{ico(t('✓ Amigos'))}</span>}
            </div>
            {since && (
              <small className="muted">
                {t('Juega desde {date}', { date: since.toLocaleDateString(t.lang, { month: 'long', year: 'numeric' }) })}
              </small>
            )}
          </div>
          <div className="pf-cards" aria-hidden>
            <FxBack back={back} fx={efecto} />
            <CardFace kind={PESTE_ID} skin={peste} />
          </div>
        </div>

        {loading && !me ? (
          <p className="muted pf-bio">{t('Cargando perfil…')}</p>
        ) : prof?.bio ? (
          <p className="pf-bio">“{prof.bio}”</p>
        ) : prof ? (
          <p className="muted pf-bio empty">{me ? t('Aún no escribiste nada sobre ti') : t('Aún no escribió nada sobre sí')}</p>
        ) : null}

        <div className="pf-style">
          <div className="pf-tile">
            <span className="pf-art">
              <CardBack back={back} />
            </span>
            <b>{itemName('back', back)}</b>
            <small className="muted">{t('Dorso')}</small>
          </div>
          {efecto !== 'ninguno' && (
            <div className="pf-tile">
              <span className="pf-art">
                <FxBack back={back} fx={efecto} />
              </span>
              <b>{itemName('efecto', efecto)}</b>
              <small className="muted">{t('Efecto')}</small>
            </div>
          )}
          <div className="pf-tile">
            <span className="pf-art">
              <CardFace kind={PESTE_ID} skin={peste} />
            </span>
            <b>{itemName('peste', peste)}</b>
            <small className="muted">{t('La Peste')}</small>
          </div>
          {prof?.fav && (
            <div className="pf-tile">
              <span className="pf-art">
                <CardFace kind={prof.fav} special={!!prof.favSpecial} style={{ ['--card-w' as string]: '40px' }} />
              </span>
              <b>{t(sockName(prof.fav))}</b>
              <small className="muted">{t('Calcetín favorito')}</small>
            </div>
          )}
        </div>

        {prof && (
          <div className="pf-stats">
            <span>
              <b>{prof.games}</b>
              <small>{ico(t('🎮 Partidas'))}</small>
            </span>
            <span>
              <b>{prof.firsts}</b>
              <small>{ico(t('🥇 Primero'))}</small>
            </span>
            <span>
              <b>{prof.pairs}</b>
              <small>{ico(t('🧦 Pares'))}</small>
            </span>
            <span>
              <b>{prof.pestes}</b>
              <small>{t('🪰 Pestes')}</small>
            </span>
          </div>
        )}

        {!pv && prof?.history && prof.history.length > 0 && <History list={prof.history} me={me} isPublic={me ? !!local?.historyPublic : true} />}

        <div className="pf-actions">
          {pv ? (
            <p className="muted">{ico(t('🪪 Vista previa: así verán tu tarjeta los demás'))}</p>
          ) : me ? (
            onAccount ? null : inRoom ? (
              <p className="muted">{t('Puedes cambiar tu «sobre mí» y tu calcetín favorito en la página Perfil')}</p>
            ) : (
              <Link href="/cuenta#perfil" className="btn lav" onClick={onClose}>
                <Icon name="edit" /> {t('Editar mi perfil')}
              </Link>
            )
          ) : seed.bot ? (
            <p className="muted">{t('Es un bot de la casa: juega solo y no tiene perfil')}</p>
          ) : !seed.account ? (
            <p className="muted">{t('Juega como invitado: todavía no tiene cuenta, así que no se puede agregar')}</p>
          ) : !auth.user ? (
            authEnabled && (
              <p className="muted">
                {inRoom ? t('Inicia sesión') : <Link href="/cuenta?modo=entrar">{t('Inicia sesión')}</Link>} {t('para agregarlo a tus amigos')}
              </p>
            )
          ) : loading ? null : !prof ? (
            <p className="muted">{t('No se pudo cargar este perfil')}</p>
          ) : rel === 'friend' ? (
            inRoom ? (
              <p className="muted">{ico(t('Ya son amigos 🧦'))}</p>
            ) : (
              <Link href={`/amigos?chat=${seed.account}`} className="btn ghost" onClick={onClose}>
                <Icon name="chat" /> {t('Enviar mensaje')}
              </Link>
            )
          ) : rel === 'outgoing' ? (
            <button type="button" className="btn ghost" disabled>
              <Icon name="waiting" /> {t('Solicitud enviada')}
            </button>
          ) : rel === 'incoming' ? (
            <button type="button" className="btn mint" disabled={busy} onClick={accept}>
              ✓ {t('Aceptar solicitud')}
            </button>
          ) : (
            <button type="button" className="btn mint" disabled={busy} onClick={add}>
              <Icon name="plus" /> {t('Agregar amigo')}
            </button>
          )}
          {note && <p className="muted pf-note">{note}</p>}
        </div>
        {!!seed.roomActions?.length && <RoomActions actions={seed.roomActions} onDone={onClose} />}
      </div>
    </div>
  );
}

/** Botones de la sala en la ficha: lo que confirma pide un segundo toque. */
function RoomActions({ actions, onDone }: { actions: NonNullable<ProfileSeed['roomActions']>; onDone: () => void }) {
  const [armed, setArmed] = useState<string | null>(null);
  return (
    <div className="pf-room-actions">
      {actions.map((a) => (
        <button
          key={a.key}
          type="button"
          className={`btn small ${armed === a.key ? 'coral' : (a.tone ?? 'ghost')}`}
          onClick={() => {
            if (a.confirm && armed !== a.key) return setArmed(a.key);
            a.onClick();
            onDone();
          }}
        >
          {armed === a.key ? a.confirm : a.label}
        </button>
      ))}
    </div>
  );
}

/** Historial de partidas de la ficha (plegado al abrir). */
function History({ list, me, isPublic }: { list: GameRecord[]; me: boolean; isPublic: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 8);
  const ago = (at: number) => {
    const d = new Date(at);
    return d.toLocaleDateString(t.lang, { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString(t.lang, { hour: '2-digit', minute: '2-digit' });
  };
  return (
    <section className="pf-history">
      <button type="button" className="pf-history-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <b>{ico(t('📜 Historial de partidas'))}</b>
        <small className="muted">
          {me && !isPublic ? t('Solo tú lo ves') : t('{n} partidas', { n: list.length })} {open ? '▴' : '▾'}
        </small>
      </button>
      {open && (
        <ul>
          {shown.map((g) => (
            <li key={`${g.code}-${g.at}`} className={g.peste ? 'peste' : g.place === 1 ? 'win' : ''}>
              <span className="h-pos">{ico(g.peste ? '🪰' : g.place === 1 ? '🥇' : g.place === 2 ? '🥈' : g.place === 3 ? '🥉' : `#${g.place ?? '–'}`)}</span>
              <span className="h-body">
                <b>
                  {g.peste ? t('Se quedó con La Peste') : g.place === 1 ? t('Salió primero') : t('Puesto {n} de {m}', { n: g.place ?? '–', m: g.table.length })}
                  {g.bots && <span className="muted small"> · {t('contra bots')}</span>}
                </b>
                <span className="h-table">
                  {g.table.map((p, i) => (
                    <span key={i} className={`h-seat ${p.me ? 'me' : ''} ${p.peste ? 'peste' : ''}`} title={`${p.name} · ${t('{n} pares', { n: p.pairs })}`}>
                      <AvatarInline emoji={p.avatar} />
                    </span>
                  ))}
                </span>
              </span>
              <span className="h-meta muted">
                <small>{t('{n} pares', { n: g.pairs })}</small>
                <small>{ago(g.at)}</small>
              </span>
            </li>
          ))}
          {list.length > 8 && !all && (
            <li className="h-more">
              <button type="button" className="btn ghost small" onClick={() => setAll(true)}>
                {t('Ver todas')}
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
