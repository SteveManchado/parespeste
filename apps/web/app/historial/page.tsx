'use client';

// Historial de partidas: el tuyo o el de un amigo que lo hizo público (?u=<id>).
// Vive fuera de las salas a propósito: abrirlo nunca te saca de una partida.
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { AvatarInline, Footer, TopNav } from '@/components/bits';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { Icon, ico } from '@/lib/icons';
import { useProfile, type GameRecord } from '@/lib/profile';
import { getPublicProfile } from '@/lib/social';

export default function Historial() {
  return (
    <Suspense>
      <HistorialInner />
    </Suspense>
  );
}

function HistorialInner() {
  const t = useT();
  const auth = useAuth();
  const local = useProfile();
  const params = useSearchParams();
  const uid = params.get('u');
  const mine = !uid || uid === auth.user?.id;
  // el de otra persona: null = cargando, false = no existe o es privado
  const [other, setOther] = useState<{ name: string; list: GameRecord[] } | false | null>(null);

  useEffect(() => {
    if (mine || !uid) return;
    let on = true;
    setOther(null);
    getPublicProfile(uid).then((p) => {
      if (!on) return;
      setOther(p && p.history?.length ? { name: p.username, list: p.history } : false);
    });
    return () => {
      on = false;
    };
  }, [uid, mine]);

  const list = mine ? (local?.history ?? []) : other ? other.list : [];
  const whose = mine ? null : other ? other.name : null;

  return (
    <>
      <TopNav />
      <main className="shell history-page" style={{ maxWidth: 720 }}>
        <h1 className="page-title">
          {ico('📜')} {whose ? t('Historial de {name}', { name: whose }) : t('Historial de partidas')}
        </h1>
        <p className="muted center-text">
          {mine
            ? local?.historyPublic
              ? t('Tus amigos pueden verlo desde tu ficha')
              : t('Solo tú lo ves. Puedes hacerlo público en Cuenta')
            : t('Toca una partida para ver quién jugó y en qué orden salieron')}
        </p>

        {!mine && other === null ? (
          <p className="muted center-text">{t('Cargando…')}</p>
        ) : !mine && other === false ? (
          <div className="panel center-text">
            <p>{t('Su historial no es público o todavía no tiene partidas')}</p>
          </div>
        ) : list.length === 0 ? (
          <div className="panel center-text">
            <p>{t('Todavía no hay partidas. Cuando termines una ronda aparecerá aquí')}</p>
          </div>
        ) : (
          <ul className="hist-list">
            {list.map((g) => (
              <Game key={`${g.code}-${g.at}`} g={g} />
            ))}
          </ul>
        )}

        <p className="center-text">
          <Link href="/amigos" className="btn ghost small">
            <Icon name="friends" /> {t('Volver a Amigos')}
          </Link>
        </p>
      </main>
      <Footer />
    </>
  );
}

function Game({ g }: { g: GameRecord }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const d = new Date(g.at);
  const when = d.toLocaleDateString(t.lang, { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString(t.lang, { hour: '2-digit', minute: '2-digit' });
  const mins = g.ms ? Math.max(1, Math.round(g.ms / 60000)) : null;
  // de quien salió primero a quien salió último; quien se quedó con La Peste, al final
  const order = [...g.table].sort((a, b) => (a.peste ? 1 : 0) - (b.peste ? 1 : 0) || (a.place ?? 99) - (b.place ?? 99));
  const medal = g.peste ? '🪰' : g.place === 1 ? '🥇' : g.place === 2 ? '🥈' : g.place === 3 ? '🥉' : null;
  return (
    <li className={`hist-game ${g.peste ? 'peste' : g.place === 1 ? 'win' : ''} ${open ? 'open' : ''}`}>
      <button type="button" className="hist-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="hist-pos">{medal ? ico(medal) : <b>#{g.place ?? '–'}</b>}</span>
        <span className="hist-body">
          <b>{g.peste ? t('Se quedó con La Peste') : g.place === 1 ? t('Salió primero') : t('Puesto {n} de {m}', { n: g.place ?? '–', m: g.table.length })}</b>
          <small className="muted">
            {when}
            {' · '}
            {t('{n} jugadores', { n: g.table.length })}
            {g.bots && ` · ${t('contra bots')}`}
            {g.arcade && ` · ${t('Arcade')}`}
          </small>
        </span>
        <span className="hist-arrow muted">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="hist-detail">
          <ol>
            {order.map((p, i) => (
              <li key={i} className={`${p.me ? 'me' : ''} ${p.peste ? 'peste' : ''}`}>
                <span className="hd-place">{p.peste ? ico('🪰') : p.place === 1 ? ico('🥇') : p.place === 2 ? ico('🥈') : p.place === 3 ? ico('🥉') : `#${p.place ?? '–'}`}</span>
                <AvatarInline emoji={p.avatar} />
                <span className="hd-name">
                  {p.name}
                  {p.bot && <small className="muted"> · {t('bot')}</small>}
                </span>
                <span className="hd-info muted">{p.peste ? t('Perdió') : t('{n} pares', { n: p.pairs })}</span>
              </li>
            ))}
          </ol>
          <p className="muted small hist-foot">
            {t('Sala #{code}', { code: g.code })}
            {mins && ` · ${t('{n} min', { n: mins })}`}
          </p>
        </div>
      )}
    </li>
  );
}
