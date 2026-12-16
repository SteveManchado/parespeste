'use client';

import { Footer, Seg, Switch, TopNav } from '@/components/bits';
import { setSettings, useSettings, type ClientSettings } from '@/lib/settings';
import { LANGS, useT } from '@/lib/i18n';
import { sfx } from '@/lib/sound';
import { useProfile } from '@/lib/profile';
import { setStreamMode, useStreamFlag } from '@/lib/streamHand';
import { hush, say } from '@/lib/voice';

import { ico } from '@/lib/icons';
import { useEffect, useState } from 'react';
import { notifySupported, setupNotifications } from '@/lib/notify';
export default function Ajustes() {
  const s = useSettings();
  const t = useT();
  const profile = useProfile();
  const stream = useStreamFlag();
  const rows: { label: string; help: string; on: boolean; key: keyof ClientSettings }[] = [
    { label: 'Sonidos', help: 'Efectos al robar, guardar pares y en tu turno', on: s.sound, key: 'sound' },
    { label: 'Narrador por voz', help: 'Una voz cuenta lo que pasa en la partida y lo que te toca hacer', on: s.voice, key: 'voice' },
    { label: 'Vibración', help: 'En el celular, vibra cuando te toca o te roban', on: s.vibration, key: 'vibration' },
    { label: 'Nombres en los calcetines', help: 'Muestra el nombre debajo de cada calcetín', on: s.showNames, key: 'showNames' },
    { label: 'Cartas grandes', help: 'Calcetines más grandes, ideal para pantallas pequeñas o mejor lectura', on: s.bigCards, key: 'bigCards' },
    { label: 'Ayuda para encontrar pares', help: 'Al tocar un calcetín, su pareja en tu cesto brilla', on: s.pairHelp, key: 'pairHelp' },
    { label: 'Guardar pares solo («Auto»)', help: 'Cuando puedes juntar, tus pares se guardan sin tocarlos', on: s.autoPairs, key: 'autoPairs' },
    { label: 'Tapar mis calcetines', help: 'Se ven solo al pasar el ratón o al mantenerlos pulsados. Útil si alguien mira tu pantalla', on: s.cover, key: 'cover' },
    { label: 'Menos animaciones', help: 'Reduce movimientos y efectos', on: s.reducedMotion, key: 'reducedMotion' },
    { label: 'Botón de chat en partida', help: 'En el celular, muestra el botón flotante del chat', on: s.chatOn, key: 'chatOn' },
  ];
  return (
    <>
      <TopNav />
      <main className="shell" style={{ maxWidth: 720 }}>
        <h1 className="page-title">{ico(t('⚙️ Ajustes'))}</h1>
        <div className="panel">
          <div className="setting-row">
            <label>
              {t('Idioma')}
              <small>{t('Cambia el idioma de todo el juego')}</small>
            </label>
            <Seg
              options={['auto', ...LANGS.map((l) => l.id)] as ClientSettings['lang'][]}
              value={s.lang}
              format={(v) => (v === 'auto' ? t('Auto') : `${LANGS.find((l) => l.id === v)!.flag} ${LANGS.find((l) => l.id === v)!.label}`)}
              onChange={(v) => setSettings({ lang: v })}
            />
          </div>
          <div className="setting-row">
            <label>
              {t('Tema')}
              <small>{t('Día, noche o el mismo que tu sistema')}</small>
            </label>
            <Seg
              options={['auto', 'day', 'night'] as ClientSettings['theme'][]}
              value={s.theme}
              format={(v) => (v === 'auto' ? t('Auto') : v === 'day' ? t('☀️ Día') : t('🌙 Noche'))}
              onChange={(v) => setSettings({ theme: v })}
            />
          </div>
          {rows.map((r) => (
            <div className="setting-row" key={r.key}>
              <label>
                {t(r.label)}
                <small>{t(r.help)}</small>
              </label>
              <Switch
                label={t(r.label)}
                on={r.on}
                onChange={(v) => {
                  setSettings({ [r.key]: v });
                  if (r.key === 'sound' && v) sfx.pair();
                  if (r.key === 'voice') {
                    if (v) say(t('¡Hola! Te iré contando lo que pasa en la partida'), { force: true });
                    else hush();
                  }
                }}
              />
            </div>
          ))}
          {profile?.admin && (
            <div className="setting-row">
              <label>
                {t('Modo stream')}
                <small>{t('Tu mano se juega en una ventana aparte (Alt+M o «Destapar» la abren). En la sala tus calcetines se ven siempre tapados')}</small>
              </label>
              <Switch label={t('Modo stream')} on={stream} onChange={setStreamMode} />
            </div>
          )}
          <div className="setting-row">
            <label>
              {t('Volumen')}
              <small>{t('Para los efectos de sonido')}</small>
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
        <NotifyPanel />
        <p className="muted">{t('Los ajustes de la sala (tiempo por turno, avisos, jugadores…) los cambia el anfitrión dentro de cada sala')}</p>
      </main>
      <Footer />
    </>
  );
}

/** Avisos con la app abierta: dentro de la app o, en segundo plano, como notificación del teléfono. */
function NotifyPanel() {
  const s = useSettings();
  const t = useT();
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported' | null>(null);
  useEffect(() => {
    setPerm(notifySupported() ? Notification.permission : 'unsupported');
  }, []);
  const toggle = async (v: boolean) => {
    setSettings({ notify: v });
    if (v) setPerm(await setupNotifications(true));
  };
  const kinds: { key: 'notifyRooms' | 'notifyFriends' | 'notifyVisits' | 'notifyMessages'; label: string; help: string }[] = [
    { key: 'notifyRooms', label: 'Salas públicas nuevas', help: 'Cuando alguien abre una sala pública con sitio libre' },
    { key: 'notifyFriends', label: 'Amigos conectados', help: 'Cuando un amigo entra al juego' },
    { key: 'notifyVisits', label: 'Visitas a tu perfil', help: 'Cuando alguien con cuenta abre tu ficha' },
    { key: 'notifyMessages', label: 'Mensajes e invitaciones', help: 'Mensajes de amigos, invitaciones a jugar y solicitudes de amistad' },
  ];
  return (
    <div className="panel notify-panel">
      <h2 className="notify-title">{ico(t('🔔 Notificaciones'))}</h2>
      <div className="setting-row">
        <label>
          {t('Activar avisos')}
          <small>{t('Funcionan con la app abierta: a la vista salen dentro del juego y en segundo plano como notificación del teléfono')}</small>
        </label>
        <Switch label={t('Activar avisos')} on={s.notify} onChange={(v) => void toggle(v)} />
      </div>
      {s.notify && perm === 'denied' && <p className="hint alert small">{t('El navegador tiene bloqueadas las notificaciones de este sitio: los avisos solo saldrán dentro de la app. Puedes permitirlas en los ajustes del navegador')}</p>}
      {s.notify && perm === 'unsupported' && (
        <p className="muted small">{t('Este navegador no permite notificaciones: los avisos saldrán dentro de la app. En iPhone, añade el juego a tu pantalla de inicio para recibirlas')}</p>
      )}
      {s.notify &&
        kinds.map((k) => (
          <div className="setting-row sub" key={k.key}>
            <label>
              {t(k.label)}
              <small>{t(k.help)}</small>
            </label>
            <Switch label={t(k.label)} on={s[k.key]} onChange={(v) => setSettings({ [k.key]: v })} />
          </div>
        ))}
    </div>
  );
}
