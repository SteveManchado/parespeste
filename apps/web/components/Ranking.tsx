'use client';

import { FondoBg, fondoRowClass } from './FondoBg';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getItem, titleText } from '@/lib/cosmetics';
import { authEnabled, supa, useAuth } from '@/lib/auth';
import { levelOf } from '@/lib/profile';
import { useT } from '@/lib/i18n';
import { Avatar } from './bits';
import { openProfile } from './ProfileCard';
import { Art } from './Sock';

import { ico } from '@/lib/icons';
interface Row {
  /** solo viene si esa persona tiene el perfil abierto (o si eres tú) */
  uid: string | null;
  username: string;
  avatar: string | null;
  frame: string | null;
  /** fondo y título de su tarjeta (las versiones viejas de `ranking` no los traen) */
  fondo?: string | null;
  titulo?: string | null;
  xp: number;
  games: number;
  pairs: number;
  firsts: number;
  pestes: number;
  me: boolean;
}

type Metric = 'games' | 'pairs' | 'firsts' | 'pestes' | 'xp';
const METRICS: { key: Metric; label: string; icon: string }[] = [
  { key: 'games', label: 'Partidas', icon: '🎮' },
  { key: 'pairs', label: 'Pares', icon: '🧦' },
  { key: 'firsts', label: 'Primeros puestos', icon: '🥇' },
  { key: 'pestes', label: 'Veces con La Peste', icon: '🪰' },
  { key: 'xp', label: 'Nivel', icon: '⭐' },
];

/** Ranking de todas las cuentas que han jugado (sale de la función `ranking` de Supabase). */
export function Ranking() {
  const t = useT();
  const auth = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [metric, setMetric] = useState<Metric>('games');
  const [all, setAll] = useState(false);
  // «Ver todos»: la lista se desliza dentro de una caja del mismo alto que ocupaban los 10 primeros
  const list = useRef<HTMLOListElement>(null);
  const [boxH, setBoxH] = useState<number | null>(null);

  useEffect(() => {
    const sb = supa();
    if (!sb || !auth.ready) return;
    let alive = true;
    sb.rpc('ranking', { lim: 500 }).then(({ data, error }) => {
      if (!alive) return;
      if (error) setFailed(true);
      else setRows((data ?? []) as Row[]);
    });
    return () => {
      alive = false;
    };
  }, [auth.ready, auth.user?.id]);

  const sorted = useMemo(() => {
    if (!rows) return [];
    return [...rows].sort((a, b) => b[metric] - a[metric] || b.games - a.games || a.username.localeCompare(b.username));
  }, [rows, metric]);

  if (!authEnabled || failed) return null;

  const shown = all ? sorted : sorted.slice(0, 10);
  const myPos = sorted.findIndex((r) => r.me);
  const value = (r: Row) => (metric === 'xp' ? t('Nv {n}', { n: levelOf(r.xp).level }) : r[metric].toLocaleString());

  return (
    <section className="panel ranking" style={{ marginTop: 16 }}>
      <div className="row between">
        <h2 style={{ margin: 0 }}>{ico(t('🏆 Ranking de la lavandería'))}</h2>
        {rows && <span className="muted" style={{ fontSize: '0.85rem' }}>{t('{n} en el ranking', { n: rows.length })}</span>}
      </div>
      <div className="chips rank-tabs" role="tablist">
        {METRICS.map((m) => (
          <button key={m.key} type="button" role="tab" aria-selected={metric === m.key} className={`chip ${metric === m.key ? 'on' : ''}`} onClick={() => setMetric(m.key)}>
            {ico(m.icon)} {t(m.label)}
          </button>
        ))}
      </div>
      {rows === null ? (
        <p className="muted">{t('Contando calcetines…')}</p>
      ) : rows.length === 0 ? (
        <div className="rooms-empty">
          <Art name="trophy" size={90} />
          <p className="muted">{t('Todavía nadie aparece. ¡Juega con tu cuenta y sé el primero!')}</p>
        </div>
      ) : (
        <>
          <ol ref={list} className={`rank-list ${all ? 'all' : ''}`} style={all && boxH ? { maxHeight: boxH } : undefined}>
            {shown.map((r, i) => {
              const emoji = (r.avatar && getItem(r.avatar)?.emoji) || '🧦';
              const frame = r.frame ? r.frame.split(':')[1] : undefined;
              const who = (
                <>
                  <Avatar emoji={emoji} frame={frame} size={34} />
                  <span className="rank-name">
                    {r.username}
                    {r.me && <span className="muted"> {t('(tú)')}</span>}
                    {titleText(r.titulo) && <span className="row-title">{t(titleText(r.titulo)!)}</span>}
                  </span>
                </>
              );
              return (
                <li key={`${r.username}-${i}`} className={`rank-row ${r.me ? 'me' : ''} ${i < 3 ? `top top-${i + 1}` : ''} ${fondoRowClass(r.fondo)}`}>
                  <FondoBg fondo={r.fondo} />
                  <span className="rank-pos">{ico(i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1)}</span>
                  {r.uid ? (
                    <button
                      type="button"
                      className="rank-who open"
                      title={t('Ver perfil de {name}', { name: r.username })}
                      onClick={() =>
                        openProfile({
                          name: r.username,
                          avatar: emoji,
                          frame: frame ?? 'none',
                          account: r.uid,
                          you: r.me,
                        })
                      }
                    >
                      {who}
                    </button>
                  ) : (
                    <span className="rank-who">{who}</span>
                  )}
                  <span className="rank-sub hide-sm">
                    {t('{g} partidas · {p} pares', { g: r.games, p: r.pairs })}
                  </span>
                  <b className="rank-val">{value(r)}</b>
                </li>
              );
            })}
          </ol>
          <div className="row between" style={{ marginTop: 8 }}>
            <span className="muted" style={{ fontSize: '0.85rem' }}>
              {myPos >= 0
                ? t('Vas en el puesto #{n}', { n: myPos + 1 })
                : auth.user
                  ? t('Juega una partida para aparecer')
                  : t('Crea una cuenta para aparecer en el ranking')}
            </span>
            {sorted.length > 10 && (
              <button
                type="button"
                className="btn ghost small"
                onClick={() => {
                  if (!all) setBoxH(list.current?.offsetHeight ?? null);
                  setAll((x) => !x);
                }}
              >
                {all ? t('Ver menos') : t('Ver todos ({n})', { n: sorted.length })}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
