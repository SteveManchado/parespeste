'use client';

import { FxBack } from '@/components/BackFx';
import { ItemUnlock } from '@/components/Unlock';
import { useEffect, useState } from 'react';
import { PESTE_ID } from '@pp/engine';
import { Avatar, CardBack, CardFace, Emote } from '@/components/bits';
import { Sock } from '@/components/Sock';
import { DEFAULT_EQUIPPED, RARITY_LABEL, RARITY_ORDER, SET_ORDER, getItem, itemsOf, rarityOf, titleText, type Category, type Item } from '@/lib/cosmetics';
import { MAX_FAV_EMOTES, equip, favEmotes, myEmotes, owns, toggleFavEmote, useProfile } from '@/lib/profile';
import { sfx } from '@/lib/sound';
import { useT } from '@/lib/i18n';
import { Icon, ico } from '@/lib/icons';

type Slot = keyof typeof DEFAULT_EQUIPPED;

const SLOTS: { cat: Slot; label: string }[] = [
  { cat: 'avatar', label: 'Ícono' },
  { cat: 'frame', label: 'Marco' },
  { cat: 'back', label: 'Dorso' },
  { cat: 'peste', label: 'La Peste' },
  { cat: 'fondo', label: 'Fondo de perfil' },
  { cat: 'titulo', label: 'Título' },
  { cat: 'efecto', label: 'Efecto' },
];
type Tab = Slot | 'emotes';
type Order = 'precio' | 'rareza' | 'nombre' | 'coleccion';

/** Para ordenar por precio: gratis < pelusas < nivel < premio < premium. */
function cost(i: Item) {
  const p = i.price;
  return p.type === 'free' ? 0 : p.type === 'pelusas' ? p.amount : p.type === 'level' ? 100_000 + p.level : p.type === 'reward' ? 150_000 : 200_000;
}

/**
 * Armario: te cambias con lo que ya tienes (sin buscarlo en la tienda) y eliges tus reacciones
 * favoritas, que salen primero en el panel de reacciones de la sala.
 */
export function Wardrobe({ onClose }: { onClose: () => void }) {
  const t = useT();
  const profile = useProfile();
  const [note, setNote] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('avatar');
  const [order, setOrder] = useState<Order>('precio');

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const worn = (c: Slot): Item => getItem(profile?.equipped[c] ?? DEFAULT_EQUIPPED[c]) ?? getItem(DEFAULT_EQUIPPED[c])!;
  const avatar = worn('avatar').emoji ?? '🧦';
  const frame = worn('frame').key;
  const mine = (c: Category) => itemsOf(c).filter((i) => (profile ? owns(profile, i) : i.price.type === 'free'));

  const sorted = (c: Category) => {
    const byName = (a: Item, b: Item) => t(a.name).localeCompare(t(b.name));
    const r = (i: Item) => RARITY_ORDER.indexOf(rarityOf(i));
    const cmp: Record<Order, (a: Item, b: Item) => number> = {
      precio: (a, b) => cost(a) - cost(b) || byName(a, b),
      rareza: (a, b) => r(b) - r(a) || cost(a) - cost(b) || byName(a, b),
      coleccion: (a, b) => SET_ORDER.indexOf(a.set) - SET_ORDER.indexOf(b.set) || cost(a) - cost(b),
      nombre: byName,
    };
    return [...mine(c)].sort(cmp[order]);
  };

  const put = (i: Item) => {
    equip(i);
    sfx.select();
  };

  const favs = favEmotes(profile);
  const emotes = myEmotes(profile);
  const toggle = (e: string) => {
    if (toggleFavEmote(e)) {
      sfx.select();
      setNote(null);
    } else {
      sfx.nope();
      setNote(t('Máximo {n} favoritas: quita una para elegir otra', { n: MAX_FAV_EMOTES }));
    }
  };

  const swatch = (c: Slot, i: Item) => {
    switch (c) {
      case 'avatar':
        return <Avatar emoji={i.emoji ?? '🧦'} size={54} />;
      case 'frame':
        return <Avatar emoji={avatar} frame={i.key} size={46} />;
      case 'back':
        return <CardBack back={i.key} style={{ ['--card-w' as string]: '40px' }} />;
      case 'peste':
        return <Sock kind={PESTE_ID} skin={i.key} size={46} />;
      case 'fondo':
        return <span className={`fondo-swatch mini fondo-${i.key}`} />;
      case 'efecto':
        return <FxBack back={worn('back').key} fx={i.key} width="40px" />;
      case 'titulo':
        return <span className={`title-chip ${i.key === 'ninguno' ? 'none' : ''}`}>{i.key === 'ninguno' ? '—' : t(i.name)}</span>;
    }
  };

  return (
    <div className="modal-backdrop wardrobe-backdrop" onClick={onClose}>
      <div className="modal panel wardrobe" role="dialog" aria-label={t('Armario')} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-x" onClick={onClose} aria-label={t('Cerrar')}>
          ✕
        </button>
        <h2 className="wardrobe-title"><Icon name="tryon" /> {t('Armario')}</h2>
        <p className="muted wardrobe-sub">{t('Cámbiate con lo que ya tienes. Se guarda al instante')}</p>

        <div className="stage wardrobe-stage">
          <div className="stage-me">
            <Avatar emoji={avatar} frame={frame} size={72} />
            <span className="stage-name">{profile?.name ?? '…'}</span>
            {titleText(worn('titulo').id) && <span className="pf-title">{t(titleText(worn('titulo').id)!)}</span>}
          </div>
          <div className="stage-cards">
            <FxBack back={worn('back').key} fx={worn('efecto').key} width="52px" />
            <CardFace kind={PESTE_ID} skin={worn('peste').key} style={{ ['--card-w' as string]: '52px' }} />
          </div>
        </div>

        <div className="closet-tabs" role="tablist" aria-label={t('Armario')}>
          {SLOTS.map(({ cat, label }) => (
            <button key={cat} type="button" role="tab" aria-selected={tab === cat} className={`chip ${tab === cat ? 'on' : ''}`} onClick={() => setTab(cat)}>
              {t(label)} <small>{mine(cat).length}</small>
            </button>
          ))}
          <button type="button" role="tab" aria-selected={tab === 'emotes'} className={`chip ${tab === 'emotes' ? 'on' : ''}`} onClick={() => setTab('emotes')}>
            {t('Reacciones')} <small>{emotes.length}</small>
          </button>
        </div>

        {tab !== 'emotes' &&
          (() => {
            const cat = tab;
            const label = SLOTS.find((x) => x.cat === cat)!.label;
            const on = worn(cat).id;
            return (
              <section className="look-row">
                <div className="row between closet-bar">
                  <div className="look-label">
                    {t(label)} <span className="muted">· {cat === 'titulo' ? (titleText(on) ? t(titleText(on)!) : t('Sin título')) : t(worn(cat).name)}</span>
                  </div>
                  <select value={order} onChange={(e) => setOrder(e.target.value as Order)} aria-label={t('Ordenar')}>
                    <option value="precio">{t('Por precio')}</option>
                    <option value="rareza">{t('Por rareza')}</option>
                    <option value="coleccion">{t('Por colección')}</option>
                    <option value="nombre">{t('Nombre (A-Z)')}</option>
                  </select>
                </div>
                <div className={`look-grid look-${cat}`} role="radiogroup" aria-label={t(label)}>
                  {sorted(cat).map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      role="radio"
                      aria-checked={on === i.id}
                      className={`look-tile r-${rarityOf(i)} ${on === i.id ? 'on' : ''}`}
                      title={`${t(i.name)} · ${t(RARITY_LABEL[rarityOf(i)])}`}
                      onClick={() => put(i)}
                    >
                      <span className="look-art">{swatch(cat, i)}</span>
                      {cat !== 'titulo' && <span className="look-name">{t(i.name)}</span>}
                      {on === i.id && <span className="look-on">{ico('✓')}</span>}
                    </button>
                  ))}
                </div>
                {/* lo que llevas puesto: si lo ganaste con un reto o al subir de nivel, cuál */}
                <ItemUnlock item={worn(cat)} profile={profile} />
              </section>
            );
          })()}

        {tab === 'emotes' && (
        <section className="look-row">
          <div className="look-label">
            <Icon name="star" /> {t('Reacciones favoritas')}{' '}
            <span className="muted">
              {favs.length}/{MAX_FAV_EMOTES}
            </span>
          </div>
          <p className="muted wardrobe-sub">{t('Salen primero cuando reaccionas en la sala y en la partida')}</p>
          <div className="fav-emotes" role="group" aria-label={t('Reacciones favoritas')}>
            {emotes.map((e) => {
              const n = favs.indexOf(e);
              return (
                <button key={e} type="button" className={n >= 0 ? 'on' : ''} aria-pressed={n >= 0} aria-label={t('Reacción {e}', { e })} onClick={() => toggle(e)}>
                  <Emote e={e} size={28} />
                  {n >= 0 && <span className="fav-n">{n + 1}</span>}
                </button>
              );
            })}
          </div>
          {note && <p className="hint alert wardrobe-note">{note}</p>}
        </section>
        )}

        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            {t('Listo')}
          </button>
        </div>
      </div>
    </div>
  );
}
