'use client';

import { ItemUnlock } from '@/components/Unlock';
import { FxBack } from '@/components/BackFx';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { PESTE_ID } from '@pp/engine';
import { AdSlot, Avatar, CardBack, CardFace, Emote, Footer, TopNav } from '@/components/bits';
import {
  BUNDLES,
  CATEGORY_HINT,
  CATEGORY_ICON,
  CATEGORY_LABEL,
  DARK_FONDOS,
  DEFAULT_EQUIPPED,
  ITEMS,
  RARITY_LABEL,
  RARITY_ORDER,
  SET_LABEL,
  SET_ORDER,
  bundleItems,
  bundleReady,
  titleText,
  getItem,
  itemsOf,
  rarityOf,
  type Category,
  type Item,
  type Rarity,
} from '@/lib/cosmetics';
import { buyWithPelusas, equip, levelOf, owns, useProfile, type Profile } from '@/lib/profile';
import { sfx } from '@/lib/sound';
import { Rich, useT, type T } from '@/lib/i18n';
import { authEnabled, refreshPurchases, useAuth } from '@/lib/auth';
import { openCheckout } from '@/lib/paddle';
import { paymentsOn, priceFor } from '@/lib/payments';
import { Wardrobe } from '@/components/Wardrobe';
import { openProfile } from '@/components/ProfileCard';

import { Icon, ico } from '@/lib/icons';
import { AVATAR_ART } from '@/lib/art';
const CATS: Category[] = ['avatar', 'back', 'frame', 'peste', 'fondo', 'titulo', 'efecto', 'emotes'];
type Own = 'all' | 'mine' | 'afford' | 'locked';
type Sort = 'cheap' | 'set' | 'name' | 'new';
type Slot = keyof typeof DEFAULT_EQUIPPED;

/** Valor para ordenar por precio: gratis < pelusas < nivel < premio de reto < premium. */
function cost(i: Item) {
  const p = i.price;
  if (p.type === 'free') return 0;
  if (p.type === 'pelusas') return p.amount;
  if (p.type === 'level') return 100_000 + p.level;
  if (p.type === 'reward') return 150_000;
  return 200_000;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** me: tu ícono puesto (los marcos se ven con tu cara, no con uno de ejemplo). */
function Preview({ item, size = 'md', me = '🐱', back = 'cesto' }: { item: Item; size?: 'sm' | 'md' | 'lg'; me?: string; back?: string }) {
  const big = size === 'lg';
  const sm = size === 'sm';
  const cardW = big ? '74px' : sm ? '30px' : '56px';
  switch (item.category) {
    case 'avatar':
      return <Avatar emoji={item.emoji ?? '🧦'} size={big ? 96 : sm ? 42 : 66} />;
    case 'back':
      return <CardBack back={item.key} style={{ ['--card-w' as string]: cardW }} />;
    case 'frame':
      return <Avatar emoji={me} frame={item.key} size={big ? 86 : sm ? 40 : 58} />;
    case 'peste':
      return <CardFace kind={PESTE_ID} skin={item.key} style={{ ['--card-w' as string]: cardW }} />;
    case 'fondo':
      return <span className={`fondo-swatch fondo-${item.key} ${sm ? 'mini' : ''}`} />;
    case 'titulo':
      return <TitleChip item={item} big={big} />;
    case 'efecto':
      // con tu dorso puesto
      return <FxBack back={back} fx={item.key} width={cardW} />;
    case 'emotes': {
      // en miniatura solo caben 4 (en una cuadrícula de 2×2)
      const all = item.desc.split(' ');
      return (
        <span className={`emote-preview ${sm ? 'mini' : ''}`}>
          {(sm ? all.slice(0, 4) : all).map((e) => (
            <Emote key={e} e={e} size={big ? 34 : sm ? 18 : 26} />
          ))}
        </span>
      );
    }
  }
}

/** Un título tal como sale en la tarjeta de perfil. */
function TitleChip({ item, big }: { item: Item; big?: boolean }) {
  const t = useT();
  return <span className={`title-chip ${big ? 'big' : ''} ${item.key === 'ninguno' ? 'none' : ''}`}>{item.key === 'ninguno' ? '—' : t(item.name)}</span>;
}

/** El pie de cada tarjeta: estado o precio. */
function PriceChip({ item, have, on, profile, t }: { item: Item; have: boolean; on: boolean; profile: Profile | null; t: T }) {
  if (on) return <span className="price-chip on">{ico(t('✓ Equipado'))}</span>;
  if (have) return <span className="price-chip mine">{item.price.type === 'free' ? t('Gratis') : t('Tuyo')}</span>;
  const p = item.price;
  if (p.type === 'pelusas') {
    const short = (profile?.pelusas ?? 0) < p.amount;
    return <span className={`price-chip pel ${short ? 'short' : ''}`}><Icon name="pelusa" /> {p.amount}</span>;
  }
  if (p.type === 'level') return <span className="price-chip lock"><Icon name="lock" /> {t('Nivel {n}', { n: p.level })}</span>;
  if (p.type === 'reward') return <span className="price-chip lock">{ico('🏆')} {t('Reto')}</span>;
  return <span className="price-chip prem"><Icon name="premium" /> {t('Premium')}</span>;
}

export function Tienda() {
  const profile = useProfile();
  const t = useT();
  const auth = useAuth();
  const [cat, setCat] = useState<Category>('avatar');
  const [q, setQ] = useState('');
  const [own, setOwn] = useState<Own>('all');
  const [rarity, setRarity] = useState<Rarity | ''>('');
  const [set, setSet] = useState('');
  const [sort, setSort] = useState<Sort>('cheap');
  const [selId, setSelId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; good?: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [flashBundle, setFlashBundle] = useState<string | null>(null);
  const [closet, setCloset] = useState(false);
  const msgTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // la pestaña vive en la URL (?c=back) para poder compartirla o volver a ella
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const c = qs.get('c') as Category | null;
    if (c && CATS.includes(c)) setCat(c);
    if (qs.get('armario') === '1') setCloset(true);
    // ?item=peste:slime abre ese artículo en el probador (p. ej. desde la Calcepedia)
    const item = qs.get('item');
    if (item && getItem(item)) setSelId(item);
  }, []);

  const pickCat = (c: Category) => {
    setCat(c);
    setSet('');
    setSelId(null);
    const url = new URL(window.location.href);
    url.searchParams.set('c', c);
    window.history.replaceState(null, '', url);
  };

  const flash = (text: string, good = false) => {
    setMsg({ text, good });
    if (msgTimer.current) clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMsg(null), 3200);
  };

  const lvl = profile ? levelOf(profile.xp) : null;
  const level = lvl?.level ?? 1;
  const pelusas = profile?.pelusas ?? 0;
  const equipped: Record<string, string> = profile?.equipped ?? DEFAULT_EQUIPPED;
  const isOn = (i: Item) => i.category !== 'emotes' && equipped[i.category] === i.id;
  const has = (i: Item) => (profile ? owns(profile, i) : i.price.type === 'free');

  const all = useMemo(() => itemsOf(cat), [cat]);
  const sets = useMemo(() => SET_ORDER.filter((s) => all.some((i) => i.set === s)), [all]);

  const shown = useMemo(() => {
    const words = norm(q.trim()).split(/\s+/).filter(Boolean);
    const mine = (i: Item) => (profile ? owns(profile, i) : i.price.type === 'free');
    const list = all.filter((i) => {
      if (rarity && rarityOf(i) !== rarity) return false;
      if (set && i.set !== set) return false;
      if (own === 'mine' && !mine(i)) return false;
      if (own === 'locked' && mine(i)) return false;
      if (own === 'afford' && (mine(i) || i.price.type !== 'pelusas' || i.price.amount > (profile?.pelusas ?? 0))) return false;
      if (words.length) {
        const hay = norm(`${t(i.name)} ${i.category === 'emotes' ? '' : t(i.desc)} ${t(SET_LABEL[i.set] ?? '')} ${t(RARITY_LABEL[rarityOf(i)])}`);
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const byName = (a: Item, b: Item) => t(a.name).localeCompare(t(b.name));
    const r = (i: Item) => RARITY_ORDER.indexOf(rarityOf(i));
    const s = (i: Item) => SET_ORDER.indexOf(i.set);
    const cmp: Record<Sort, (a: Item, b: Item) => number> = {
      // siempre de menor a mayor precio (dentro de cada colección o novedad)
      cheap: (a, b) => cost(a) - cost(b) || r(a) - r(b) || byName(a, b),
      set: (a, b) => s(a) - s(b) || cost(a) - cost(b) || byName(a, b),
      name: (a, b) => byName(a, b) || cost(a) - cost(b),
      new: (a, b) => Number(!!b.fresh) - Number(!!a.fresh) || cost(a) - cost(b) || byName(a, b),
    };
    return [...list].sort(cmp[sort]);
  }, [all, q, own, rarity, set, sort, profile, t]);

  const groups = useMemo(() => {
    if (sort !== 'set') return [{ key: '', items: shown }];
    const out: { key: string; items: Item[] }[] = [];
    for (const i of shown) {
      const last = out[out.length - 1];
      if (last && last.key === i.set) last.items.push(i);
      else out.push({ key: i.set, items: [i] });
    }
    return out;
  }, [shown, sort]);

  const filtered = q !== '' || own !== 'all' || rarity !== '' || set !== '';
  const resetFilters = () => {
    setQ('');
    setOwn('all');
    setRarity('');
    setSet('');
  };

  const sel = selId ? (getItem(selId) ?? null) : null;

  // ---- probador: lo que llevas puesto + lo que estás mirando ----
  const worn = (c: Slot) => getItem(equipped[c]) ?? getItem(DEFAULT_EQUIPPED[c])!;
  const tryOn = (c: Slot) => (sel && sel.category === c ? sel : worn(c));
  const look = {
    avatar: tryOn('avatar').emoji ?? '🧦',
    frame: tryOn('frame').key,
    back: tryOn('back').key,
    peste: tryOn('peste').key,
    fondo: tryOn('fondo').key,
    titulo: tryOn('titulo').id,
    efecto: tryOn('efecto').key,
  };
  /** Tu tarjeta de presentación con lo que llevas (o lo que te estás probando, o lo de un paquete). */
  const showCard = (over: Partial<Record<Slot, Item>> = {}) => {
    const pick = (c: Slot) => over[c] ?? tryOn(c);
    openProfile({
      name: profile?.name ?? '…',
      you: true,
      preview: true,
      avatar: pick('avatar').emoji ?? '🧦',
      frame: pick('frame').key,
      back: pick('back').key,
      peste: pick('peste').key,
      fondo: pick('fondo').key,
      titulo: pick('titulo').id,
      efecto: pick('efecto').key,
    });
  };

  const buy = (item: Item) => {
    const r = buyWithPelusas(item);
    if (r.ok) {
      sfx.pair();
      equip(item);
      flash(t('¡{name} es tuyo!', { name: t(item.name) }), true);
    } else {
      sfx.nope();
      flash(r.error ?? t('No se pudo comprar'));
    }
  };

  const goBundle = (bundle: string) => {
    document.getElementById(`bundle-${bundle}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlashBundle(bundle);
    setTimeout(() => setFlashBundle(null), 2200);
  };

  // Tras pagar, Paddle avisa a nuestro servidor y este registra la compra: la esperamos unos segundos.
  const waitDelivery = async (bundle: string) => {
    const name = t(BUNDLES.find((b) => b.id === bundle)?.name ?? '');
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      if ((await refreshPurchases()).includes(bundle)) {
        sfx.pair();
        flash(t('¡{name} es tuyo!', { name }), true);
        return;
      }
    }
    flash(t('Tu pago está confirmado; la entrega está tardando. Recarga la página en unos minutos'));
  };

  const buyPremium = async (bundle: string) => {
    if (!paymentsOn || !priceFor(bundle) || !bundleReady(bundle)) {
      flash(t('La tienda premium abrirá muy pronto. ¡Gracias por tu interés! 💚'));
      return;
    }
    if (!auth.user) {
      flash(t('Entra con tu cuenta para comprar: así tus compras quedan guardadas'));
      return;
    }
    setBusy(bundle);
    try {
      await openCheckout({
        bundle,
        userId: auth.user.id,
        email: auth.user.email,
        lang: t.lang,
        dark: document.documentElement.dataset.theme === 'night',
        onPaid: () => {
          flash(t('¡Pago recibido! Entregando tu paquete…'), true);
          void waitDelivery(bundle);
        },
        onClosed: () => setBusy(null),
      });
    } catch {
      flash(t('No se pudo conectar con el pago'));
      setBusy(null);
    }
  };

  const action = (item: Item) => {
    const have = has(item);
    // las reacciones no se «equipan»: con tenerlas ya salen en el panel de la sala
    if (item.category === 'emotes' && have) return <span className="tag mint">{ico(t('✓ Desbloqueado'))}</span>;
    if (isOn(item)) return <span className="tag mint">{ico(t('✓ Equipado'))}</span>;
    if (have)
      return (
        <button
          className="btn"
          onClick={() => {
            equip(item);
            sfx.select();
            flash(t('¡Listo! Llevas {name}', { name: t(item.name) }), true);
          }}
        >
          {t('Equipar')}
        </button>
      );
    const p = item.price;
    if (p.type === 'pelusas') {
      const missing = p.amount - pelusas;
      return missing > 0 ? (
        <>
          <button className="btn butter" disabled>
            <Icon name="pelusa" /> {p.amount}
          </button>
          <small className="muted">
            {t('Te faltan {n} pelusas', { n: missing })} <Link href="/">{t('¡A jugar!')}</Link>
          </small>
        </>
      ) : (
        <button className="btn butter" onClick={() => buy(item)}>
          {t('Comprar')} · <Icon name="pelusa" /> {p.amount}
        </button>
      );
    }
    if (p.type === 'level') {
      const pct = Math.min(100, Math.round(((level - 1 + (lvl?.progress ?? 0)) / Math.max(1, p.level - 1)) * 100));
      return (
        <div className="lock-progress">
          <div className="row between">
            <b><Icon name="lock" /> {t('Nivel {n}', { n: p.level })}</b>
            <small className="muted">{t('Vas en el {n}', { n: level })}</small>
          </div>
          <div className="xpbar">
            <div style={{ width: `${pct}%` }} />
          </div>
          <small className="muted">{t('Se desbloquea solo al subir de nivel jugando')}</small>
        </div>
      );
    }
    if (p.type === 'free') return null;
    if (p.type === 'reward')
      return (
        <Link className="btn lav" href="/ranking?tab=retos">
          {ico('🏆')} {t('Se gana en Retos')}
        </Link>
      );
    return (
      <button className="btn coral" onClick={() => goBundle(p.bundle)}>
        <Icon name="premium" /> {t('Ver paquete')}
      </button>
    );
  };

  return (
    <>
      <TopNav />
      <main className="shell shop">
        {closet && <Wardrobe onClose={() => setCloset(false)} />}
        {msg && (
          <div className="toasts">
            <div className={`toast ${msg.good ? 'good' : 'warn'}`}>{msg.text}</div>
          </div>
        )}

        <header className="shop-head">
          <div>
            <h1 className="page-title">{ico(t('🛍️ Tienda de la lavandería'))}</h1>
            <p className="muted" style={{ margin: 0 }}>
              <Rich text={t('Gana **pelusas** ☁️ jugando y cámbialas por cosméticos. Todo es visual: nunca da ventaja en el juego')} />
            </p>
          </div>
          <div className="wallet">
            <button type="button" className="btn small closet-btn" onClick={() => setCloset(true)}>
              <Icon name="tryon" /> {t('Armario')}
            </button>
            <button type="button" className="btn small ghost" onClick={() => showCard()}>
              {ico('🪪')} {t('Mi tarjeta')}
            </button>
            {profile?.admin && (
              <span className="currency admin-chip" title={t('Pase de admin: todo desbloqueado')}>
                <Icon name="settings" /> {t('Admin')}
              </span>
            )}
            <span className="currency"><Icon name="pelusa" /> {pelusas}</span>
            <span className="currency level-chip" title={t('{n} XP para el siguiente nivel', { n: lvl?.toNext ?? 0 })}>
              <Icon name="star" /> {t('Nivel {n}', { n: level })}
              <span className="mini-xp">
                <span style={{ width: `${Math.round((lvl?.progress ?? 0) * 100)}%` }} />
              </span>
            </span>
          </div>
        </header>

        <nav className="shop-tabs" aria-label={t('Categorías')}>
          {CATS.map((c) => {
            const list = itemsOf(c);
            const mine = list.filter(has).length;
            return (
              <button key={c} type="button" className={`shop-tab ${cat === c ? 'on' : ''}`} aria-pressed={cat === c} onClick={() => pickCat(c)}>
                <CategoryIcon c={c} />
                <span className="lbl">{t(CATEGORY_LABEL[c])}</span>
                <span className="cnt">
                  {mine}/{list.length}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="shop-layout">
          <section className="shop-main">
            <div className="shop-toolbar">
              <p className="muted cat-hint">{t(CATEGORY_HINT[cat])}</p>
              <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Buscar…')} aria-label={t('Buscar')} />
              <div className="chips" role="group" aria-label={t('Mostrar')}>
                {(
                  [
                    ['all', t('Todo')],
                    ['mine', t('Míos')],
                    ['afford', t('Me alcanza')],
                    ['locked', t('Por conseguir')],
                  ] as [Own, string][]
                ).map(([k, label]) => (
                  <button key={k} type="button" className={`chip ${own === k ? 'on' : ''}`} aria-pressed={own === k} onClick={() => setOwn(k)}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="selects">
                {sets.length > 1 && (
                  <select value={set} onChange={(e) => setSet(e.target.value)} aria-label={t('Colección')}>
                    <option value="">{t('Todas las colecciones')}</option>
                    {sets.map((s) => (
                      <option key={s} value={s}>
                        {t(SET_LABEL[s])}
                      </option>
                    ))}
                  </select>
                )}
                <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | '')} aria-label={t('Rareza')}>
                  <option value="">{t('Cualquier rareza')}</option>
                  {RARITY_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {t(RARITY_LABEL[r])}
                    </option>
                  ))}
                </select>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t('Ordenar')}>
                  <option value="cheap">{t('Por precio')}</option>
                  <option value="set">{t('Por colección')}</option>
                  <option value="new">{t('Novedades')}</option>
                  <option value="name">{t('Nombre (A-Z)')}</option>
                </select>
              </div>
            </div>

            {filtered && (
              <div className="row between shop-count">
                <small className="muted">{t('{n} resultados', { n: shown.length })}</small>
                <button type="button" className="link-btn" onClick={resetFilters}>
                  {t('Quitar filtros')}
                </button>
              </div>
            )}

            {shown.length === 0 ? (
              <div className="shop-empty panel">
                <span style={{ fontSize: '2.4rem' }}><Icon name="basket" /></span>
                <p>{t('No hay nada con esos filtros')}</p>
                <button type="button" className="btn small ghost" onClick={resetFilters}>
                  {t('Quitar filtros')}
                </button>
              </div>
            ) : (
              groups.map((g) => (
                <div key={g.key || 'all'} className="item-group">
                  {g.key && (
                    <h3 className="group-title">
                      {t(SET_LABEL[g.key])}{' '}
                      <small>
                        {g.items.filter(has).length}/{g.items.length}
                      </small>
                    </h3>
                  )}
                  <div className="items-grid">
                    {g.items.map((item) => {
                      const have = has(item);
                      const on = isOn(item);
                      const r = rarityOf(item);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`item r-${r} ${on ? 'equipped' : ''} ${have ? 'owned' : 'not-owned'} ${selId === item.id ? 'sel' : ''}`}
                          aria-pressed={selId === item.id}
                          onClick={() => {
                            setSelId(selId === item.id ? null : item.id);
                            sfx.select();
                          }}
                        >
                          {item.fresh && !have && <span className="badge-new">{t('Nuevo')}</span>}
                          <span className="rarity-dot" title={t(RARITY_LABEL[r])} />
                          <span className="preview">
                            <Preview item={item} me={look.avatar} back={look.back} />
                          </span>
                          <span className="name">{t(item.name)}</span>
                          <PriceChip item={item} have={have} on={on} profile={profile} t={t} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </section>

          <aside className={`fitting panel ${sel ? 'open' : ''}`} aria-label={t('Probador')}>
            <div className="fitting-head">
              <b><Icon name="tryon" /> {t('Probador')}</b>
              {sel && (
                <button type="button" className="modal-x" aria-label={t('Cerrar')} onClick={() => setSelId(null)}>
                  ✕
                </button>
              )}
            </div>
            <div className="stage">
              {sel?.category === 'emotes' ? (
                <Preview item={sel} size="lg" me={look.avatar} />
              ) : sel?.category === 'fondo' || sel?.category === 'titulo' ? (
                // así se verá tu tarjeta de perfil
                <div className={`fondo-mini fondo-${look.fondo} ${look.fondo !== 'crema' ? (DARK_FONDOS.has(look.fondo) ? 'fondo-dark' : 'fondo-light') : ''}`}>
                  <Avatar emoji={look.avatar} frame={look.frame} size={60} />
                  <div>
                    <b>{profile?.name ?? '…'}</b>
                    {titleText(look.titulo) && <span className="pf-title">{t(titleText(look.titulo)!)}</span>}
                    <span className="tag butter">{t('Nv {n}', { n: profile ? levelOf(profile.xp).level : 1 })}</span>
                  </div>
                </div>
              ) : (
                <>
                  <div className="stage-me">
                    <Avatar emoji={look.avatar} frame={look.frame} size={84} />
                    <span className="stage-name">{profile?.name ?? '…'}</span>
                  </div>
                  <div className="stage-cards">
                    <FxBack back={look.back} fx={look.efecto} width="58px" />
                    <CardFace kind={PESTE_ID} skin={look.peste} style={{ ['--card-w' as string]: '58px' }} />
                  </div>
                </>
              )}
            </div>
            {sel ? (
              <div className="fitting-info">
                <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <span className={`rarity-pill r-${rarityOf(sel)}`}>{t(RARITY_LABEL[rarityOf(sel)])}</span>
                  <span className="tag">{t(SET_LABEL[sel.set] ?? '')}</span>
                  {sel.fresh && !has(sel) && <span className="tag coral">{t('Nuevo')}</span>}
                </div>
                <h3>{t(sel.name)}</h3>
                {sel.category !== 'emotes' && <p className="muted">{t(sel.desc)}</p>}
                <ItemUnlock item={sel} profile={profile} />
                <div className="fitting-action">{action(sel)}</div>
                {sel.category !== 'emotes' && (
                  <button type="button" className="link-btn fitting-card" onClick={() => showCard()}>
                    {ico('🪪')} {t('Ver en mi tarjeta')}
                  </button>
                )}
              </div>
            ) : (
              <p className="muted fitting-empty">{t('Toca cualquier objeto para probártelo antes de comprarlo')}</p>
            )}
          </aside>
        </div>

        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />

        <h2 style={{ marginTop: 26 }}>{ico(t('✨ Paquetes premium'))}</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {t('Desbloquean estilos exclusivos para tus partidas')}{' '}
          {authEnabled && !auth.user && <Link href="/cuenta">{t('Crea tu cuenta para guardar tus compras')}</Link>}
        </p>
        <div className="grid-2">
          {BUNDLES.filter((b) => bundleReady(b.id))
            .sort((a, b) => a.usd - b.usd)
            .map((b) => {
            const items = bundleItems(b.id);
            // la tarjeta con lo del paquete puesto (lo primero de cada tipo)
            const bundleLook = () => {
              const over: Partial<Record<Slot, Item>> = {};
              for (const i of items) if (i.category !== 'emotes' && !over[i.category as Slot]) over[i.category as Slot] = i;
              showCard(over);
            };
            const got = profile && items.length > 0 && items.every((i) => owns(profile, i));
            return (
              <div key={b.id} id={`bundle-${b.id}`} className={`panel bundle ${flashBundle === b.id ? 'flash' : ''}`}>
                <BundleEmblem emoji={b.emoji} />
                <div>
                  <b style={{ fontSize: '1.1rem' }}>{t(b.name)}</b>
                  <div className="muted" style={{ fontSize: '0.9rem' }}>
                    {t(b.desc)}
                  </div>
                  {items.length > 0 && (
                    <div className="bundle-items">
                      {items.map((i) => (
                        <span key={i.id} className="bundle-thumb" title={t(i.name)}>
                          <Preview item={i} size="sm" me={look.avatar} back={look.back} />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="bundle-buy">
                  {got ? (
                    <span className="tag mint">{ico(t('✓ Lo tienes'))}</span>
                  ) : (
                    <button type="button" className="btn coral" disabled={busy === b.id} onClick={() => buyPremium(b.id)}>
                      US$ {b.usd.toFixed(2)}
                    </button>
                  )}
                  <button type="button" className="btn small ghost" onClick={bundleLook}>
                    {ico('🪪')} {t('Ver tarjeta')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <p className="muted small" style={{ marginTop: 14 }}>
          {t('Pagos únicos, sin suscripción. Precios en dólares con impuestos incluidos; el pago lo procesa Paddle.com, nuestro revendedor')}{' '}
          <Link href="/reembolsos">{t('Reembolso en 14 días')}</Link> · <Link href="/terminos">{t('Términos')}</Link>
        </p>
      </main>
      <Footer />
    </>
  );
}

/** Icono de cada categoría con el arte del juego (no el emoji del sistema). Avatares, dorsos y
 *  reacciones usan un ejemplo de su categoría. */
function CategoryIcon({ c }: { c: Category }) {
  const src: Partial<Record<Category, string>> = {
    avatar: '/art/avatars/cat.webp',
    back: '/art/backs/cesto.webp',
    frame: '/art/icons/frame.webp',
    emotes: '/art/reactions/laugh.webp',
    fondo: '/art/icons/picture.webp',
  };
  // eslint-disable-next-line @next/next/no-img-element
  return src[c] ? <img className={`ico cat-ico cat-${c}`} src={src[c]} alt="" aria-hidden draggable={false} /> : <>{ico(CATEGORY_ICON[c])}</>;
}

/** Emblema de un pack: el avatar o el icono ilustrado que le corresponde; si no hay, el emoji. */
function BundleEmblem({ emoji }: { emoji: string }) {
  const avatar = AVATAR_ART[emoji];
  // eslint-disable-next-line @next/next/no-img-element
  if (avatar) return <img className="bundle-emblem" src={`/art/avatars/${avatar}.webp`} alt="" aria-hidden draggable={false} />;
  return <span className="bundle-emblem">{ico(emoji)}</span>;
}
