'use client';

import { useMemo, useState } from 'react';
import { LAYOUTS, type ClientMsg, type PublicPlayer, type PublicView } from '@pp/engine';
import { CardField } from './CardField';
import { Avatar } from './bits';
import { LAYOUT_INFO } from './BacksLayout';
import { Icon, ico } from '@/lib/icons';
import { spotsFor, toFree, type Spot } from '@/lib/field';
import { useT } from '@/lib/i18n';
import { equippedKey, useProfile } from '@/lib/profile';
import { setSettings, useSettings } from '@/lib/settings';
import { buzz, sfx } from '@/lib/sound';

type Send = (msg: ClientMsg) => void;

/**
 * LA MANO («Cómo me ven»)
 * Tu campo tal como lo ve quien te roba. En una forma (fila, abanico…) arrastrar un calcetín lo cambia
 * de lugar dentro de la forma; en «Libre» se arrastra y se gira a gusto, pero sin apilarlos (cada uno
 * tiene que verse). También se barajan (cambian los calcetines, no los lugares) y se ofrece uno para
 * despistar. «Mostrar» los voltea solo para ti.
 *
 * - `stage`: la ventana obligatoria cuando te van a robar (con el tiempo): tus calcetines no salen a
 *   la mesa hasta que pulsas «Poner en la mesa» (o se acaba el tiempo).
 * - `modal`: la misma Mano abierta a mano, para dejarla lista desde antes.
 */
export function Mano({
  view,
  me,
  send,
  mode,
  robber,
  waitLeft = 0,
  hideFaces = false,
  onClose,
}: {
  view: PublicView;
  me: PublicPlayer;
  send: Send;
  mode: 'stage' | 'modal';
  robber?: PublicPlayer | null;
  /** Segundos que quedan para ordenar (0 = ya puede robar). */
  waitLeft?: number;
  /** Transmitiendo: tus calcetines nunca se voltean en esta pestaña. */
  hideFaces?: boolean;
  onClose?: () => void;
}) {
  const t = useT();
  const profile = useProfile();
  const settings = useSettings();
  const [showFaces, setFaces] = useState(true);
  const faces = showFaces && !hideFaces;
  const [offerMode, setOfferMode] = useState(false);
  const hand = view.hand;
  const n = hand.length;
  const synced = n === me.count;
  const spots = useMemo(() => spotsFor(me.layout, n, me.layoutSeed, me.free), [me.layout, n, me.layoutSeed, me.free]);
  const skin = equippedKey(profile, 'peste');
  const back = me.cosmetics.back;
  const arranging = mode === 'stage';

  const free = me.layout === 'libre';
  // forma libre: se guarda dónde quedó cada uno
  const change = (i: number, s: Spot) => {
    const pos: Record<string, ReturnType<typeof toFree>> = {};
    hand.forEach((c, j) => (pos[c.id] = toFree(j === i ? s : spots[j])));
    send({ t: 'arrange', pos });
  };
  // en una forma: el calcetín pasa a otro lugar de la forma (en «Desorden» se intercambia con el de ahí)
  const swap = me.layout === 'desorden';
  const reorder = (from: number, to: number) => {
    const order = hand.map((c) => c.id);
    if (swap) [order[from], order[to]] = [order[to], order[from]];
    else {
      const [moved] = order.splice(from, 1);
      order.splice(to, 0, moved);
    }
    sfx.select();
    send({ t: 'reorder', order });
  };
  // pasar a «Libre»: cada uno se queda donde estaba en la forma de antes (y de ahí se mueve a gusto)
  const goFree = () => {
    const pos: Record<string, ReturnType<typeof toFree>> = {};
    hand.forEach((c, j) => (pos[c.id] = toFree(spots[j])));
    send({ t: 'arrange', pos });
    send({ t: 'layout', layout: 'libre' });
  };

  const tap = (i: number) => {
    if (!offerMode) return;
    sfx.select();
    buzz(8);
    setOfferMode(false);
    send({ t: 'offer', index: i, card: hand[i]?.id ?? null });
  };

  const title = mode === 'modal' ? t('Así te ven los demás') : t('Acomoda tus calcetines para {name}', { name: robber?.name ?? '' });

  return (
    <section className={`mano mano-${mode} ${arranging ? 'arranging' : ''}`} aria-label={title}>
      <header className="mano-head">
        {robber && mode === 'stage' && <Avatar emoji={robber.avatar} frame={robber.cosmetics.frame} size={36} />}
        <div className="mano-title">
          <h2>{title}</h2>
          <p className="muted">
            {offerMode
              ? ico(t('🎣 Toca el calcetín que quieres ofrecer'))
              : faces
                ? t('Solo tú ves sus caras: los demás ven los dorsos')
                : t('Así los ven los demás')}
          </p>
        </div>
        {arranging && waitLeft > 0 && (
          <span className="mano-time" aria-live="polite">
            <Icon name="timer" /> {waitLeft}s
          </span>
        )}
        {mode === 'modal' && onClose && (
          <button type="button" className="modal-x" onClick={onClose} aria-label={t('Cerrar')}>
            <Icon name="close" />
          </button>
        )}
      </header>

      <div className="mano-board">
        <CardField
          count={n}
          spots={spots}
          back={back}
          fx={me.cosmetics.efecto}
          faces={faces && synced ? hand : null}
          ids={synced ? hand.map((c) => c.id) : undefined}
          skin={skin}
          aim={mode === 'stage' ? view.aim : null}
          offer={me.offer}
          aimLabel={t('👀 {name} apunta aquí', { name: robber?.name ?? '' })}
          onChange={synced && free && !offerMode ? change : undefined}
          onReorder={synced && !free && !offerMode ? reorder : undefined}
          swap={swap}
          onTap={tap}
        />
      </div>

      <div className="mano-tools" role="toolbar" aria-label={t('Tu mano')}>
        <button type="button" className={`tool ${faces ? 'on' : ''}`} aria-pressed={faces} disabled={hideFaces} onClick={() => setFaces(!faces)} title={t('Voltear tus calcetines (solo para ti)')}>
          <Icon name={faces ? 'spectate' : 'hide'} />
          <span className="tool-lbl">{t('Mostrar')}</span>
        </button>
        <button
          type="button"
          className="tool"
          disabled={n < 2}
          title={t('Cambia qué calcetín está en cada lugar')}
          onClick={() => {
            sfx.select();
            send({ t: 'shuffle' });
          }}
        >
          <Icon name="shuffle" />
          <span className="tool-lbl">{t('Barajar')}</span>
        </button>
        <button
          type="button"
          className={`tool ${offerMode || me.offer !== null ? 'on' : ''}`}
          aria-pressed={offerMode || me.offer !== null}
          disabled={n === 0}
          title={me.offer !== null ? t('Quitar el calcetín que ofreces') : t('Marca un calcetín para tentar a quien te robe')}
          onClick={() => {
            sfx.select();
            if (me.offer !== null) {
              setOfferMode(false);
              send({ t: 'offer', index: null });
            } else setOfferMode(!offerMode);
          }}
        >
          <Icon name="steal" />
          <span className="tool-lbl">{t('Ofrecer')}</span>
        </button>
        <button
          type="button"
          className={`tool ${settings.autoPairs ? 'on' : ''}`}
          aria-pressed={settings.autoPairs}
          title={t('Guarda tus pares solo cuando puedes juntar')}
          onClick={() => setSettings({ autoPairs: !settings.autoPairs })}
        >
          <Icon name="basket" />
          <span className="tool-lbl">{t('Auto')}</span>
        </button>
      </div>

      {/* las formas: acomodos rápidos dentro del campo */}
      <div className="mano-shapes" role="radiogroup" aria-label={t('Formas')}>
        {(['libre', ...LAYOUTS.filter((l) => l !== 'libre')] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={me.layout === l}
            className={me.layout === l ? 'on' : ''}
            title={l === 'desorden' ? t('Tócalo otra vez para revolver') : l === 'libre' ? t('Muévelos y gíralos a gusto') : t(LAYOUT_INFO[l].label)}
            onClick={() => {
              sfx.select();
              if (l === 'libre') {
                if (!free) goFree();
                return;
              }
              setSettings({ layout: l });
              send({ t: 'layout', layout: l });
            }}
          >
            <Icon name={`lay-${l}`} />
            <span>{t(LAYOUT_INFO[l].label)}</span>
          </button>
        ))}
      </div>

      {(arranging || mode === 'modal') && (
        <div className="mano-act">
          {arranging ? (
            <button
              type="button"
              className="btn pulse"
              onClick={() => {
                sfx.select();
                send({ t: 'arrangeReady' });
              }}
            >
              {ico(t('✓ Poner en la mesa'))}
            </button>
          ) : (
            <button type="button" className="btn" onClick={onClose}>
              {t('Listo')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
