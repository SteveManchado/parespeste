'use client';

import { Footer, Seg, Switch, TopNav } from '@/components/bits';
import { setSettings, useSettings } from '@/lib/settings';
import { sfx } from '@/lib/sound';

export default function Ajustes() {
  const s = useSettings();
  const rows: { label: string; help: string; on: boolean; key: keyof typeof s }[] = [
    { label: 'Sonidos', help: 'Efectos al robar, guardar pares y en tu turno.', on: s.sound, key: 'sound' },
    { label: 'Vibración', help: 'En el celular, vibra cuando te toca o te roban.', on: s.vibration, key: 'vibration' },
    { label: 'Nombres en los calcetines', help: 'Muestra el nombre debajo de cada calcetín.', on: s.showNames, key: 'showNames' },
    { label: 'Cartas grandes', help: 'Calcetines más grandes, ideal para pantallas pequeñas o mejor lectura.', on: s.bigCards, key: 'bigCards' },
    { label: 'Menos animaciones', help: 'Reduce movimientos y efectos.', on: s.reducedMotion, key: 'reducedMotion' },
    { label: 'Botón de chat en partida', help: 'En el celular, muestra el botón flotante del chat.', on: s.chatOn, key: 'chatOn' },
  ];
  return (
    <>
      <TopNav />
      <main className="shell" style={{ maxWidth: 720 }}>
        <h1 style={{ fontSize: '2.2rem' }}>⚙️ Ajustes</h1>
        <div className="panel">
          {rows.map((r) => (
            <div className="setting-row" key={r.key}>
              <label>
                {r.label}
                <small>{r.help}</small>
              </label>
              <Switch
                label={r.label}
                on={r.on}
                onChange={(v) => {
                  setSettings({ [r.key]: v });
                  if (r.key === 'sound' && v) sfx.pair();
                }}
              />
            </div>
          ))}
          <div className="setting-row">
            <label>
              Volumen<small>Para los efectos de sonido.</small>
            </label>
            <Seg
              options={[0.2, 0.4, 0.6, 0.8, 1]}
              value={s.volume}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => {
                setSettings({ volume: v });
                sfx.pair();
              }}
            />
          </div>
        </div>
        <p className="muted">Los ajustes de la sala (tiempo por turno, avisos, jugadores…) los cambia el anfitrión dentro de cada sala.</p>
      </main>
      <Footer />
    </>
  );
}
