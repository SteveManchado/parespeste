'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PESTE_ID, getSock } from '@pp/engine';
import { CardFace, Footer, TopNav } from '@/components/bits';
import { Ranking } from '@/components/Ranking';
import { authEnabled } from '@/lib/auth';
import { COLLECTIBLE, sockInfo } from '@/lib/calcepedia';
import { CHALLENGES, ROMAN, challengeState, claimChallenge, type Challenge } from '@/lib/challenges';
import { CATEGORY_LABEL, RARITY_LABEL, RARITY_ORDER, getItem, type Rarity } from '@/lib/cosmetics';
import { SPECIAL_AT, currentStreak, updateProfile, useProfile, type Profile } from '@/lib/profile';
import { sfx } from '@/lib/sound';
import { useT, type T } from '@/lib/i18n';
import { Icon, ico } from '@/lib/icons';

type Tab = 'ranking' | 'retos' | 'calcepedia';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'ranking', label: 'Ranking', icon: '🏆' },
  { key: 'retos', label: 'Retos', icon: '🎯' },
  { key: 'calcepedia', label: 'Calcepedia', icon: '📖' },
];

/** Pestaña de logros: el ranking de las cuentas, los retos con sus premios y la Calcepedia. */
export function Logros() {
  const t = useT();
  const profile = useProfile();
  const [tab, setTab] = useState<Tab>('ranking');

  // la pestaña vive en la URL (?tab=retos)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('tab') as Tab | null;
    if (q && TABS.some((x) => x.key === q)) setTab(q);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', k);
    window.history.replaceState(null, '', url);
  };
  const ready = CHALLENGES.filter((c) => challengeState(profile, c) === 'ready').length;

  return (
    <>
      <TopNav />
      <main className="shell logros">
        <h1 className="page-title">{ico(t('🏆 Ranking y retos'))}</h1>
        <nav className="chips logros-tabs" role="tablist" aria-label={t('Ranking y retos')}>
          {TABS.map((x) => (
            <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} className={`chip ${tab === x.key ? 'on' : ''}`} onClick={() => pick(x.key)}>
              {ico(x.icon)} {t(x.label)}
              {x.key === 'retos' && ready > 0 && <b className="nav-badge">{ready}</b>}
            </button>
          ))}
        </nav>

        {tab === 'ranking' &&
          (authEnabled ? (
            <Ranking />
          ) : (
            <p className="muted panel">{t('El ranking necesita cuentas: aún no están activas')}</p>
          ))}
        {tab === 'retos' && <Retos profile={profile} t={t} />}
        {tab === 'calcepedia' && <Calcepedia profile={profile} t={t} />}
      </main>
      <Footer />
    </>
  );
}

// ---------------------------------------------------------------- Retos

function PrizeChips({ c, t }: { c: Challenge; t: T }) {
  const item = c.prize.item ? getItem(c.prize.item) : undefined;
  return (
    <span className="prize-chips">
      {c.prize.pelusas > 0 && (
        <span className="price-chip pel">
          <Icon name="pelusa" /> {c.prize.pelusas}
        </span>
      )}
      {item && (
        <span className="price-chip prize" title={t(CATEGORY_LABEL[item.category])}>
          {ico(item.category === 'titulo' ? '🏷️' : '🖼️')} {t(item.name)}
        </span>
      )}
      {c.prize.special && (
        <span className="price-chip prize special-chip">
          {ico('✨')} {t('{name} especial', { name: t(getSock(c.prize.special).name) })}
        </span>
      )}
    </span>
  );
}

function Retos({ profile, t }: { profile: Profile | null; t: T }) {
  const [flash, setFlash] = useState<string | null>(null);
  const streak = currentStreak(profile);
  // por familia: el siguiente reto pendiente arriba; los cobrados al final
  const order = (c: Challenge) => ({ ready: 0, open: 1, claimed: 2 })[challengeState(profile, c)];
  const list = useMemo(() => [...CHALLENGES].sort((a, b) => order(a) - order(b)), [profile]); // eslint-disable-line react-hooks/exhaustive-deps

  const claim = (c: Challenge) => {
    if (!claimChallenge(c.id)) return;
    sfx.pair();
    setFlash(c.id);
    setTimeout(() => setFlash(null), 1600);
  };

  return (
    <section className="retos">
      <div className="retos-stats">
        <span className="stat-tile">
          <b>{ico('🔥')} {streak}</b>
          <small>{t('Días seguidos')}</small>
        </span>
        <span className="stat-tile">
          <b>{ico('🥇')} {profile?.stats.firsts ?? 0}</b>
          <small>{t('Primeros puestos')}</small>
        </span>
        <span className="stat-tile">
          <b>{ico('🎮')} {profile?.stats.games ?? 0}</b>
          <small>{t('Partidas')}</small>
        </span>
        <span className="stat-tile">
          <b>{ico('✨')} {profile?.specials?.length ?? 0}</b>
          <small>{t('Medias especiales')}</small>
        </span>
      </div>
      <p className="muted small">{t('Las partidas solo contra bots no cuentan para los retos')}</p>
      <ul className="reto-list">
        {list.map((c) => {
          const st = challengeState(profile, c);
          const have = profile ? Math.min(c.goal, c.progress(profile)) : 0;
          return (
            <li key={c.id} className={`reto ${st} ${flash === c.id ? 'flash' : ''}`}>
              <span className="reto-ico">{ico(c.icon)}</span>
              <div className="reto-body">
                <b>
                  {t(c.name)} {ROMAN[c.tier]}
                </b>
                <span className="muted">{t(c.goal === 1 && c.one ? c.one : c.desc, { n: c.goal })}</span>
                <div className="xpbar">
                  <div style={{ width: `${Math.round((have / c.goal) * 100)}%` }} />
                </div>
                <small className="muted">
                  {have}/{c.goal}
                </small>
              </div>
              <div className="reto-prize">
                <PrizeChips c={c} t={t} />
                {st === 'ready' ? (
                  <button type="button" className="btn butter small" onClick={() => claim(c)}>
                    {ico('🎁')} {t('Reclamar')}
                  </button>
                ) : st === 'claimed' ? (
                  <span className="tag mint">{ico(t('✓ Cobrado'))}</span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- Calcepedia

type Filter = 'all' | 'seen' | 'missing' | 'special';

function Calcepedia({ profile, t }: { profile: Profile | null; t: T }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [rarity, setRarity] = useState<Rarity | ''>('');
  const [open, setOpen] = useState<string | null>(null);
  const count = (k: string) => profile?.socks?.[k] ?? 0;
  const special = (k: string) => !!profile?.specials?.includes(k);
  const seen = COLLECTIBLE.filter((k) => count(k) > 0).length;
  const specials = COLLECTIBLE.filter(special).length;
  const ids = [...COLLECTIBLE, PESTE_ID]
    .filter((k) => !rarity || sockInfo(k).rarity === rarity)
    .filter((k) =>
      filter === 'seen' ? count(k) > 0 : filter === 'missing' ? k !== PESTE_ID && count(k) === 0 : filter === 'special' ? special(k) : true,
    )
    .sort((a, b) => RARITY_ORDER.indexOf(sockInfo(a).rarity) - RARITY_ORDER.indexOf(sockInfo(b).rarity));
  const sel = open ? getSock(open) : null;
  const fav = profile?.fav ?? null;
  // los recién registrados llevan «¡Nuevo!» mientras estés aquí; el aviso de la barra se apaga al verlos
  const [fresh, setFresh] = useState<string[]>([]);
  const pending = profile?.calceNew ?? [];
  useEffect(() => {
    if (!pending.length) return;
    setFresh((f) => [...new Set([...f, ...pending])]);
    updateProfile((p) => ({ ...p, calceNew: [] }));
  }, [pending.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleFav = (k: string) => {
    sfx.select();
    updateProfile((p) => ({ ...p, fav: p.fav === k ? undefined : k }));
  };

  return (
    <section className="calcepedia">
      <div className="calce-head panel">
        <div>
          <h2>{ico(t('📖 Calcepedia'))}</h2>
          <p className="muted">
            {t('Cada par que guardas queda registrado. Junta {n} pares de un calcetín para desbloquear su media especial, o gánala en los retos', { n: SPECIAL_AT })}
          </p>
          <p className="muted small calce-fav-line">
            {fav
              ? ico(t('⭐ Tu favorito: {sock}. Toca otro calcetín para cambiarlo', { sock: t(getSock(fav).name) }))
              : ico(t('⭐ Toca un calcetín y márcalo como favorito: saldrá más seguido en tus partidas'))}
          </p>
        </div>
        <div className="calce-count">
          <span className="stat-tile">
            <b>
              {seen}/{COLLECTIBLE.length}
            </b>
            <small>{t('Registrados')}</small>
          </span>
          <span className="stat-tile">
            <b>
              {ico('✨')} {specials}
            </b>
            <small>{t('Especiales')}</small>
          </span>
        </div>
      </div>

      <div className="calce-filters">
        <div className="chips" role="group" aria-label={t('Mostrar')}>
          {(
            [
              ['all', t('Todos')],
              ['seen', t('Registrados')],
              ['missing', t('Por descubrir')],
              ['special', t('Especiales')],
            ] as [Filter, string][]
          ).map(([k, label]) => (
            <button key={k} type="button" className={`chip ${filter === k ? 'on' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {label}
            </button>
          ))}
        </div>
        <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | '')} aria-label={t('Rareza')}>
          <option value="">{t('Cualquier rareza')}</option>
          {RARITY_ORDER.map((r) => (
            <option key={r} value={r}>
              {t(RARITY_LABEL[r])}
            </option>
          ))}
        </select>
      </div>

      <div className="calce-grid">
        {ids.map((k) => {
          const n = count(k);
          const known = n > 0 || k === PESTE_ID || special(k) || fav === k;
          const info = sockInfo(k);
          return (
            <button key={k} type="button" className={`calce-card r-${info.rarity} ${known ? '' : 'unknown'} ${special(k) ? 'is-special' : ''}`} onClick={() => setOpen(k)}>
              <span className="rarity-dot" title={t(RARITY_LABEL[info.rarity])} />
              {fresh.includes(k) && <span className="calce-new">{t('¡Nuevo!')}</span>}
              {fav === k && (
                <span className="calce-fav" title={t('Calcetín favorito')}>
                  {ico('⭐')}
                </span>
              )}
              <CardFace kind={k} special={special(k)} style={{ ['--card-w' as string]: '62px' }} />
              <b>{known ? t(getSock(k).name) : '???'}</b>
              {k !== PESTE_ID && (
                <small className="muted">
                  {special(k) ? ico(t('✨ Especial')) : t('{n}/{max} pares', { n: Math.min(n, SPECIAL_AT), max: SPECIAL_AT })}
                </small>
              )}
            </button>
          );
        })}
      </div>

      {sel && open && (
        <div className="modal-backdrop" onClick={() => setOpen(null)}>
          <div className={`modal panel calce-modal r-${sockInfo(open).rarity}`} role="dialog" aria-label={t(sel.name)} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-x" onClick={() => setOpen(null)} aria-label={t('Cerrar')}>
              ✕
            </button>
            <div className="calce-pair">
              <CardFace kind={open} special={false} style={{ ['--card-w' as string]: '96px' }} />
              {open !== PESTE_ID && <CardFace kind={open} special className={special(open) ? '' : 'locked'} style={{ ['--card-w' as string]: '96px' }} />}
            </div>
            <span className={`rarity-pill r-${sockInfo(open).rarity}`}>{t(RARITY_LABEL[sockInfo(open).rarity])}</span>
            <h2>{count(open) > 0 || open === PESTE_ID || special(open) || fav === open ? t(sel.name) : '???'}</h2>
            <p>{t(sockInfo(open).desc)}</p>
            {open !== PESTE_ID && (
              <>
                <div className="xpbar">
                  <div style={{ width: `${Math.round((Math.min(count(open), SPECIAL_AT) / SPECIAL_AT) * 100)}%` }} />
                </div>
                <p className="muted small">
                  {special(open)
                    ? ico(t('✨ Tienes su media especial: brilla en tus cartas'))
                    : t('Llevas {n} pares guardados. Con {max} desbloqueas su media especial', { n: count(open), max: SPECIAL_AT })}
                </p>
              </>
            )}
            {open !== PESTE_ID && (
              <div className="calce-fav-box">
                <button type="button" className={`btn ${fav === open ? 'butter' : 'ghost'}`} aria-pressed={fav === open} onClick={() => toggleFav(open)}>
                  {ico(fav === open ? '⭐' : '☆')} {fav === open ? t('Es tu favorito') : t('Marcar como favorito')}
                </button>
                <small className="muted">{t('Sale en tu perfil y tiene más probabilidad de salir en tus partidas')}</small>
              </div>
            )}
            {open !== PESTE_ID && count(open) === 0 && (
              <Link href="/" className="btn small">
                {t('¡A buscarlo!')}
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
