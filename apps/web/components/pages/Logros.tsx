'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PESTE_ID, getSock } from '@pp/engine';
import { Avatar, CardBack, CardFace, Footer, TopNav } from '@/components/bits';
import { FxBack } from '@/components/BackFx';
import { CategoryIcon, ItemArt } from '@/components/PrizeArt';
import { Ranking } from '@/components/Ranking';
import { authEnabled } from '@/lib/auth';
import { COLLECTIBLE, LEGENDS, sockInfo, specialAt, specialTier } from '@/lib/calcepedia';
import { LegendUnlock, SpecialUnlock } from '@/components/Unlock';
import { CHALLENGES, MAX_PINS, ROMAN, challengeState, claimChallenge, pinnedChallenges, prizeItems, toggleFavGoal, togglePin, type Challenge } from '@/lib/challenges';
import { CATEGORY_ICON, CATEGORY_LABEL, RARITY_LABEL, RARITY_ORDER, getItem, itemsOf, rarityOf, titleText, type Item, type Rarity, hasArt } from '@/lib/cosmetics';
import { CHECKIN_PELUSAS, avatarEmoji, checkIn, checkedToday, currentStreak, equip, owns, updateProfile, useProfile, type Profile } from '@/lib/profile';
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
            <button
              key={x.key}
              type="button"
              role="tab"
              aria-selected={tab === x.key}
              className={`chip ${tab === x.key ? 'on' : ''}`}
              onClick={() => pick(x.key)}
            >
              {ico(x.icon)} {t(x.label)}
              {x.key === 'retos' && ready > 0 && <b className="nav-badge">{ready}</b>}
            </button>
          ))}
        </nav>

        {tab === 'ranking' && (authEnabled ? <Ranking /> : <p className="muted panel">{t('El ranking necesita cuentas: aún no están activas')}</p>)}
        {tab === 'retos' && <Retos profile={profile} t={t} />}
        {tab === 'calcepedia' && <Calcepedia profile={profile} t={t} />}
      </main>
      <Footer />
    </>
  );
}

// ---------------------------------------------------------------- Retos

function PrizeChips({ c, t }: { c: Challenge; t: T }) {
  const items = prizeItems(c.prize).map((id) => getItem(id)).filter((x): x is Item => !!x && hasArt(x));
  return (
    <span className="prize-chips">
      {c.prize.pelusas > 0 && (
        <span className="price-chip pel">
          <Icon name="pelusa" /> {c.prize.pelusas}
        </span>
      )}
      {items.map((item) => (
        <span key={item.id} className="price-chip prize" title={t(CATEGORY_LABEL[item.category])}>
          <CategoryIcon c={item.category} /> {t(item.name)}
        </span>
      ))}
      {c.prize.sock && (
        <span className="price-chip prize legend-chip">
          {ico('👑')} {t(getSock(c.prize.sock).name)}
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

/** Detalle de un reto: qué pide, cuánto llevas y cada premio dibujado. */
function RetoDetail({ c, profile, t, onClose, onClaim, onPin }: { c: Challenge; profile: Profile | null; t: T; onClose: () => void; onClaim: () => void; onPin: () => void }) {
  const st = challengeState(profile, c);
  const pins = pinnedChallenges(profile);
  const pinned = pins.some((x) => x.id === c.id);
  const full = !pinned && pins.length >= MAX_PINS;
  const fav = profile?.favGoal === c.id;
  const have = profile ? Math.min(c.goal, c.progress(profile)) : 0;
  const items = prizeItems(c.prize).map((id) => getItem(id)).filter((x): x is Item => !!x && hasArt(x));
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal panel reto-modal ${st}`} role="dialog" aria-label={`${t(c.name)} ${ROMAN[c.tier]}`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-x" onClick={onClose} aria-label={t('Cerrar')}>
          ✕
        </button>
        <span className="reto-big-ico">{ico(c.icon)}</span>
        <h2>
          {t(c.name)} {ROMAN[c.tier]}
        </h2>
        <p>{t(c.goal === 1 && c.one ? c.one : c.desc, { n: c.goal })}</p>
        <div className="xpbar">
          <div style={{ width: `${Math.round((have / c.goal) * 100)}%` }} />
        </div>
        <small className="muted">
          {have}/{c.goal}
        </small>

        <h3 className="reto-prize-title">{ico(t('🎁 Recompensa'))}</h3>
        <div className="reto-prizes">
          {c.prize.pelusas > 0 && (
            <div className="reto-prize-card">
              <span className="prize-art">
                <Icon name="pelusa" size={52} />
              </span>
              <b>{c.prize.pelusas}</b>
              <small className="muted">{t('Pelusas')}</small>
            </div>
          )}
          {items.map((item) => (
            <div key={item.id} className={`reto-prize-card r-${rarityOf(item)}`}>
              <span className="prize-art">
                <ItemArt item={item} profile={profile} t={t} />
              </span>
              <b>{t(item.name)}</b>
              <small className="muted">{t(CATEGORY_LABEL[item.category])}</small>
            </div>
          ))}
          {c.prize.sock && (
            <div className="reto-prize-card r-legendario">
              <span className="prize-art">
                <CardFace kind={c.prize.sock} special={false} style={{ ['--card-w' as string]: '62px' }} />
              </span>
              <b>{t(getSock(c.prize.sock).name)}</b>
              <small className="muted">{ico(t('👑 Media legendaria'))}</small>
            </div>
          )}
          {c.prize.special && (
            <div className="reto-prize-card r-epico">
              <span className="prize-art">
                <CardFace kind={c.prize.special} special style={{ ['--card-w' as string]: '62px' }} />
              </span>
              <b>{t('{name} especial', { name: t(getSock(c.prize.special).name) })}</b>
              <small className="muted">{ico(t('✨ Media especial'))}</small>
            </div>
          )}
        </div>

        <div className="reto-modal-btns">
          {st === 'ready' && (
            <button type="button" className="btn butter" onClick={onClaim}>
              {ico('🎁')} {t('Reclamar')}
            </button>
          )}
          {st === 'claimed' ? (
            <>
              <span className="tag mint">{ico(t('✓ Cobrado'))}</span>
              <button type="button" className={`btn ${fav ? 'butter' : 'ghost'}`} aria-pressed={fav} onClick={() => toggleFavGoal(c.id)}>
                {ico(fav ? '⭐' : '☆')} {fav ? t('Es tu logro favorito') : t('Mostrar en mi tarjeta')}
              </button>
            </>
          ) : (
            <button type="button" className={`btn ${pinned ? 'lav' : 'ghost'}`} aria-pressed={pinned} disabled={full} onClick={onPin}>
              {ico('📌')} {pinned ? t('Desanclar') : t('Anclar arriba')}
            </button>
          )}
        </div>
        {st === 'claimed' ? (
          <small className="muted">{t('Tu logro favorito se ve en tu tarjeta de jugador')}</small>
        ) : full ? (
          <small className="muted">{t('Puedes anclar hasta {n} retos: desancla uno para elegir otro', { n: MAX_PINS })}</small>
        ) : (
          !pinned && <small className="muted">{t('Los retos anclados salen siempre arriba')}</small>
        )}
      </div>
    </div>
  );
}

type RetoFilter = 'all' | 'ready' | 'open' | 'claimed';
type RetoSort = 'estado' | 'cerca' | 'premio' | 'familia';
/** las familias en el orden en que se definen */
const FAMILY_ORDER = [...new Set(CHALLENGES.map((c) => c.family))];

function Retos({ profile, t }: { profile: Profile | null; t: T }) {
  const [flash, setFlash] = useState<string | null>(null);
  const [detail, setDetail] = useState<Challenge | null>(null);
  const streak = currentStreak(profile);
  const done = checkedToday(profile);
  const days = profile?.checkin?.days ?? 0;
  // el siguiente premio del registro diario
  const nextCheck = CHALLENGES.find((c) => c.family === 'registro' && c.goal > days);
  const register = () => {
    if (!checkIn()) return;
    sfx.pair();
    setFlash('checkin');
    setTimeout(() => setFlash(null), 1600);
  };
  const [show, setShow] = useState<RetoFilter>('all');
  const [sort, setSort] = useState<RetoSort>('estado');
  const stateOf = (c: Challenge) => challengeState(profile, c);
  const pct = (c: Challenge) => (profile ? Math.min(1, c.progress(profile) / c.goal) : 0);
  const pass: Record<RetoFilter, (c: Challenge) => boolean> = {
    all: () => true,
    ready: (c) => stateOf(c) === 'ready',
    open: (c) => stateOf(c) === 'open',
    claimed: (c) => stateOf(c) === 'claimed',
  };
  // estado: para reclamar, en curso (el más avanzado arriba) y cobrados al final
  const order = (c: Challenge) => ({ ready: 0, open: 1, claimed: 2 })[stateOf(c)];
  const cmp: Record<RetoSort, (a: Challenge, b: Challenge) => number> = {
    estado: (a, b) => order(a) - order(b) || pct(b) - pct(a),
    cerca: (a, b) => (stateOf(a) === 'claimed' ? 1 : 0) - (stateOf(b) === 'claimed' ? 1 : 0) || pct(b) - pct(a),
    premio: (a, b) => b.prize.pelusas - a.prize.pelusas,
    familia: (a, b) => FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family) || a.tier - b.tier,
  };
  // anclados: siempre arriba, con cualquier filtro u orden (y no se repiten en la lista)
  const pins = pinnedChallenges(profile);
  const pinIds = new Set(pins.map((c) => c.id));
  const list = useMemo(() => CHALLENGES.filter((c) => pass[show](c) && !pinIds.has(c.id)).sort(cmp[sort]), [profile, show, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  // por familia van agrupados (Al podio I, II, III…)
  const groups: [Challenge | null, Challenge[]][] =
    sort === 'familia' ? FAMILY_ORDER.map((f) => list.filter((c) => c.family === f)).filter((l) => l.length).map((l) => [l[0], l]) : [[null, list]];

  const claim = (c: Challenge) => {
    if (!claimChallenge(c.id)) return;
    sfx.pair();
    setFlash(c.id);
    setTimeout(() => setFlash(null), 1600);
  };
  const pin = (c: Challenge) => {
    if (!togglePin(c.id)) sfx.nope();
  };

  const row = (c: Challenge) => {
    const st = challengeState(profile, c);
    const have = profile ? Math.min(c.goal, c.progress(profile)) : 0;
    const pinned = pinIds.has(c.id);
    const fav = st === 'claimed' && profile?.favGoal === c.id;
    return (
      <li
        key={c.id}
        className={`reto ${st} ${pinned ? 'pinned' : ''} ${fav ? 'fav' : ''} ${flash === c.id ? 'flash' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={`${t(c.name)} ${ROMAN[c.tier]}`}
        onClick={() => setDetail(c)}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setDetail(c))}
      >
        <span className="reto-ico">
          {ico(c.icon)}
          {pinned && (
            <span className="reto-mark" title={t('Anclado')}>
              {ico('📌')}
            </span>
          )}
          {fav && (
            <span className="reto-mark" title={t('Tu logro favorito')}>
              {ico('⭐')}
            </span>
          )}
        </span>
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
            <button
              type="button"
              className="btn butter small"
              onClick={(e) => {
                e.stopPropagation();
                claim(c);
              }}
            >
              {ico('🎁')} {t('Reclamar')}
            </button>
          ) : st === 'claimed' ? (
            <span className="tag mint">{ico(t('✓ Cobrado'))}</span>
          ) : null}
        </div>
      </li>
    );
  };

  return (
    <section className="retos">
      {pins.length > 0 && (
        <div className="reto-pins">
          <h3 className="calce-group-head">
            <span>{ico(t('📌 Anclados'))}</span>
            <small className="muted">
              {pins.length}/{MAX_PINS}
            </small>
          </h3>
          <ul className="reto-list">{pins.map(row)}</ul>
        </div>
      )}
      <div className={`checkin ${done ? 'done' : ''} ${flash === 'checkin' ? 'flash' : ''}`}>
        <span className="checkin-ico">{ico('📅')}</span>
        <div className="checkin-body">
          <b>{t('Registro diario')}</b>
          <span className="muted">
            {days === 1 ? t('Llevas 1 día registrado') : t('Llevas {n} días registrados', { n: days })}
            {nextCheck && <> · {t('Próximo premio a los {n} días', { n: nextCheck.goal })}</>}
          </span>
        </div>
        {done ? (
          <span className="tag mint">{ico(t('✓ Hoy ya te registraste'))}</span>
        ) : (
          <button type="button" className="btn butter small" onClick={register}>
            {ico('📅')} {t('Registrarme hoy')} <span className="price-chip pel">+{CHECKIN_PELUSAS}</span>
          </button>
        )}
      </div>
      <div className="retos-stats">
        <span className="stat-tile">
          <b>
            {ico('🔥')} {streak}
          </b>
          <small>{t('Días seguidos')}</small>
        </span>
        <span className="stat-tile">
          <b>
            {ico('🥇')} {profile?.stats.firsts ?? 0}
          </b>
          <small>{t('Primeros puestos')}</small>
        </span>
        <span className="stat-tile">
          <b>
            {ico('🎮')} {profile?.stats.games ?? 0}
          </b>
          <small>{t('Partidas')}</small>
        </span>
        <span className="stat-tile">
          <b>
            {ico('✨')} {profile?.specials?.length ?? 0}
          </b>
          <small>{t('Medias especiales')}</small>
        </span>
      </div>
      <p className="muted small">{t('Las partidas solo contra bots no cuentan para los retos')}</p>
      <div className="calce-filters">
        <div className="chips" role="group" aria-label={t('Mostrar')}>
          {(
            [
              ['all', t('Todos')],
              ['ready', t('Para reclamar')],
              ['open', t('En curso')],
              ['claimed', t('Cobrados')],
            ] as [RetoFilter, string][]
          ).map(([k, label]) => (
            <button key={k} type="button" className={`chip ${show === k ? 'on' : ''}`} aria-pressed={show === k} onClick={() => setShow(k)}>
              {label} <span className="chip-n">{CHALLENGES.filter(pass[k]).length}</span>
            </button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as RetoSort)} aria-label={t('Ordenar')}>
          <option value="estado">{t('Por estado')}</option>
          <option value="cerca">{t('Más cerca de lograrse')}</option>
          <option value="premio">{t('Mejor premio')}</option>
          <option value="familia">{t('Por tipo de reto')}</option>
        </select>
      </div>
      {!list.length && <p className="muted calce-empty">{t('No hay retos con este filtro')}</p>}
      {groups.map(([head, items]) => (
      <div key={head?.family ?? 'all'} className="calce-group">
        {head && (
          <h3 className="calce-group-head">
            <span>{ico(head.icon)} {t(head.name)}</span>
            <small className="muted">{t('{a} de {b} cobrados', { a: items.filter((c) => stateOf(c) === 'claimed').length, b: items.length })}</small>
          </h3>
        )}
      <ul className="reto-list">
        {items.map(row)}
      </ul>
      </div>
      ))}
      {detail && (
        <RetoDetail
          c={detail}
          profile={profile}
          t={t}
          onClose={() => setDetail(null)}
          onClaim={() => {
            claim(detail);
          }}
          onPin={() => pin(detail)}
        />
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Calcepedia

type Filter = 'all' | 'seen' | 'missing' | 'special' | 'available' | 'legend';
/** rareza (agrupados), los que te faltan menos para su especial, los que más has juntado, por nombre */
type SockSort = 'rareza' | 'cerca' | 'pares' | 'nombre';
type Book = 'socks' | 'peste';

function Calcepedia({ profile, t }: { profile: Profile | null; t: T }) {
  // La Peste no es un calcetín para coleccionar: tiene su propia sección con sus estilos
  const [book, setBook] = useState<Book>('socks');
  return (
    <>
      <nav className="chips calce-books" role="tablist">
        <button type="button" role="tab" aria-selected={book === 'socks'} className={`chip ${book === 'socks' ? 'on' : ''}`} onClick={() => setBook('socks')}>
          {ico('🧦')} {t('Calcetines')}
        </button>
        <button type="button" role="tab" aria-selected={book === 'peste'} className={`chip ${book === 'peste' ? 'on' : ''}`} onClick={() => setBook('peste')}>
          {ico('🪰')} {t('La Peste')}
        </button>
      </nav>
      {book === 'socks' ? <SockBook profile={profile} t={t} /> : <PesteBook profile={profile} t={t} />}
    </>
  );
}

/** Los estilos de La Peste: los tuyos se ponen con un toque (igual que en la tienda), los demás llevan a la tienda. */
function PesteBook({ profile, t }: { profile: Profile | null; t: T }) {
  const items = itemsOf('peste').sort((a, b) => RARITY_ORDER.indexOf(rarityOf(a)) - RARITY_ORDER.indexOf(rarityOf(b)));
  const on = profile?.equipped.peste ?? 'peste:clasica';
  const mine = (i: Item) => !!profile && owns(profile, i);
  const have = items.filter(mine).length;
  const put = (i: Item) => {
    sfx.select();
    equip(i);
  };
  return (
    <section className="calcepedia">
      <div className="calce-head panel">
        <div>
          <h2>{ico(t('🪰 La Peste'))}</h2>
          <p className="muted">{t('Nadie la quiere: quien se queda con ella al final, pierde')}</p>
          <p className="muted small calce-fav-line">
            {ico(t('⭐ Toca uno de tus estilos para ponértelo: la primera persona que recibe cada Peste le pone su estilo'))}
          </p>
        </div>
        <div className="calce-count">
          <span className="stat-tile">
            <b>
              {have}/{items.length}
            </b>
            <small>{t('Estilos')}</small>
          </span>
        </div>
      </div>
      <div className="calce-grid">
        {items.map((i) => {
          const r = rarityOf(i);
          const yours = mine(i);
          const worn = on === i.id;
          const body = (
            <>
              <span className="rarity-dot" title={t(RARITY_LABEL[r])} />
              {worn && (
                <span className="calce-fav" title={t('Equipado')}>
                  {ico('⭐')}
                </span>
              )}
              <CardFace kind={PESTE_ID} skin={i.key} special={false} style={{ ['--card-w' as string]: '62px' }} />
              <b>{t(i.name)}</b>
              <small className="muted">{worn ? ico(t('✓ Equipado')) : yours ? t('Toca para ponértela') : i.price.type === 'reward' ? ico(t('🏆 Premio de reto')) : i.price.type === 'level' ? ico(t('⭐ Nivel {n}', { n: i.price.level })) : ico(t('🛍️ En la tienda'))}</small>
            </>
          );
          return yours ? (
            <button key={i.id} type="button" className={`calce-card r-${r} ${worn ? 'is-special' : ''}`} aria-pressed={worn} onClick={() => put(i)}>
              {body}
            </button>
          ) : (
            <Link key={i.id} href={`/tienda?c=peste&item=${i.id}`} className={`calce-card r-${r} locked-skin`}>
              {body}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function SockBook({ profile, t }: { profile: Profile | null; t: T }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [rarity, setRarity] = useState<Rarity | ''>('');
  const [sort, setSort] = useState<SockSort>('rareza');
  const [open, setOpen] = useState<string | null>(null);
  const count = (k: string) => profile?.socks?.[k] ?? 0;
  const special = (k: string) => !!profile?.specials?.includes(k);
  const seen = COLLECTIBLE.filter((k) => count(k) > 0).length;
  const specials = COLLECTIBLE.filter(special).length;
  // legendarias: se ganan con retos (y desde ahí pueden salir en tus partidas)
  const won = (k: string) => !!profile?.legends?.includes(k);
  const isLegend = (k: string) => LEGENDS.includes(k);
  const howTo = (k: string) => CHALLENGES.find((c) => c.prize.sock === k);
  const legends = LEGENDS.filter(won).length;
  const known = (k: string) => count(k) > 0 || special(k) || profile?.fav === k || won(k);
  // puede salir en tus partidas: cualquier calcetín de la colección y las legendarias que ya ganaste
  const available = (k: string) => !isLegend(k) || won(k);
  const pass: Record<Filter, (k: string) => boolean> = {
    all: () => true,
    seen: (k) => count(k) > 0,
    missing: (k) => !known(k),
    special: special,
    available,
    legend: isLegend,
  };
  // qué tan cerca está su media especial (0 a 1); las que ya tienes o no puedes juntar, al final
  const near = (k: string) => (special(k) || !available(k) ? -1 : Math.min(count(k), specialAt(k)) / specialAt(k));
  const byRarity = (a: string, b: string) => RARITY_ORDER.indexOf(sockInfo(a).rarity) - RARITY_ORDER.indexOf(sockInfo(b).rarity);
  const byName = (a: string, b: string) => (known(a) ? 0 : 1) - (known(b) ? 0 : 1) || t(getSock(a).name).localeCompare(t(getSock(b).name));
  const cmp: Record<SockSort, (a: string, b: string) => number> = {
    rareza: (a, b) => byRarity(a, b) || near(b) - near(a),
    cerca: (a, b) => near(b) - near(a) || byRarity(a, b),
    pares: (a, b) => count(b) - count(a) || byRarity(a, b),
    nombre: byName,
  };
  const ids = [...COLLECTIBLE, ...LEGENDS]
    .filter((k) => !rarity || sockInfo(k).rarity === rarity)
    .filter(pass[filter])
    .sort(cmp[sort]);
  // por rareza van agrupados, con cuántos llevas de cada grupo
  const groups: [Rarity | null, string[]][] =
    sort === 'rareza' ? RARITY_ORDER.map((r) => [r, ids.filter((k) => sockInfo(k).rarity === r)] as [Rarity, string[]]).filter(([, l]) => l.length) : [[null, ids]];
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
            {t('Cada par que guardas queda registrado. Las medias especiales se desbloquean juntando de 10 a 200 pares de un calcetín (según su dificultad) o ganándolas en los retos')}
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
          <span className="stat-tile">
            <b>
              {ico('👑')} {legends}/{LEGENDS.length}
            </b>
            <small>{t('Legendarias')}</small>
          </span>
        </div>
      </div>

      <div className="calce-filters">
        <div className="chips" role="group" aria-label={t('Mostrar')}>
          {(
            [
              ['all', t('Todos')],
              ['seen', t('Vistos')],
              ['missing', t('Sin info')],
              ['available', t('Disponibles')],
              ['special', t('Especiales')],
              ['legend', t('Legendarias')],
            ] as [Filter, string][]
          ).map(([k, label]) => (
            <button key={k} type="button" className={`chip ${filter === k ? 'on' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {label} <span className="chip-n">{[...COLLECTIBLE, ...LEGENDS].filter((x) => (!rarity || sockInfo(x).rarity === rarity) && pass[k](x)).length}</span>
            </button>
          ))}
        </div>
        <div className="calce-selects">
          <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | '')} aria-label={t('Rareza')}>
            <option value="">{t('Cualquier rareza')}</option>
            {RARITY_ORDER.map((r) => (
              <option key={r} value={r}>
                {t(RARITY_LABEL[r])}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as SockSort)} aria-label={t('Ordenar')}>
            <option value="rareza">{t('Por rareza')}</option>
            <option value="cerca">{t('Próxima especial')}</option>
            <option value="pares">{t('Más pares')}</option>
            <option value="nombre">{t('Por nombre')}</option>
          </select>
        </div>
      </div>
      {filter === 'available' && <p className="muted small">{t('Los que pueden salir en tus partidas: toda la colección y las legendarias que ya ganaste')}</p>}
      {sort === 'cerca' && <p className="muted small">{t('Primero los que tienen su media especial más cerca')}</p>}
      {!ids.length && <p className="muted calce-empty">{t('No hay calcetines con estos filtros')}</p>}

      {groups.map(([r, list]) => (
      <div key={r ?? 'all'} className="calce-group">
        {r && (
          <h3 className="calce-group-head">
            <span className={`rarity-pill r-${r}`}>{t(RARITY_LABEL[r])}</span>
            <small className="muted">{t('{a} de {b} vistos', { a: list.filter((k) => count(k) > 0).length, b: list.length })}</small>
          </h3>
        )}
      <div className="calce-grid">
        {list.map((k) => {
          const n = count(k);
          const seenIt = known(k);
          const info = sockInfo(k);
          return (
            <button
              key={k}
              type="button"
              className={`calce-card r-${info.rarity} ${seenIt ? '' : 'unknown'} ${special(k) ? 'is-special' : ''}`}
              onClick={() => setOpen(k)}
            >
              <span className="rarity-dot" title={t(RARITY_LABEL[info.rarity])} />
              {fresh.includes(k) && <span className="calce-new">{t('¡Nuevo!')}</span>}
              {fav === k && (
                <span className="calce-fav" title={t('Calcetín favorito')}>
                  {ico('⭐')}
                </span>
              )}
              <CardFace kind={k} special={special(k)} style={{ ['--card-w' as string]: '62px' }} />
              <b>{seenIt ? t(getSock(k).name) : '???'}</b>
              <small className="muted">
                {isLegend(k) && !won(k)
                  ? ico(t('🏆 Premio de reto'))
                  : special(k)
                    ? ico(t('✨ Especial'))
                    : t('{n}/{max} pares', {
                        n: Math.min(n, specialAt(k)),
                        max: specialAt(k),
                      })}
              </small>
              {/* cuánto falta para su media especial */}
              {!special(k) && !(isLegend(k) && !won(k)) && (
                <span className="calce-bar" aria-hidden>
                  <i style={{ width: `${Math.round((Math.min(n, specialAt(k)) / specialAt(k)) * 100)}%` }} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      </div>
      ))}

      {sel && open && (
        <div className="modal-backdrop" onClick={() => setOpen(null)}>
          <div className={`modal panel calce-modal r-${sockInfo(open).rarity}`} role="dialog" aria-label={t(sel.name)} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-x" onClick={() => setOpen(null)} aria-label={t('Cerrar')}>
              ✕
            </button>
            <div className="calce-pair">
              <CardFace kind={open} special={false} style={{ ['--card-w' as string]: '96px' }} />
              <CardFace kind={open} special className={special(open) ? '' : 'locked'} style={{ ['--card-w' as string]: '96px' }} />
            </div>
            <span className={`rarity-pill r-${sockInfo(open).rarity}`}>{t(RARITY_LABEL[sockInfo(open).rarity])}</span>
            <h2>{count(open) > 0 || special(open) || fav === open || won(open) ? t(sel.name) : '???'}</h2>
            <p>{t(sockInfo(open).desc)}</p>
            {isLegend(open) && (
              <>
                <LegendUnlock kind={open} profile={profile} />
                {won(open) && <p className="calce-legend">{ico(t('👑 Es tuya: puede salir en el mazo de tus partidas'))}</p>}
              </>
            )}
            <p className="calce-diff">
              <span className="muted">{t('Dificultad de la especial')}</span>{' '}
              <span className="diff-dots" aria-label={t('Nivel {n} de 5', { n: specialTier(open) })}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <i key={i} className={i <= specialTier(open) ? 'on' : ''} />
                ))}
              </span>{' '}
              <b>{t('{n} pares', { n: specialAt(open) })}</b>
            </p>
            {!special(open) && (
              <div className="xpbar">
                <div
                  style={{
                    width: `${Math.round((Math.min(count(open), specialAt(open)) / specialAt(open)) * 100)}%`,
                  }}
                />
              </div>
            )}
            <SpecialUnlock kind={open} profile={profile} />
            {!special(open) && <p className="muted small">{t('Llevas {n} pares guardados. Con {max} desbloqueas su media especial', { n: count(open), max: specialAt(open) })}</p>}
            {(!isLegend(open) || won(open)) && (
              <div className="calce-fav-box">
                <button type="button" className={`btn ${fav === open ? 'butter' : 'ghost'}`} aria-pressed={fav === open} onClick={() => toggleFav(open)}>
                  {ico(fav === open ? '⭐' : '☆')} {fav === open ? t('Es tu favorito') : t('Marcar como favorito')}
                </button>
                <small className="muted">{t('Sale en tu perfil y tiene más probabilidad de salir en tus partidas')}</small>
              </div>
            )}
            {count(open) === 0 && !isLegend(open) && (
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
