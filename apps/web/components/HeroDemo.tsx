'use client';

// Portada: una jugada de ejemplo que se repite sola, para entender el juego de un vistazo.
// Robas un calcetín a tu vecino → hace par con uno tuyo → el par cuelga del tendedero → que no te
// quede La Peste. Solo es un dibujo: no se puede tocar.

import { useEffect, useState } from 'react';
import { PESTE_ID } from '@pp/engine';
import { CardBack } from './bits';
import { Art, Sock } from './Sock';
import { useT } from '@/lib/i18n';
import { Icon, ico } from '@/lib/icons';

const STEPS = [
  '👉 Te toca: róbale un calcetín a tu vecino',
  '👀 ¡Es igual a uno tuyo!',
  '✨ Par colgado en el tendedero',
  '🪰 Que al final no te quede La Peste',
] as const;
const STEP_MS = 2400;

type Pos = { x: number; y: number; s?: number };

/** Dónde está cada carta en cada paso (en % del dibujo). */
function where(id: string, step: number): Pos {
  const top = 10;
  const low = 58;
  switch (id) {
    case 'r1':
      return { x: 14, y: top };
    case 'r2':
      return { x: 31, y: top };
    case 'r3':
      return { x: 48, y: top };
    case 'stolen':
      if (step === 0) return { x: 65, y: top };
      if (step === 1) return { x: 65, y: low };
      return { x: 88, y: 39, s: 0.5 };
    case 'mine':
      // el par guardado cuelga de dos pinzas del tendedero
      return step >= 2 ? { x: 77, y: 39, s: 0.5 } : { x: 14, y: low };
    case 'other':
      return { x: 31, y: low };
    case 'peste':
      return step === 3 ? { x: 48, y: low - 6 } : { x: 48, y: low };
    default:
      return { x: 0, y: 0 };
  }
}

export function HeroDemo({ socks }: { socks: { socks: string[]; peste: string } }) {
  const t = useT();
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearInterval(id);
  }, []);
  const pair = socks.socks[0];
  const other = socks.socks[1];

  const pos = (id: string) => {
    const p = where(id, step);
    return { ['--x' as string]: `${p.x}%`, ['--y' as string]: `${p.y}%`, ['--s' as string]: p.s ?? 1 } as React.CSSProperties;
  };

  return (
    <div className={`hero-demo step-${step}`} aria-hidden>
      <div className="hd-table">
        <span className="hd-label top">{t('Tu vecino')}</span>
        <span className="hd-label low">{t('Tú')}</span>
        <div className="hd-line">
          <span>{t('Tendedero de pares')}</span>
        </div>

        {(['r1', 'r2', 'r3'] as const).map((id) => (
          <div key={id} className="hd-slot" style={pos(id)}>
            <CardBack />
          </div>
        ))}
        {/* la robada: el mismo elemento todo el tiempo, para que se vea viajar y darse vuelta */}
        <div className={`hd-slot ${step === 0 ? 'hd-target' : ''} ${step === 1 ? 'hd-match' : ''}`} style={pos('stolen')}>
          {step === 0 ? (
            <CardBack />
          ) : (
            <div className="card hd-flip">
              <Sock kind={pair} />
            </div>
          )}
        </div>
        <div className={`hd-slot ${step === 1 ? 'hd-match' : ''}`} style={pos('mine')}>
          <div className="card">
            <Sock kind={pair} />
          </div>
        </div>
        <div className="hd-slot" style={pos('other')}>
          <div className="card">
            <Sock kind={other} />
          </div>
        </div>
        <div className={`hd-slot ${step === 3 ? 'hd-peste' : ''}`} style={pos('peste')}>
          <div className="card">
            <Sock kind={PESTE_ID} skin={socks.peste} />
          </div>
        </div>
        {step === 2 && <span className="hd-sparkle"><Icon name="sparkles" /></span>}
        {step === 3 && (
          <div className="hd-fly">
            <Art name="fly-happy" />
          </div>
        )}
      </div>
      <p className="hd-caption">
        <span key={step}>{ico(t(STEPS[step]))}</span>
      </p>
      <div className="hd-dots">
        {STEPS.map((_, i) => (
          <i key={i} className={i === step ? 'on' : ''} />
        ))}
      </div>
    </div>
  );
}
