'use client';

import { FondoBg, fondoRowClass } from '@/components/FondoBg';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Footer, ShareSite, TopNav } from '@/components/bits';
import { DMPanel, FriendAvatar, FriendName, PRESENCE_LABEL } from '@/components/Social';
import { authEnabled, useAuth } from '@/lib/auth';
import { newRoomCode } from '@/lib/config';
import { useT } from '@/lib/i18n';
import { askConfirm } from '@/components/Confirm';
import { useProfile } from '@/lib/profile';
import { getItem } from '@/lib/cosmetics';
import { openProfile } from '@/components/ProfileCard';
import { Icon, ico } from '@/lib/icons';
import {
  acceptFriend,
  findPlayers,
  inviteFriend,
  removeFriend,
  requestFriend,
  tagOf,
  useSocial,
  type FoundPlayer,
  type Presence,
} from '@/lib/social';

/** Toca a alguien (fuera de sus botones) para ver su perfil. */
function showFriend(e: React.MouseEvent, f: Pick<FoundPlayer, 'id' | 'username' | 'avatar' | 'frame'>) {
  if ((e.target as HTMLElement).closest('button, a, input')) return;
  openProfile({ name: f.username, avatar: (f.avatar && getItem(f.avatar)?.emoji) || '🧦', frame: f.frame?.split(':')[1], account: f.id });
}

const ORDER: Record<Presence, number> = { playing: 0, lobby: 1, online: 2, offline: 3 };

export default function Amigos() {
  return (
    <Suspense>
      <AmigosInner />
    </Suspense>
  );
}

function AmigosInner() {
  const t = useT();
  const auth = useAuth();
  const s = useSocial();
  const profile = useProfile();
  const router = useRouter();
  const params = useSearchParams();
  const [chat, setChat] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<FoundPlayer[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const c = params.get('chat');
    if (c) setChat(c);
  }, [params]);

  // búsqueda con espera corta mientras escribes
  useEffect(() => {
    if (q.trim().length < 2) {
      setFound(null);
      return;
    }
    let alive = true;
    const h = setTimeout(() => {
      findPlayers(q).then((r) => alive && setFound(r));
    }, 350);
    return () => {
      alive = false;
      clearTimeout(h);
    };
  }, [q, s.friends]);

  if (!authEnabled) return null;

  const me = auth.user;
  const myTag = me ? `${profile?.name ?? ''}#${tagOf(me.id)}` : '';
  const friends = s.friends
    .filter((f) => f.state === 'friend')
    .sort((a, b) => ORDER[s.presence[a.id] ?? 'offline'] - ORDER[s.presence[b.id] ?? 'offline'] || a.username.localeCompare(b.username));
  const incoming = s.friends.filter((f) => f.state === 'incoming');
  const outgoing = s.friends.filter((f) => f.state === 'outgoing');

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id);
    setMsg(null);
    try {
      const r = await fn();
      if (r === 'limit') setMsg(t('Tienes demasiadas solicitudes pendientes. Espera a que te respondan'));
      if (r === 'error') setMsg(t('No se pudo enviar la solicitud. Inténtalo otra vez'));
    } finally {
      setBusy(null);
    }
  };

  const playWith = (id: string) => {
    const code = newRoomCode();
    inviteFriend(id, code);
    router.push(`/sala/${code}`);
  };

  const copyTag = async () => {
    try {
      await navigator.clipboard.writeText(myTag);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* sin permiso */
    }
  };

  return (
    <>
      <TopNav />
      <main className="shell friends-page" style={{ maxWidth: 820 }}>
        <h1 className="page-title"><Icon name="friends" /> {t('Amigos')}</h1>

        {!auth.ready ? null : !me ? (
          <div className="panel center-text">
            <p>{t('Crea una cuenta o inicia sesión para agregar amigos, ver quién está conectado, invitarlos a tu sala y mandarles mensajes')}</p>
            <Link href="/cuenta" className="btn mint">
              {t('Iniciar sesión')}
            </Link>
            <p>
              <ShareSite />
            </p>
          </div>
        ) : (
          <>
            <div className="panel">
              <div className="row between wrap">
                <div>
                  <small className="muted">{t('Así te encuentran tus amigos:')}</small>
                  <div className="my-tag">
                    <b>{profile?.name}</b>
                    <span className="muted">#{tagOf(me.id)}</span>
                  </div>
                </div>
                <div className="row wrap" style={{ gap: 6 }}>
                  <button className="btn ghost small" onClick={copyTag}>
                    {ico(copied ? `✓ ${t('¡Copiado!')}` : `📋 ${t('Copiar')}`)}
                  </button>
                  <Link href="/historial" className="btn ghost small">
                    {ico(t('📜 Tu historial'))}
                  </Link>
                  <ShareSite />
                </div>
              </div>
              <label className="friend-search">
                <span className="sr-only">{t('Buscar jugadores')}</span>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t('Busca por nombre (o Nombre#ABCD)')}
                  maxLength={24}
                  autoComplete="off"
                />
              </label>
              {msg && <p className="tag coral">{msg}</p>}
              {found && (
                <div className="friend-list">
                  {!found.length && <p className="muted">{t('No encontramos a nadie con ese nombre')}</p>}
                  {found.map((p) => (
                    <div key={p.id} className={`friend-row clickable ${fondoRowClass(p.fondo)}`} onClick={(e) => showFriend(e, p)}>
                      <FondoBg fondo={p.fondo} />
                      <FriendAvatar f={p} size={36} />
                      <FriendName f={p} />
                      <span className="grow" />
                      {p.state === 'friend' ? (
                        <span className="tag mint">{ico(t('✓ Amigos'))}</span>
                      ) : p.state === 'outgoing' ? (
                        <span className="tag">{t('Solicitud enviada')}</span>
                      ) : p.state === 'incoming' ? (
                        <button className="btn mint small" disabled={busy === p.id} onClick={() => act(p.id, () => acceptFriend(p.id))}>
                          {t('Aceptar')}
                        </button>
                      ) : (
                        <button className="btn mint small" disabled={busy === p.id} onClick={() => act(p.id, () => requestFriend(p.id))}>
                          <Icon name="plus" /> {t('Agregar')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {incoming.length > 0 && (
              <div className="panel">
                <h2>👋 {t('Solicitudes')}</h2>
                <div className="friend-list">
                  {incoming.map((f) => (
                    <div key={f.id} className={`friend-row clickable ${fondoRowClass(f.fondo)}`} onClick={(e) => showFriend(e, f)}>
                      <FondoBg fondo={f.fondo} />
                      <FriendAvatar f={f} size={36} />
                      <FriendName f={f} />
                      <span className="grow" />
                      <button className="btn mint small" disabled={busy === f.id} onClick={() => act(f.id, () => acceptFriend(f.id))}>
                        {t('Aceptar')}
                      </button>
                      <button className="btn ghost small" disabled={busy === f.id} onClick={() => act(f.id, () => removeFriend(f.id))}>
                        {t('Rechazar')}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="panel">
              <div className="row between">
                <h2><Icon name="sock" /> {t('Tus amigos')}</h2>
                <span className={`tag ${s.online ? 'mint' : 'coral'}`}>{s.online ? t('En línea') : t('Conectando…')}</span>
              </div>
              {!s.loaded ? (
                <p className="muted">{t('Cargando…')}</p>
              ) : !friends.length ? (
                <p className="muted">{t('Todavía no tienes amigos. Búscalos arriba por su nombre y envíales una solicitud')}</p>
              ) : (
                <div className="friend-list">
                  {friends.map((f) => {
                    const p = s.presence[f.id] ?? 'offline';
                    const unread = s.unread[f.id] ?? 0;
                    return (
                      <div key={f.id} className={`friend-row clickable ${p === 'offline' ? 'is-off' : ''} ${fondoRowClass(f.fondo)}`} onClick={(e) => showFriend(e, f)}>
                        <FondoBg fondo={f.fondo} />
                        <FriendAvatar f={f} size={40} presence={p} />
                        <div className="grow">
                          <FriendName f={f} />
                          <small className={`presence ${p}`}>{t(PRESENCE_LABEL[p])}</small>
                        </div>
                        <button className="btn ghost small" onClick={() => setChat(f.id)} aria-label={t('Mensajes con {name}', { name: f.username })} title={t('Mensaje')}>
                          <Icon name="chat" />{unread > 0 && <span className="badge">{unread}</span>}
                        </button>
                        <button className="btn mint small" disabled={p === 'offline'} onClick={() => playWith(f.id)} title={t('Crea una sala privada y le envía una invitación')}>
                          <Icon name="play" /> <span className="hide-sm">{t('Jugar juntos')}</span>
                        </button>
                        <button
                          className="btn ghost small"
                          aria-label={t('Eliminar amigo')}
                          title={t('Eliminar amigo')}
                          onClick={() => {
                            void askConfirm(t('¿Eliminar a {name} de tus amigos?', { name: f.username }), { yes: t('Eliminar'), danger: true }).then(
                              (ok) => {
                                if (ok) void act(f.id, () => removeFriend(f.id));
                              },
                            );
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {outgoing.length > 0 && (
              <div className="panel">
                <h2><Icon name="invite" /> {t('Solicitudes enviadas')}</h2>
                <div className="friend-list">
                  {outgoing.map((f) => (
                    <div key={f.id} className={`friend-row clickable ${fondoRowClass(f.fondo)}`} onClick={(e) => showFriend(e, f)}>
                      <FondoBg fondo={f.fondo} />
                      <FriendAvatar f={f} size={36} />
                      <FriendName f={f} />
                      <span className="grow" />
                      <button className="btn ghost small" disabled={busy === f.id} onClick={() => act(f.id, () => removeFriend(f.id))}>
                        {t('Cancelar')}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
      {chat && (
        <DMPanel
          id={chat}
          onClose={() => {
            setChat(null);
            if (params.get('chat')) router.replace('/amigos');
          }}
        />
      )}
      <Footer />
    </>
  );
}
