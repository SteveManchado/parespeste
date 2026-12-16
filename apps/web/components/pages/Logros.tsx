'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PESTE_ID, getSock } from '@pp/engine';
import { Avatar, CardBack, CardFace, Footer, TopNav } from '@/components/bits';
import { FxBack } from '@/components/BackFx';
import { Ranking } from '@/components/Ranking';
import { authEnabled } from '@/lib/auth';
import { COLLECTIBLE, LEGENDS, sockInfo, specialAt, specialTier } from '@/lib/calcepedia';
import { LegendUnlock, SpecialUnlock } from '@/components/Unlock';
import { CHALLENGES, ROMAN, challengeState, claimChallenge, prizeItems, type Challenge } from '@/lib/challenges';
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
          {ico(CATEGORY_ICON[item.category])} {t(item.name)}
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

/** Cómo se ve un cosmético de premio (para el detalle del reto). */
function ItemArt({ item, profile, t }: { item: Item; profile: Profile | null; t: T }) {
  const me = avatarEmoji(profile);
  const back = getItem(profile?.equipped.back ?? 'back:cesto')?.key ?? 'cesto';
  switch (item.category) {
    case 'avatar':
      return <Avatar emoji={item.emoji ?? '🧦'} size={64} />;
    case 'frame':
      return <Avatar emoji={me} frame={item.key} size={64} />;
    case 'back':
      return <CardBack back={item.key} style={{ ['--card-w' as string]: '62px' }} />;
    case 'efecto':
      return <FxBack back={back} fx={item.key} width="62px" />;
    case 'peste':
      return <CardFace kind={PESTE_ID} skin={item.key} style={{ ['--card-w' as string]: '62px' }} />;
    case 'fondo':
      return <span className={`fondo-swatch prize-fondo fondo-${item.key}`} />;
    case 'titulo':
      return <span className="title-chip">{t(titleText(item.id) ?? item.name)}</span>;
    default:
      return <span className="prize-emoji">{ico(CATEGORY_ICON[item.category])}</span>;
  }
}

/** Detalle de un reto: qué pide, cuánto llevas y cada premio dibujado. */
function RetoDetail({ c, profile, t, onClose, onClaim }: { c: Challenge; profile: Profile | null; t: T; onClose: () => void; onClaim: () => void }) {
  const st = challengeState(profile, c);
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

        {st === 'ready' ? (
          <button type="button" className="btn butter" onClick={onClaim}>
            {ico('🎁')} {t('Reclamar')}
          </button>
        ) : st === 'claimed' ? (
          <span className="tag mint">{ico(t('✓ Cobrado'))}</span>
        ) : null}
      </div>
    </div>
  );
}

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
      <ul className="reto-list">
        {list.map((c) => {
          const st = challengeState(profile, c);
          const have = profile ? Math.min(c.goal, c.progress(profile)) : 0;
          return (
            <li
              key={c.id}
              className={`reto ${st} ${flash === c.id ? 'flash' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`${t(c.name)} ${ROMAN[c.tier]}`}
              onClick={() => setDetail(c)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setDetail(c))}
            >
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
        })}
      </ul>
      {detail && (
        <RetoDetail
          c={detail}
          profile={profile}
          t={t}
          onClose={() => setDetail(null)}
          onClaim={() => {
            claim(detail);
          }}
        />
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Calcepedia

type Filter = 'all' | 'seen' | 'missing' | 'special';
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
  const ids = [...COLLECTIBLE, ...LEGENDS]
    .filter((k) => !rarity || sockInfo(k).rarity === rarity)
    .filter((k) => (filter === 'seen' ? count(k) > 0 : filter === 'missing' ? count(k) === 0 : filter === 'special' ? special(k) : true))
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
          const known = n > 0 || special(k) || fav === k || won(k);
          const info = sockInfo(k);
          return (
            <button
              key={k}
              type="button"
              className={`calce-card r-${info.rarity} ${known ? '' : 'unknown'} ${special(k) ? 'is-special' : ''}`}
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
              <b>{known ? t(getSock(k).name) : '???'}</b>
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
