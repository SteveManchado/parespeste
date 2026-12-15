'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { PESTE_ID } from '@pp/engine';
import { getItem, itemsOf, type Category, type Item } from '@/lib/cosmetics';
import { avatarEmoji, equip, owns, updateProfile, useProfile } from '@/lib/profile';
import { sfx } from '@/lib/sound';
import { Avatar, AvatarInline, CardBack } from './bits';
import { Sock } from './Sock';
import { trServer, useT } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { Icon, ico } from '@/lib/icons';

interface Props {
  code: string;
  taken: { avatar: string; name: string }[];
  info?: string;
  error?: string | null;
  busy?: boolean;
  mine?: string; // tu ícono actual (al cambiarlo dentro de la sala)
  /** con `roomOnly`, recibe el ícono elegido para usarlo solo en esta sala */
  onJoin: (avatar?: string) => void;
  onCancel?: () => void;
  /** tu ícono lo tiene otra persona: eliges otro solo para esta sala, sin tocar tu perfil */
  roomOnly?: boolean;
  cancelLabel?: string;
  /** también deja cambiar marco, dorso, Peste y mesa (dentro de la sala) */
  withLook?: boolean;
}

type LookCat = Extract<Category, 'frame' | 'back' | 'peste' | 'table'>;
const LOOK_CATS: { cat: LookCat; label: string }[] = [
  { cat: 'frame', label: 'Marco' },
  { cat: 'back', label: 'Dorso' },
  { cat: 'peste', label: 'La Peste' },
  { cat: 'table', label: 'Mesa' },
];

/** Elegir nombre e ícono (único en la sala) antes de entrar. */
export function JoinModal({ code, taken, info, error, busy, mine, onJoin, onCancel, cancelLabel, withLook = false, roomOnly = false }: Props) {
  const profile = useProfile();
  const t = useT();
  const auth = useAuth();
  const owned = useMemo(() => (profile ? itemsOf('avatar').filter((i) => owns(profile, i)) : []), [profile]);
  const takenBy = new Map(taken.filter((t) => t.avatar !== mine).map((t) => [t.avatar, t.name]));
  const current = avatarEmoji(profile);
  const clashWith = roomOnly && !mine ? takenBy.get(current) : undefined;
  const [pick, setPick] = useState<string>(() => {
    const start = mine ?? current;
    if (!takenBy.has(start)) return start;
    return owned.find((i) => i.emoji && !takenBy.has(i.emoji))?.emoji ?? current;
  });
  const [look, setLook] = useState<Record<LookCat, string>>(() => ({
    frame: profile?.equipped.frame ?? 'frame:none',
    back: profile?.equipped.back ?? 'back:cesto',
    peste: profile?.equipped.peste ?? 'peste:clasica',
    table: profile?.equipped.table ?? 'table:lavanderia',
  }));
  const lookOwned = useMemo(
    () => Object.fromEntries(LOOK_CATS.map(({ cat }) => [cat, profile ? itemsOf(cat).filter((i) => owns(profile, i)) : []])) as Record<LookCat, Item[]>,
    [profile],
  );
  const frameKey = (withLook ? look.frame : profile?.equipped.frame)?.split(':')[1];
  const name = profile?.name ?? '';
  const pickTaken = takenBy.has(pick);
  const canJoin = name.trim().length > 0 && !pickTaken && !busy;

  const submit = () => {
    if (!canJoin) return;
    const item = owned.find((i) => i.emoji === pick);
    if (item && !roomOnly) equip(item);
    if (withLook)
      for (const { cat } of LOOK_CATS) {
        const it = getItem(look[cat]);
        if (it) equip(it);
      }
    sfx.pair();
    onJoin(roomOnly ? pick : undefined);
  };

  return (
    <div className="modal-backdrop">
      <form
        className="panel modal"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="row" style={{ gap: 12 }}>
          <Avatar emoji={pick} frame={frameKey} size={64} />
          <div>
            <h2 style={{ margin: 0 }}>{mine ? (withLook ? t('Tu aspecto en la sala') : t('Cambia tu nombre o ícono')) : t('Entrar a la sala #{code}', { code })}</h2>
            {info && <span className="muted" style={{ fontSize: '0.9rem' }}>{info}</span>}
          </div>
        </div>

        {clashWith && (
          <div className="hint alert" style={{ marginTop: 14 }}>
            <span className="em"><Icon name="mirror" /></span>
            <span>
              {t('{name} ya usa tu ícono en esta sala. Elige otro solo para esta sala: tu perfil no cambia', { name: clashWith })}
            </span>
          </div>
        )}

        {auth.user ? (
          <p style={{ fontWeight: 800, marginTop: 14 }}>
            {t('Juegas como')} <span className="tag mint"><Icon name="pelusa" /> {name}</span>{' '}
            <Link href="/cuenta" className="muted" style={{ fontSize: '0.85rem' }}>
              {t('cambiar en tu perfil')}
            </Link>
          </p>
        ) : (
          <label style={{ display: 'block', fontWeight: 800, marginTop: 14 }}>
            {t('Tu nombre')}
            <input
              value={name}
              maxLength={16}
              autoFocus
              placeholder={t('¿Cómo te llamas?')}
              onChange={(e) => updateProfile((p) => ({ ...p, name: e.target.value }))}
              style={{ width: '100%', marginTop: 6 }}
            />
          </label>
        )}

        <div style={{ fontWeight: 800, marginTop: 14 }}>
          {t('Tu ícono')}{' '}
          <span className="muted" style={{ fontWeight: 600, fontSize: '0.85rem' }}>
            {roomOnly ? t('(solo en esta sala)') : t('(no se puede repetir en la sala)')}
          </span>
        </div>
        <div className="avatar-pick" role="radiogroup" aria-label={t('Tu ícono')}>
          {owned.map((i) => {
            const e = i.emoji!;
            const by = takenBy.get(e);
            return (
              <button
                key={i.id}
                type="button"
                role="radio"
                aria-checked={pick === e}
                className={pick === e ? 'on' : ''}
                disabled={!!by}
                title={by ? t('Lo tiene {name}', { name: by }) : t(i.name)}
                onClick={() => {
                  setPick(e);
                  sfx.select();
                }}
              >
                <AvatarInline emoji={e} />
                {by && <small>{by}</small>}
              </button>
            );
          })}
        </div>
        {withLook &&
          LOOK_CATS.map(({ cat, label }) => (
            <div key={cat} className="look-row">
              <div className="look-label">{t(label)}</div>
              <div className="look-pick" role="radiogroup" aria-label={t(label)}>
                {lookOwned[cat].map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    role="radio"
                    aria-checked={look[cat] === i.id}
                    className={look[cat] === i.id ? 'on' : ''}
                    title={t(i.name)}
                    onClick={() => {
                      setLook((l) => ({ ...l, [cat]: i.id }));
                      sfx.select();
                    }}
                  >
                    {cat === 'frame' ? (
                      <Avatar emoji={pick} frame={i.key} size={28} />
                    ) : cat === 'back' ? (
                      <CardBack back={i.key} style={{ ['--card-w' as string]: '26px' }} />
                    ) : cat === 'peste' ? (
                      <Sock kind={PESTE_ID} skin={i.key} size={30} />
                    ) : (
                      <span className="look-table" style={{ backgroundImage: `url(/art/mesas/${i.key}-sm.webp)` }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        <p className="muted" style={{ fontSize: '0.85rem', marginTop: 0 }}>
          {withLook ? t('¿Quieres más cosméticos? Desbloquéalos en la') : t('¿Quieres más íconos? Desbloquéalos en la')} <Link href="/tienda">{t('tienda')}</Link>
        </p>

        {error && (
          <div className="hint alert">
            <span className="em"><Icon name="warning" /></span>
            {trServer(t, error)}
          </div>
        )}

        <div className="actions">
          {onCancel && (
            <button type="button" className="btn ghost" onClick={onCancel}>
              {cancelLabel ?? t('Volver')}
            </button>
          )}
          <button className="btn big" disabled={!canJoin}>
            {ico(busy ? t('Entrando…') : mine ? t('✓ Guardar') : t('🧺 Entrar'))}
          </button>
        </div>
      </form>
    </div>
  );
}
