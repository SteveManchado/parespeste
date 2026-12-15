'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useT } from '@/lib/i18n';
import { ico } from '@/lib/icons';

/**
 * Confirmaciones con la ventana del juego, no la del navegador (window.confirm).
 * Uso: `if (await askConfirm(t('¿Seguro?'), { yes: t('Salir'), danger: true })) …`
 */
type Ask = { text: string; yes?: string; no?: string; danger?: boolean; icon?: string; resolve: (ok: boolean) => void };

let current: Ask | null = null;
const subs = new Set<() => void>();
const set = (a: Ask | null) => {
  current = a;
  subs.forEach((f) => f());
};

export function askConfirm(text: string, opts: Omit<Ask, 'text' | 'resolve'> = {}): Promise<boolean> {
  return new Promise((resolve) => {
    current?.resolve(false); // si ya había una abierta, cuenta como "no"
    set({ text, ...opts, resolve });
  });
}

/** ¿Hay una confirmación abierta ahora? (para no abrir otra encima) */
export const confirmOpen = () => current !== null;

export function ConfirmHost() {
  const t = useT();
  const ask = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => current,
    () => null,
  );
  const yesRef = useRef<HTMLButtonElement>(null);

  const answer = (ok: boolean) => {
    if (!ask) return;
    set(null);
    ask.resolve(ok);
  };

  useEffect(() => {
    if (!ask) return;
    yesRef.current?.focus();
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        answer(false);
      }
    };
    window.addEventListener('keydown', esc, true);
    return () => window.removeEventListener('keydown', esc, true);
  }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ask) return null;
  return (
    <div className="modal-backdrop confirm-backdrop" onClick={() => answer(false)}>
      <div className="modal panel confirm-modal center" role="alertdialog" aria-modal="true" aria-label={ask.text} onClick={(e) => e.stopPropagation()}>
        {ask.icon && <div className="confirm-icon">{ico(ask.icon)}</div>}
        <p className="confirm-text">{ask.text}</p>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={() => answer(false)}>
            {ask.no ?? t('Cancelar')}
          </button>
          <button type="button" ref={yesRef} className={`btn ${ask.danger ? 'coral' : ''}`} onClick={() => answer(true)}>
            {ask.yes ?? t('Aceptar')}
          </button>
        </div>
      </div>
    </div>
  );
}
