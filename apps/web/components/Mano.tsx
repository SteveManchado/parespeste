'use client';

import { useMemo, useState } from 'react';
import { LAYOUTS, PESTE_ID, type ClientMsg, type PublicPlayer, type PublicView } from '@pp/engine';
import { CardField } from './CardField';
import { CardFace, Avatar } from './bits';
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
 * Tu campo tal como lo ve quien te roba: arrastra y gira tus calcetines, cámbiales la forma, barájalos
 * (cambian los calcetines, no los lugares) y ofrece uno para despistar. «Mostrar» los voltea solo
 * para ti y «Ordenadas» los enseña en fila, sin moverlos del campo.
 *
 * - `stage`: la ventana obligatoria cuando te van a robar (con «¡Listo!» y el tiempo) y mientras
 *   eligen, hasta que te roban.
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
  const [sorted, setSorted] = useState(false);
  const [offerMode, setOfferMode] = useState(false);
  const hand = view.hand;
  const n = hand.length;
  const synced = n === me.count;
  const spots = useMemo(() => spotsFor(me.layout, n, me.layoutSeed, me.free), [me.layout, n, me.layoutSeed, me.free]);
  const skin = equippedKey(profile, 'peste');
  const back = me.cosmetics.back;
  const arranging = mode === 'stage' && waitLeft > 0;

  // al mover o girar uno se pasa a forma libre con todos donde estaban (la forma de antes es el punto de partida)
  const change = (i: number, s: Spot) => {
    const pos: Record<string, ReturnType<typeof toFree>> = {};
    hand.forEach((c, j) => (pos[c.id] = toFree(j === i ? s : spots[j])));
    send({ t: 'arrange', pos });
    if (me.layout !== 'libre') send({ t: 'layout', layout: 'libre' });
  };

  const tap = (i: number) => {
    if (!offerMode) return;
    sfx.select();
    buzz(8);
    setOfferMode(false);
    send({ t: 'offer', index: i, card: hand[i]?.id ?? null });
  };

  const order = useMemo(() => {
    // ordenadas: las parejas juntas y La Peste al final
    return [...hand].sort((a, b) => (a.kind === PESTE_ID ? 1 : 0) - (b.kind === PESTE_ID ? 1 : 0) || a.kind.localeCompare(b.kind));
  }, [hand]);

  const title =
    mode === 'modal'
      ? t('Así te ven los demás')
      : arranging
        ? t('Acomoda tus calcetines para {name}', { name: robber?.name ?? '' })
        : view.aim === null
          ? t('{name} va a robarte un calcetín', { name: robber?.name ?? '' })
          : t('{name} está eligiendo uno', { name: robber?.name ?? '' });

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
        {arranging && (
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
        {sorted && !hideFaces ? (
          <div className="mano-sorted" aria-label={t('Tus calcetines ordenados')}>
            {order.map((c) => (
              <CardFace key={c.id} kind={c.kind} skin={c.skin ?? skin} lock />
            ))}
          </div>
        ) : (
          <CardField
            count={n}
            spots={spots}
            back={back}
            fx={me.cosmetics.efecto}
            faces={faces && synced ? hand : null}
            skin={skin}
            aim={mode === 'stage' ? view.aim : null}
            offer={me.offer}
            aimLabel={t('👀 {name} apunta aquí', { name: robber?.name ?? '' })}
            offerLabel={t('🎣 Ofrecido')}
            onChange={synced ? change : undefined}
            onTap={tap}
          />
        )}
      </div>

      <div className="mano-tools" role="toolbar" aria-label={t('Tu mano')}>
        <button type="button" className={`tool ${faces ? 'on' : ''}`} aria-pressed={faces} disabled={hideFaces} onClick={() => setFaces(!faces)} title={t('Voltear tus calcetines (solo para ti)')}>
          <Icon name={faces ? 'spectate' : 'hide'} />
          <span className="tool-lbl">{t('Mostrar')}</span>
        </button>
        <button type="button" className={`tool ${sorted ? 'on' : ''}`} aria-pressed={sorted} onClick={() => setSorted(!sorted)} title={t('Ver tus calcetines en fila, con las parejas juntas')}>
          <Icon name="lay-fila" />
          <span className="tool-lbl">{t('Ordenadas')}</span>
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
          disabled={n === 0 || sorted}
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
        {LAYOUTS.filter((l) => l !== 'libre').map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={me.layout === l}
            className={me.layout === l ? 'on' : ''}
            disabled={sorted}
            title={l === 'desorden' ? t('Tócalo otra vez para revolver') : t(LAYOUT_INFO[l].label)}
            onClick={() => {
              setSettings({ layout: l });
              sfx.select();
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
              {ico(t('✓ ¡Listo!'))}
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
