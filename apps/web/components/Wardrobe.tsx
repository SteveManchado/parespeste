'use client';

import { useEffect, useState } from 'react';
import { PESTE_ID } from '@pp/engine';
import { Avatar, CardBack, CardFace, Emote } from '@/components/bits';
import { Sock } from '@/components/Sock';
import { DEFAULT_EQUIPPED, getItem, itemsOf, type Category, type Item } from '@/lib/cosmetics';
import { MESAS } from '@/lib/artManifest';
import { MAX_FAV_EMOTES, equip, favEmotes, myEmotes, owns, toggleFavEmote, useProfile } from '@/lib/profile';
import { sfx } from '@/lib/sound';
import { useT } from '@/lib/i18n';
import { Icon } from '@/lib/icons';

type Slot = keyof typeof DEFAULT_EQUIPPED;

const SLOTS: { cat: Slot; label: string }[] = [
  { cat: 'avatar', label: 'Ícono' },
  { cat: 'frame', label: 'Marco' },
  { cat: 'back', label: 'Dorso' },
  { cat: 'peste', label: 'La Peste' },
  { cat: 'table', label: 'Mesa' },
  { cat: 'fondo', label: 'Fondo de perfil' },
];

/**
 * Armario: te cambias con lo que ya tienes (sin buscarlo en la tienda) y eliges tus reacciones
 * favoritas, que salen primero en el panel de reacciones de la sala.
 */
export function Wardrobe({ onClose }: { onClose: () => void }) {
  const t = useT();
  const profile = useProfile();
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const worn = (c: Slot): Item => getItem(profile?.equipped[c] ?? DEFAULT_EQUIPPED[c]) ?? getItem(DEFAULT_EQUIPPED[c])!;
  const avatar = worn('avatar').emoji ?? '🧦';
  const frame = worn('frame').key;
  const table = MESAS.has(worn('table').key) ? worn('table').key : 'lavanderia';
  const mine = (c: Category) => itemsOf(c).filter((i) => (profile ? owns(profile, i) : i.price.type === 'free'));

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
        return <Avatar emoji={i.emoji ?? '🧦'} size={38} />;
      case 'frame':
        return <Avatar emoji={avatar} frame={i.key} size={30} />;
      case 'back':
        return <CardBack back={i.key} style={{ ['--card-w' as string]: '28px' }} />;
      case 'peste':
        return <Sock kind={PESTE_ID} skin={i.key} size={32} />;
      case 'table':
        return <span className="look-table" style={{ backgroundImage: `url(/art/mesas/${i.key}-sm.webp)` }} />;
      case 'fondo':
        return <span className={`fondo-swatch mini fondo-${i.key}`} />;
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

        <div className="stage wardrobe-stage" style={{ backgroundImage: `url(/art/mesas/${table}-sm.webp)` }}>
          <div className="stage-me">
            <Avatar emoji={avatar} frame={frame} size={72} />
            <span className="stage-name">{profile?.name ?? '…'}</span>
          </div>
          <div className="stage-cards">
            <CardBack back={worn('back').key} style={{ ['--card-w' as string]: '52px' }} />
            <CardFace kind={PESTE_ID} skin={worn('peste').key} style={{ ['--card-w' as string]: '52px' }} />
          </div>
        </div>

        {SLOTS.map(({ cat, label }) => {
          const list = mine(cat);
          const on = worn(cat).id;
          return (
            <section key={cat} className="look-row">
              <div className="look-label">
                {t(label)} <span className="muted">· {t(worn(cat).name)}</span>
              </div>
              <div className="look-pick" role="radiogroup" aria-label={t(label)}>
                {list.map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    role="radio"
                    aria-checked={on === i.id}
                    className={on === i.id ? 'on' : ''}
                    title={t(i.name)}
                    aria-label={t(i.name)}
                    onClick={() => put(i)}
                  >
                    {swatch(cat, i)}
                  </button>
                ))}
              </div>
            </section>
          );
        })}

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

        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            {t('Listo')}
          </button>
        </div>
      </div>
    </div>
  );
}
