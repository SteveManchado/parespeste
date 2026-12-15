'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientMsg, PublicView } from '@pp/engine';
import { useProfile } from '@/lib/profile';
import { DEFAULT_SCENE, resolveScene, sceneProps } from '@/lib/scenes';
import { useSettings } from '@/lib/settings';
import { useT } from '@/lib/i18n';
import { channelName, type HostMsg, type PopupMsg } from '@/lib/streamHand';
import { MyZone } from './RoomClient';

import { ico } from '@/lib/icons';
/** Ventana flotante del modo stream: tu mano, solo para ti. */
export function StreamHand({ code }: { code: string }) {
  const t = useT();
  const settings = useSettings();
  const profile = useProfile();
  const [view, setView] = useState<PublicView | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [lost, setLost] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string; kind?: string }[]>([]);
  const chan = useRef<BroadcastChannel | null>(null);
  const lastHost = useRef(Date.now());
  const seq = useRef(0);

  useEffect(() => {
    const ch = new BroadcastChannel(channelName(code));
    chan.current = ch;
    const post = (m: PopupMsg) => ch.postMessage(m);
    ch.onmessage = (ev: MessageEvent<HostMsg>) => {
      const m = ev.data;
      if (!m || typeof m !== 'object') return;
      lastHost.current = Date.now();
      setLost(false);
      if (m.t === 'state') {
        setView(m.view);
        setFresh(new Set(m.fresh));
      } else if (m.t === 'notice') {
        const id = ++seq.current;
        setToasts((x) => [...x.slice(-2), { id, text: m.text, kind: m.kind }]);
        setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 3500);
      } else if (m.t === 'off') window.close();
    };
    post({ t: 'hi' });
    const iv = setInterval(() => {
      post({ t: 'ping' });
      if (Date.now() - lastHost.current > 4000) setLost(true);
    }, 1000);
    const bye = () => post({ t: 'bye' });
    window.addEventListener('pagehide', bye);
    return () => {
      clearInterval(iv);
      window.removeEventListener('pagehide', bye);
      bye();
      ch.close();
      chan.current = null;
    };
  }, [code]);

  const send = useCallback((msg: ClientMsg) => chan.current?.postMessage({ t: 'send', msg } satisfies PopupMsg), []);

  const me = view?.players.find((p) => p.id === view.you);
  const inGame = view?.phase === 'prep' || view?.phase === 'turn';

  return (
    <div className="table stream-pop" {...sceneProps(view ? resolveScene(view.settings.scene, view.code, view.round) : DEFAULT_SCENE)}>
      <div className="toasts" aria-live="polite">
        {toasts.map((x) => (
          <div key={x.id} className={`toast ${x.kind ?? ''}`}>
            {x.text}
          </div>
        ))}
      </div>
      <div className="stream-top">
        <b>{ico(t('🎥 Tu mano · sala #{code}', { code }))}</b>
        <span className="muted">{t('Solo tú ves esta ventana: no la captures en el stream')}</span>
      </div>
      {profile && !profile.admin ? (
        <p className="stream-wait">{t('El modo stream es solo para el administrador')}</p>
      ) : !view || lost ? (
        <p className="stream-wait">{t('Esperando la pestaña de la sala… Déjala abierta con el modo stream activo')}</p>
      ) : inGame && me && !view.spectator ? (
        <div className="table-body solo">
          <div className="table-main">
            <MyZone view={view} send={send} fresh={fresh} settings={settings} popup />
          </div>
        </div>
      ) : (
        <p className="stream-wait">{t('Tus calcetines aparecerán aquí cuando empiece la ronda')}</p>
      )}
    </div>
  );
}
