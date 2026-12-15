'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PESTE_ID, SOCKS, type RoomSummary } from '@pp/engine';
import { PESTES } from '@/lib/artManifest';
import { AdSlot, CardFace, Footer, TopNav } from '@/components/bits';
import { Art } from '@/components/Sock';
import { Ranking } from '@/components/Ranking';
import { HeroDemo } from '@/components/HeroDemo';
import { apiUrl, newRoomCode, normalizeCode } from '@/lib/config';
import { Rich, useT } from '@/lib/i18n';
import { authEnabled, supa, useAuth } from '@/lib/auth';

import { Icon, ico } from '@/lib/icons';
const HERO_DEFAULT = { socks: ['fresita', 'dino', 'gamer', 'unicornio'], peste: 'clasica' };

/** 4 diseños distintos al azar y un estilo de La Peste, nuevos en cada carga. */
function pickHero() {
  const pool = SOCKS.map((s) => s.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const pestes = [...PESTES];
  return { socks: pool.slice(0, 4), peste: pestes[Math.floor(Math.random() * pestes.length)] };
}

export function Home() {
  const router = useRouter();
  const auth = useAuth();
  const t = useT();
  const [code, setCode] = useState('');
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);
  const [busy, setBusy] = useState(false);
  // el azar se elige al montar (no en el servidor) para que el HTML coincida al hidratar;
  // mientras, las medias quedan ocultas para que no se vea el cambio
  const [hero, setHero] = useState<{ socks: string[]; peste: string } | null>(null);
  useEffect(() => setHero(pickHero()), []);
  // alto del menú: la pantalla menos las barras de navegación (arriba y, en el celular, abajo)
  const stage = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => {
      const top = document.querySelector('.topnav') as HTMLElement | null;
      const bottom = document.querySelector('.bottomnav') as HTMLElement | null;
      const visible = (n: HTMLElement | null) => (n && getComputedStyle(n).display !== 'none' ? n.offsetHeight : 0);
      el.style.setProperty('--nav-top', `${visible(top)}px`);
      el.style.setProperty('--nav-bottom', `${visible(bottom)}px`);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  // cuántas personas tienen cuenta (solo el número)
  const [registered, setRegistered] = useState<number | null>(null);
  useEffect(() => {
    const sb = supa();
    if (!sb) return;
    let alive = true;
    sb.rpc('player_count').then(({ data, error }) => {
      if (alive && !error && typeof data === 'number') setRegistered(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch(apiUrl('/api/rooms'))
        .then((r) => r.json())
        .then((r) => alive && setRooms(r))
        .catch(() => alive && setRooms([]));
    load();
    const t = setInterval(load, 8000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const quick = async () => {
    setBusy(true);
    try {
      const r = await fetch(apiUrl('/api/quick')).then((x) => x.json());
      router.push(`/sala/${r.code}?pub=1`);
    } catch {
      router.push(`/sala/${newRoomCode()}?pub=1`);
    }
  };

  return (
    <>
      <TopNav />
      <main className="shell">
        {/* el menú: ocupa justo la pantalla (entre las barras de navegación); lo demás queda debajo */}
        <section className="menu-stage" ref={stage}>
          <div className="menu-brand">
            <div className="hero-tags">
              <span className="tag peste">{ico(t('🪰 Juego de cartas multijugador · gratis'))}</span>
              {registered !== null && registered > 0 && (
                <span className="tag mint">{ico(t('🧦 {n} personas registradas', { n: registered.toLocaleString() }))}</span>
              )}
            </div>
            <h1 className="hero-title">
              <Rich text={t('¡Nadie quiere los calcetines **apestosos**!')} />
            </h1>
            <p className="lead">
              <Rich text={t('Junta pares de calcetines y que al final no te quede **La Peste**. De 2 a 8 jugadores, en el celular o en el computador')} />
            </p>
            {/* una mano en abanico: dos pares, La Peste en medio y la mosca rondándola */}
            {(() => {
              const h = hero ?? HERO_DEFAULT;
              const fan = [h.socks[0], h.socks[1], PESTE_ID, h.socks[0], h.socks[1]];
              return (
                <div className={`menu-fan ${hero ? 'ready' : ''}`} aria-hidden>
                  {fan.map((k, i) => (
                    <CardFace key={i} kind={k} skin={k === PESTE_ID ? h.peste : undefined}>
                      {k === PESTE_ID && <Art name="fly-laugh" className="mf-fly" />}
                    </CardFace>
                  ))}
                </div>
              );
            })()}
          </div>

          <div className="menu-buttons">
            <button className="menu-btn play" onClick={quick} disabled={busy}>
              <span className="mb-title">{ico(t('🎮 Jugar ahora'))}</span>
              <small>{t('Entras a una sala pública al instante')}</small>
            </button>
            <button className="menu-btn friends" onClick={() => router.push(`/sala/${newRoomCode()}`)}>
              <span className="mb-title">{ico(t('🧺 Crear sala privada'))}</span>
              <Icon name="friends" className="mb-side" />
            </button>
            <form
              className="menu-btn code"
              onSubmit={(e) => {
                e.preventDefault();
                const c = normalizeCode(code);
                if (c.length === 5) router.push(`/sala/${c}`);
              }}
            >
              <small>{t('o entra con un código')}</small>
              <span className="join-row">
                <input placeholder={t('CÓDIGO')} value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} aria-label={t('Código de sala')} />
                <button className="btn butter" disabled={code.length !== 5}>
                  {t('Entrar')}
                </button>
              </span>
            </form>
            <Link className="menu-tuto" href="/tutorial">
              {ico(t('🎓 ¿Primera vez?'))} <small>{t('Aprende en 2 minutos')}</small>
            </Link>
            {/* sin sesión: que se vea que existe la cuenta, sin competir con «Jugar» */}
            {authEnabled && auth.ready && !auth.user && (
              <p className="hero-account">
                {ico(t('☁️ Guarda tu progreso y sal en el ranking:'))} <Link href="/cuenta?modo=entrar">{t('Iniciar sesión')}</Link>
                {' · '}
                <Link href="/cuenta?modo=crear">{t('Crear cuenta')}</Link>
              </p>
            )}
          </div>

          <a className="menu-more" href="#salas" aria-label={t('🧺 Salas públicas')}>
            <Icon name="chevron-down" />
          </a>
        </section>

        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />

        <section className="grid-2 home-rooms" id="salas" style={{ marginTop: 16 }}>
          <div className="panel">
            <div className="row between">
              <h2>{ico(t('🧺 Salas públicas'))}</h2>
              <span className="muted live-dot" style={{ fontSize: '0.85rem' }}>
                {t('se actualiza sola')}
              </span>
            </div>
            <div className="rooms-list">
              {rooms === null && <p className="muted">{t('Buscando lavanderías abiertas…')}</p>}
              {rooms?.length === 0 && (
                <div className="rooms-empty">
                  <Art name="fly-sleep" size={110} />
                  <p className="muted">{t('No hay salas públicas ahora mismo. ¡Crea una y comparte el código! (Puedes jugar contra bots mientras llegan tus amigos)')}</p>
                </div>
              )}
              {rooms?.map((r) => (
                <div className="room-row" key={r.code}>
                  <div>
                    <b style={{ letterSpacing: 2 }}>{r.code}</b>
                    <div className="muted" style={{ fontSize: '0.85rem' }}>
                      {t('Sala de {name}', { name: r.host || t('alguien') })}
                    </div>
                  </div>
                  {r.watch ? (
                    <span className="tag" title={t('Partida en curso')}>
                      <Icon name="dice" /> {t('En juego')}
                      {r.watchers ? ` · 🍿 ${r.watchers}` : ''}
                    </span>
                  ) : (
                    <span className="tag mint">
                      {r.players}/{r.max} <Icon name="sock" />
                    </span>
                  )}
                  {r.watch ? (
                    <Link className="btn small ghost" href={`/sala/${r.code}?ver=1`}>
                      {ico(t('👀 Mirar'))}
                    </Link>
                  ) : (
                    <Link className="btn small" href={`/sala/${r.code}`}>
                      {t('Unirme')}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="panel">
            <h2>{ico(t('📖 ¿Cómo se juega?'))}</h2>
            <HeroDemo socks={hero ?? HERO_DEFAULT} />
            <ol className="how-list">
              {[
                'Quédate sin calcetines. Quien termine con **La Peste** 🪰 pierde',
                'Al empezar, guarda tus pares: toca dos calcetines iguales',
                'En tu turno, róbale un calcetín a tu vecino sin verlo',
                'Si hace par, guárdalo. Si no, saca uno de la lavadora 🫧',
                'Luego el otro vecino te roba a ti, y así en cadena',
              ].map((k) => (
                <li key={k}>
                  <Rich text={t(k)} />
                </li>
              ))}
            </ol>
            <p className="row" style={{ marginBottom: 0, gap: 14 }}>
              <Link href="/tutorial">{ico(t('🎓 Tutorial guiado →'))}</Link>
              <Link href="/reglas">{t('Ver reglas completas →')}</Link>
            </p>
          </div>
        </section>

        <Ranking />
      </main>
      <Footer />
    </>
  );
}
