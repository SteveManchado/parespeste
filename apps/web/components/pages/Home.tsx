'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PESTE_ID, SOCKS, type RoomSummary } from '@pp/engine';
import { PESTES } from '@/lib/artManifest';
import { AdSlot, CardFace, Footer, ShareSite, TopNav } from '@/components/bits';
import { Art, Sock } from '@/components/Sock';
import { useProfile } from '@/lib/profile';
import { COLLECTIBLE } from '@/lib/calcepedia';
import { HeroDemo } from '@/components/HeroDemo';
import { apiUrl, newRoomCode, normalizeCode } from '@/lib/config';
import { Rich, useT } from '@/lib/i18n';
import { authEnabled, supa, useAuth } from '@/lib/auth';
import { lastRoom } from '@/lib/lastRoom';

import { Icon, ico } from '@/lib/icons';
const HERO_DEFAULT = { socks: ['fresita', 'dino', 'gamer', 'unicornio'], peste: 'clasica' };
/** Muestra de la tienda en la portada: avatares, estilos de La Peste y dorsos. */
const SHOWCASE = [
  '/art/avatars/axolotl.webp',
  '/art/peste/galaxia.webp',
  '/art/backs/aurora.webp',
  '/art/avatars/dragon.webp',
  '/art/peste/vampiro.webp',
  '/art/backs/dinos.webp',
  '/art/avatars/capybara.webp',
  '/art/peste/pixel.webp',
];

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
  const profile = useProfile();
  const found = COLLECTIBLE.filter((k) => profile?.socks?.[k]).length;
  const fresh = profile?.calceNew?.length ?? 0;
  const [code, setCode] = useState('');
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);
  const [busy, setBusy] = useState(false);
  // la sala de la que no saliste (estás «ausente»): se puede retomar desde aquí
  const [mine, setMine] = useState<string | null>(null);
  useEffect(() => setMine(lastRoom()), []);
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
            {mine && (
              <Link className="back-room" href={`/sala/${mine}`}>
                {ico(t('↩️ Volver a tu sala'))} <b>{mine}</b>
              </Link>
            )}
            {/* acceso rápido: las salas públicas con más gente esperando */}
            {(() => {
              const top = (rooms ?? [])
                .filter((r) => !r.watch && r.phase === 'lobby' && r.players < r.max)
                .sort((a, b) => b.players - a.players)
                .slice(0, 3);
              if (!top.length) return null;
              return (
                <div className="quick-rooms">
                  <small>{t('Salas con más gente')}</small>
                  <div className="qr-list">
                    {top.map((r) => (
                      <Link key={r.code} className="qr-card" href={`/sala/${r.code}`}>
                        <b>{r.code}</b>
                        <span className="qr-host">{r.host || t('alguien')}</span>
                        <span className="qr-count">
                          {r.players}/{r.max} <Icon name="sock" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })()}
            <div className="menu-tuto-row">
              <Link className="menu-tuto" href="/tutorial">
                {ico(t('🎓 ¿Primera vez?'))} <small>{t('Aprende jugando')}</small>
              </Link>
              <ShareSite className="menu-tuto menu-share" />
            </div>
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

        {/* formas de jugar: cada tarjeta lleva directo a esa partida */}
        <section className="home-sec" aria-labelledby="modos">
          <h2 id="modos" className="home-h">
            {t('Formas de jugar')}
          </h2>
          <div className="modes">
            <button className="mode-card m-pub" onClick={quick} disabled={busy}>
              <Icon name="play" className="mode-ico" />
              <b>{t('Sala pública')}</b>
              <small>{t('Entras al instante con quien esté conectado')}</small>
            </button>
            <button className="mode-card m-friends" onClick={() => router.push(`/sala/${newRoomCode()}`)}>
              <Icon name="friends" className="mode-ico" />
              <b>{t('Con amigos')}</b>
              <small>{t('Sala privada: comparte el código y habla por radio')}</small>
            </button>
            <button className="mode-card m-bots" onClick={() => router.push(`/sala/${newRoomCode()}`)}>
              <Icon name="bot" className="mode-ico" />
              <b>{t('Contra bots')}</b>
              <small>{t('Practica a tu ritmo: añade bots y empieza cuando quieras')}</small>
            </button>
            <a className="mode-card m-watch" href="#salas">
              <Icon name="spectate" className="mode-ico" />
              <b>{t('Mirar partidas')}</b>
              <small>{t('Entra de espectador a una partida en curso, con narrador')}</small>
            </a>
          </div>
        </section>

        <section className="home-sec" id="salas">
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
                  <button className="btn small" onClick={quick} disabled={busy}>
                    {ico(t('🎮 Jugar ahora'))}
                  </button>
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
        </section>

        <section className="home-sec" id="como">
          <div className="panel how-panel">
            <HeroDemo socks={hero ?? HERO_DEFAULT} />
            <div className="how-text">
              <h2>{ico(t('📖 ¿Cómo se juega?'))}</h2>
              <ol className="how-list">
                {[
                  'Quédate sin calcetines: el último que tenga calcetines (casi siempre con **La Peste** 🪰) pierde',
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
                <Link className="btn small" href="/tutorial">
                  {ico(t('🎓 Tutorial guiado →'))}
                </Link>
                <Link className="btn small ghost" href="/tutorial/arcade">
                  {ico(t('🎓 Tutorial arcade →'))}
                </Link>
                <Link href="/reglas">{t('Ver reglas completas →')}</Link>
              </p>
            </div>
          </div>
        </section>

        {/* la tienda: una muestra de lo que se gana jugando */}
        <section className="home-sec">
          <div className="panel shop-tease">
            <div className="st-text">
              <h2>{t('Hazlo tuyo')}</h2>
              <p className="muted">{t('Avatares, marcos, dorsos, fondos de perfil y estilos de La Peste. Todo se gana jugando')}</p>
              <Link className="btn" href="/tienda">
                {ico(t('🛍️ Ir a la tienda'))}
              </Link>
            </div>
            <div className="st-items" aria-hidden>
              {SHOWCASE.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" draggable={false} />
              ))}
            </div>
          </div>
        </section>

        {/* la Calcepedia y el ranking, cada uno con su bloque para que se vean */}
        <section className="home-sec home-duo">
          <Link className="panel calce-tease" href="/ranking?tab=calcepedia">
            <span className="calce-tease-socks" aria-hidden>
              {COLLECTIBLE.slice(0, 7).map((k, i) => (
                <span key={k} className={profile?.socks?.[k] ? '' : 'unknown'} style={{ ['--i' as string]: i }}>
                  <Sock kind={k} size={40} />
                </span>
              ))}
            </span>
            <span className="calce-tease-txt">
              <b>{ico(t('📖 Calcepedia'))}</b>
              <small className="muted">{t('Cada par que guardas queda registrado: descubre los {n} calcetines y sus medias especiales', { n: COLLECTIBLE.length })}</small>
              <span className="xpbar">
                <span style={{ width: `${(found / COLLECTIBLE.length) * 100}%` }} />
              </span>
              <small>
                <b>
                  {found}/{COLLECTIBLE.length}
                </b>{' '}
                {t('registrados')}
                {!!fresh && <b className="nav-badge inline">{t('+{n} nuevos', { n: fresh })}</b>}
              </small>
            </span>
          </Link>
          <div className="panel logros-tease">
            <Art name="trophy" size={72} />
            <div>
              <h2>{ico(t('🏆 Ranking y retos'))}</h2>
              <p className="muted">{t('Compite en el ranking y cumple retos para ganar premios')}</p>
            </div>
            <Link className="btn butter" href="/ranking">
              {t('Ver ranking')}
            </Link>
          </div>
        </section>

        {/* el buzón de ideas: lo que propone la comunidad, con su nombre */}
        <section className="home-sec">
          <div className="panel logros-tease ideas-tease">
            <span className="ideas-tease-ico" aria-hidden>
              {ico('💡')}
            </span>
            <div>
              <h2>{t('Ideas de la comunidad')}</h2>
              <p className="muted">{t('¿Qué le falta a ParesPeste? Propón tu idea, apoya las de otros y mira cuáles ya están en el juego')}</p>
            </div>
            <Link className="btn" href="/ideas">
              {t('Ver ideas')}
            </Link>
          </div>
        </section>

        <section className="home-sec home-cta panel">
          <Art name="fly-happy" className="cta-fly" />
          <div>
            <h2>{t('¿Te animas a una ronda?')}</h2>
            <p className="muted">{t('Sin descargas ni registro: abre y juega')}</p>
          </div>
          <button className="btn big" onClick={quick} disabled={busy}>
            {ico(t('🎮 Jugar ahora'))}
          </button>
        </section>
      </main>
      <Footer />
    </>
  );
}
