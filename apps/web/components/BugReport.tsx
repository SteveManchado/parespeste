'use client';

import { useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { sendBugReport, trace } from '@/lib/bugReport';
import { useT } from '@/lib/i18n';

import { Icon, ico } from '@/lib/icons';
// una sola ventana a la vez, se abre desde cualquier sitio
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export function openBugReport() {
  trace('ui', 'abre reportar fallo');
  open = true;
  emit();
}
function closeBugReport() {
  open = false;
  emit();
}

/** Enlace o botón «Reportar un fallo». */
export function BugReportButton({ className = 'linkish' }: { className?: string }) {
  const t = useT();
  return (
    <button type="button" className={className} onClick={openBugReport}>
      {ico(t('🐞 Reportar un fallo'))}
    </button>
  );
}

export function BugReportHost() {
  const isOpen = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => open,
    () => false,
  );
  if (!isOpen) return null;
  return createPortal(<BugReportModal onClose={closeBugReport} />, document.body);
}

function BugReportModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  const submit = async () => {
    if (state === 'sending') return;
    setState('sending');
    const id = await sendBugReport(text.trim());
    setState(id ? 'sent' : 'failed');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="panel modal bug-modal" role="dialog" aria-modal="true" aria-label={t('Reportar un fallo')} onClick={(e) => e.stopPropagation()}>
        {state === 'sent' ? (
          <>
            <div className="bug-em"><Icon name="basket" /></div>
            <h2>{t('¡Gracias! Lo revisaremos')}</h2>
            <p className="muted">{t('Tu reporte llegó. Con él podemos ver qué pasó y arreglarlo')}</p>
            <div className="actions">
              <button className="btn" onClick={onClose}>
                {t('Cerrar')}
              </button>
            </div>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <h2 style={{ marginTop: 0 }}>{ico(t('🐞 Reportar un fallo'))}</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              {t('Cuéntanos qué pasó. Junto a tu mensaje enviamos datos técnicos de la partida y de tu dispositivo para encontrar el fallo')}
            </p>
            <textarea
              value={text}
              maxLength={2000}
              rows={4}
              autoFocus
              placeholder={t('Ej.: toqué un calcetín y se quedó marcado…')}
              onChange={(e) => setText(e.target.value)}
            />
            {state === 'failed' && (
              <div className="hint alert">
                <span className="em"><Icon name="warning" /></span>
                {t('No se pudo enviar. Revisa tu conexión e inténtalo otra vez')}
              </div>
            )}
            <div className="actions">
              <button type="button" className="btn ghost" onClick={onClose}>
                {t('Cancelar')}
              </button>
              <button className="btn" disabled={state === 'sending'}>
                {state === 'sending' ? t('Enviando…') : t('Enviar reporte')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
