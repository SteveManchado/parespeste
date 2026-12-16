'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/lib/auth';
import { getItem, titleText } from '@/lib/cosmetics';
import { FondoBg, fondoRowClass } from '@/components/FondoBg';
import { levelOf } from '@/lib/profile';
import { useT } from '@/lib/i18n';
import {
  dismissInvite,
  dismissNotice,
  friendById,
  inviteFriend,
  openThread,
  sendDM,
  startSocial,
  stopSocial,
  pushNotice,
  useSocial,
  type Friend,
  type FoundPlayer,
  type Presence,
} from '@/lib/social';
import { Avatar } from './bits';
import { openProfile } from './ProfileCard';
import { useSettings } from '@/lib/settings';
import { setupNotifications, systemNotify } from '@/lib/notify';
import { apiUrl } from '@/lib/config';
import type { RoomSummary } from '@pp/engine';
import { Icon, ico } from '@/lib/icons';

export const PRESENCE_LABEL: Record<Presence, string> = {
  online: 'Conectado',
  lobby: 'En una sala',
  playing: 'Jugando',
  offline: 'Desconectado',
};

export function FriendAvatar({ f, size = 40, presence }: { f: Pick<Friend, 'avatar' | 'frame'>; size?: number; presence?: Presence }) {
  const emoji = (f.avatar && getItem(f.avatar)?.emoji) || '🧦';
  const frame = f.frame ? f.frame.split(':')[1] : undefined;
  return (
    <span className="friend-av">
      <Avatar emoji={emoji} frame={frame} size={size} />
      {presence && <i className={`dot ${presence}`} />}
    </span>
  );
}

export function FriendName({ f }: { f: Pick<FoundPlayer, 'username' | 'tag' | 'xp' | 'titulo'> }) {
  const t = useT();
  const title = titleText(f.titulo);
  return (
    <span className="friend-name">
      <b>{f.username}</b>
      <span className="muted">#{f.tag}</span>
      <span className="tag butter">{t('Nv {n}', { n: levelOf(f.xp).level })}</span>
      {title && <span className="row-title">{t(title)}</span>}
    </span>
  );
}

/** Arranca la conexión social con la sesión y muestra invitaciones y avisos en cualquier página. */
export function SocialBoot() {
  const auth = useAuth();
  const uid = auth.user?.id ?? null;
  useEffect(() => {
    if (uid) startSocial(uid);
    else if (auth.ready) stopSocial();
  }, [uid, auth.ready]);
  return (
    <>
      <SocialToasts />
      <Notifier />
    </>
  );
}

/** Avisos: salas públicas nuevas y notificaciones del teléfono cuando la app está en segundo plano. */
function Notifier() {
  const settings = useSettings();
  const s = useSocial();
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const seenNotice = useRef(0);

  // service worker de avisos (solo si están activos) y tocar la notificación abre la página
  useEffect(() => {
    if (!settings.notify) return;
    void setupNotifications(false);
    const go = (e: MessageEvent) => e.data?.t === 'go' && typeof e.data.url === 'string' && router.push(e.data.url);
    navigator.serviceWorker?.addEventListener('message', go);
    return () => navigator.serviceWorker?.removeEventListener('message', go);
  }, [settings.notify, router]);

  // salas públicas nuevas (se mira cada 30 s; no dentro de una sala)
  const inRoom = pathname?.startsWith('/sala/');
  useEffect(() => {
    if (!settings.notify || !settings.notifyRooms || inRoom) return;
    let alive = true;
    let known: Set<string> | null = null;
    const look = () =>
      fetch(apiUrl('/api/rooms'))
        .then((r) => r.json())
        .then((list: RoomSummary[]) => {
          if (!alive || !Array.isArray(list)) return;
          const open = list.filter((r) => r.phase === 'lobby' && r.players < r.max);
          if (known) for (const r of open) if (!known.has(r.code)) pushNotice({ kind: 'room', from: '', room: r.code, name: r.host });
          known = new Set(list.map((r) => r.code));
        })
        .catch(() => {});
    look();
    const id = setInterval(look, 30_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [settings.notify, settings.notifyRooms, inRoom]);

  // cada aviso nuevo también como notificación del teléfono (si la app no está a la vista)
  useEffect(() => {
    const fresh = s.notices.filter((n) => n.key > seenNotice.current);
    if (!fresh.length) return;
    seenNotice.current = Math.max(...fresh.map((n) => n.key));
    for (const n of fresh) {
      const who = n.name ?? friendById(n.from)?.username ?? t('Un amigo');
      if (n.kind === 'room') systemNotify(t('Nueva sala pública'), t('{name} abrió la sala #{code}', { name: n.name ?? '', code: n.room ?? '' }), `/sala/${n.room}`, `room-${n.room}`);
      else if (n.kind === 'online') systemNotify(t('{name} se conectó', { name: who }), t('Invítalo a jugar'), '/amigos', `on-${n.from}`);
      else if (n.kind === 'visit') systemNotify(t('{name} visitó tu perfil', { name: who }), t('Toca para ver su ficha'), '/amigos', `visit-${n.from}`);
      else if (settings.notifyMessages)
        systemNotify(who, n.kind === 'dm' ? (n.text ?? '') : n.kind === 'request' ? t('quiere ser tu amigo') : t('aceptó tu solicitud'), n.kind === 'dm' ? `/amigos?chat=${n.from}` : '/amigos');
    }
  }, [s.notices]); // eslint-disable-line react-hooks/exhaustive-deps

  // invitaciones a jugar
  const seenInvite = useRef(0);
  useEffect(() => {
    const fresh = s.invites.filter((i) => i.key > seenInvite.current);
    if (!fresh.length) return;
    seenInvite.current = Math.max(...fresh.map((i) => i.key));
    if (!settings.notifyMessages) return;
    for (const i of fresh) systemNotify(friendById(i.from)?.username ?? t('Un amigo'), t('te invita a jugar'), `/sala/${i.room}`, `inv-${i.from}`);
  }, [s.invites]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

function SocialToasts() {
  const s = useSocial();
  const t = useT();
  const router = useRouter();
  const name = (id: string) => friendById(id)?.username ?? t('Un amigo');
  if (!s.invites.length && !s.notices.length) return null;
  return (
    <div className="social-toasts" aria-live="polite">
      {s.invites.map((inv) => {
        const f = friendById(inv.from);
        return (
          <div key={inv.key} className="social-toast invite">
            {f && <FriendAvatar f={f} size={36} />}
            <div className="grow">
              <b>{name(inv.from)}</b> {t('te invita a jugar')}
              <small className="muted"> #{inv.room}</small>
            </div>
            <button
              className="btn mint small"
              onClick={() => {
                dismissInvite(inv.key);
                router.push(`/sala/${inv.room}`);
              }}
            >
              {t('Entrar')}
            </button>
            <button className="btn ghost small" onClick={() => dismissInvite(inv.key)} aria-label={t('Ahora no')} title={t('Ahora no')}>
              ✕
            </button>
          </div>
        );
      })}
      {s.notices.map((n) => (
        <button
          key={n.key}
          className="social-toast"
          onClick={() => {
            dismissNotice(n.key);
            if (n.kind === 'room') router.push(`/sala/${n.room}`);
            else if (n.kind === 'visit') openProfile({ name: n.name ?? '…', avatar: '🧦', account: n.from });
            else router.push(n.kind === 'dm' ? `/amigos?chat=${n.from}` : '/amigos');
          }}
        >
          {ico(n.kind === 'dm' ? '💬' : n.kind === 'request' ? '👋' : n.kind === 'online' ? '🟢' : n.kind === 'visit' ? '👀' : n.kind === 'room' ? '🚪' : '🤝')}
          <span className="grow">
            {n.kind === 'room' ? (
              <>
                {t('Nueva sala pública')}: <b>{n.name}</b> <small className="muted">#{n.room}</small>
              </>
            ) : (
              <>
                <b>{n.name ?? name(n.from)}</b>{' '}
                {n.kind === 'dm' ? (
                  <span className="dm-preview">{n.text}</span>
                ) : n.kind === 'request' ? (
                  t('quiere ser tu amigo')
                ) : n.kind === 'online' ? (
                  t('se conectó')
                ) : n.kind === 'visit' ? (
                  t('visitó tu perfil')
                ) : (
                  t('aceptó tu solicitud')
                )}
              </>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Conversación con un amigo. Los mensajes no se guardan en ningún sitio. */
export function DMPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useSocial();
  const t = useT();
  const f = s.friends.find((x) => x.id === id);
  const msgs = s.threads[id] ?? [];
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const presence = s.presence[id] ?? 'offline';

  useEffect(() => {
    openThread(id);
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) input.current?.focus();
    return () => openThread(null);
  }, [id]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [msgs.length]);

  if (!f || f.state !== 'friend') return null;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    sendDM(id, text);
    setText('');
  };
  return (
    <div className="dm-panel panel" role="dialog" aria-label={t('Mensajes con {name}', { name: f.username })}>
      <div className="dm-head">
        <FriendAvatar f={f} size={36} presence={presence} />
        <div className="grow">
          <b>{f.username}</b>
          <small className="muted"> {t(PRESENCE_LABEL[presence])}</small>
        </div>
        <button className="modal-x" onClick={onClose} aria-label={t('Cerrar')}>
          ✕
        </button>
      </div>
      <div className="dm-list" ref={list}>
        <p className="dm-note"><Icon name="lock" /> {t('Los mensajes no se guardan: se borran al cerrar o recargar la página')}</p>
        {msgs.map((m) =>
          m.system ? (
            <p key={m.id} className="dm-note warn">
              {m.text === 'nohub'
                ? t('Sin conexión: el mensaje no se envió')
                : t('{name} no está conectado: el mensaje no llegó', {
                    name: f.username,
                  })}
            </p>
          ) : (
            <div key={m.id} className={`dm-msg ${m.from === s.me ? 'mine' : ''}`}>
              {m.text}
            </div>
          ),
        )}
      </div>
      <form className="dm-form" onSubmit={submit}>
        <input
          ref={input}
          value={text}
          maxLength={300}
          onChange={(e) => setText(e.target.value)}
          placeholder={presence === 'offline' ? t('{name} no está conectado', { name: f.username }) : t('Escribe un mensaje…')}
          disabled={presence === 'offline'}
          aria-label={t('Mensaje')}
        />
        <button className="btn mint small" disabled={!text.trim() || presence === 'offline'}>
          {t('Enviar')}
        </button>
      </form>
    </div>
  );
}

/** En la sala de espera: invitar a amigos conectados. */
export function InviteFriendsButton({ code }: { code: string }) {
  const auth = useAuth();
  const s = useSocial();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<Record<string, boolean>>({});
  if (!auth.user) return null;
  const friends = s.friends
    .filter((f) => f.state === 'friend')
    .sort((a, b) => Number((s.presence[b.id] ?? 'offline') !== 'offline') - Number((s.presence[a.id] ?? 'offline') !== 'offline'));
  const onlineN = friends.filter((f) => (s.presence[f.id] ?? 'offline') !== 'offline').length;
  return (
    <>
      <button className="btn ghost small invite-friends" onClick={() => setOpen(true)} title={t('Invitar amigos')} aria-label={t('Invitar amigos')}>
        <Icon name="friends" /> <span className="if-text">{t('Invitar amigos')}</span>
        {onlineN > 0 && <span className="tag mint">{onlineN}</span>}
      </button>
      {open &&
        createPortal(
          <div className="modal-backdrop" onClick={() => setOpen(false)}>
            <div className="modal panel invite-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('Invitar amigos')}>
              <button className="modal-x" onClick={() => setOpen(false)} aria-label={t('Cerrar')}>
                ✕
              </button>
              <h2><Icon name="friends" /> {t('Invitar amigos')}</h2>
              {!friends.length ? (
                <p className="muted">
                  {t('Aún no tienes amigos agregados')} <Link href="/amigos">{t('Buscar amigos')}</Link>
                </p>
              ) : (
                <div className="friend-list">
                  {friends.map((f) => {
                    const p = s.presence[f.id] ?? 'offline';
                    return (
                      <div key={f.id} className={`friend-row ${p === 'offline' ? 'is-off' : ''} ${fondoRowClass(f.fondo)}`}>
                        <FondoBg fondo={f.fondo} />
                        <FriendAvatar f={f} size={36} presence={p} />
                        <div className="grow">
                          <b>{f.username}</b>
                          <small className="muted"> {t(PRESENCE_LABEL[p])}</small>
                        </div>
                        <button
                          className="btn mint small"
                          disabled={p === 'offline' || sent[f.id]}
                          onClick={() => {
                            inviteFriend(f.id, code);
                            setSent((x) => ({ ...x, [f.id]: true }));
                          }}
                        >
                          {sent[f.id] ? t('✓ Invitado') : t('Invitar')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
