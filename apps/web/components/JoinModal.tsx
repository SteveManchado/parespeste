'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { itemsOf } from '@/lib/cosmetics';
import { avatarEmoji, equip, owns, updateProfile, useProfile } from '@/lib/profile';
import { sfx } from '@/lib/sound';
import { Avatar, AvatarInline } from './bits';
import { trServer, useT } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

interface Props {
  code: string;
  taken: { avatar: string; name: string }[];
  info?: string;
  error?: string | null;
  busy?: boolean;
  mine?: string; // tu ícono actual (al cambiarlo dentro de la sala)
  onJoin: () => void;
  onCancel?: () => void;
  cancelLabel?: string;
}

/** Elegir nombre e ícono (único en la sala) antes de entrar. */
export function JoinModal({ code, taken, info, error, busy, mine, onJoin, onCancel, cancelLabel }: Props) {
  const profile = useProfile();
  const t = useT();
  const auth = useAuth();
  const owned = useMemo(() => (profile ? itemsOf('avatar').filter((i) => owns(profile, i)) : []), [profile]);
  const takenBy = new Map(taken.filter((t) => t.avatar !== mine).map((t) => [t.avatar, t.name]));
  const current = avatarEmoji(profile);
  const [pick, setPick] = useState<string>(() => {
    if (!takenBy.has(current)) return current;
    return owned.find((i) => i.emoji && !takenBy.has(i.emoji))?.emoji ?? current;
  });
  const name = profile?.name ?? '';
  const pickTaken = takenBy.has(pick);
  const canJoin = name.trim().length > 0 && !pickTaken && !busy;

  const submit = () => {
    if (!canJoin) return;
    const item = owned.find((i) => i.emoji === pick);
    if (item) equip(item);
    sfx.pair();
    onJoin();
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
          <Avatar emoji={pick} frame={profile?.equipped.frame.split(':')[1]} size={64} />
          <div>
            <h2 style={{ margin: 0 }}>{mine ? t('Cambia tu nombre o ícono') : t('Entrar a la sala #{code}', { code })}</h2>
            {info && <span className="muted" style={{ fontSize: '0.9rem' }}>{info}</span>}
          </div>
        </div>

        {auth.user ? (
          <p style={{ fontWeight: 800, marginTop: 14 }}>
            {t('Juegas como')} <span className="tag mint">☁️ {name}</span>{' '}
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
          {t('Tu ícono')} <span className="muted" style={{ fontWeight: 600, fontSize: '0.85rem' }}>{t('(no se puede repetir en la sala)')}</span>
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
        <p className="muted" style={{ fontSize: '0.85rem', marginTop: 0 }}>
          {t('¿Quieres más íconos? Desbloquéalos en la')} <Link href="/tienda">{t('tienda')}</Link>
        </p>

        {error && (
          <div className="hint alert">
            <span className="em">⚠️</span>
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
            {busy ? t('Entrando…') : mine ? t('✓ Guardar') : t('🧺 Entrar')}
          </button>
        </div>
      </form>
    </div>
  );
}
