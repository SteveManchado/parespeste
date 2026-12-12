'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { itemsOf } from '@/lib/cosmetics';
import { avatarEmoji, equip, owns, updateProfile, useProfile } from '@/lib/profile';
import { sfx } from '@/lib/sound';
import { Avatar } from './bits';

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
export function JoinModal({ code, taken, info, error, busy, mine, onJoin, onCancel, cancelLabel = 'Volver' }: Props) {
  const profile = useProfile();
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
            <h2 style={{ margin: 0 }}>{mine ? 'Cambia tu nombre o ícono' : `Entrar a la sala #${code}`}</h2>
            {info && <span className="muted" style={{ fontSize: '0.9rem' }}>{info}</span>}
          </div>
        </div>

        <label style={{ display: 'block', fontWeight: 800, marginTop: 14 }}>
          Tu nombre
          <input
            value={name}
            maxLength={16}
            autoFocus
            placeholder="¿Cómo te llamas?"
            onChange={(e) => updateProfile((p) => ({ ...p, name: e.target.value }))}
            style={{ width: '100%', marginTop: 6 }}
          />
        </label>

        <div style={{ fontWeight: 800, marginTop: 14 }}>
          Tu ícono <span className="muted" style={{ fontWeight: 600, fontSize: '0.85rem' }}>(no se puede repetir en la sala)</span>
        </div>
        <div className="avatar-pick" role="radiogroup" aria-label="Ícono">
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
                title={by ? `Lo tiene ${by}` : i.name}
                onClick={() => {
                  setPick(e);
                  sfx.select();
                }}
              >
                {e}
                {by && <small>{by}</small>}
              </button>
            );
          })}
        </div>
        <p className="muted" style={{ fontSize: '0.85rem', marginTop: 0 }}>
          ¿Quieres más íconos? Desbloquéalos en la <Link href="/tienda">tienda</Link>.
        </p>

        {error && (
          <div className="hint alert">
            <span className="em">⚠️</span>
            {error}
          </div>
        )}

        <div className="actions">
          {onCancel && (
            <button type="button" className="btn ghost" onClick={onCancel}>
              {cancelLabel}
            </button>
          )}
          <button className="btn big" disabled={!canJoin}>
            {busy ? 'Entrando…' : mine ? '✓ Guardar' : '🧺 Entrar'}
          </button>
        </div>
      </form>
    </div>
  );
}
