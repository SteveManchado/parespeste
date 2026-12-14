'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PESTE_ID, SOCKS, type RoomSummary } from '@pp/engine';
import { PESTES } from '@/lib/artManifest';
import { AdSlot, Footer, TopNav } from '@/components/bits';
import { Art, Sock } from '@/components/Sock';
import { Ranking } from '@/components/Ranking';
import { apiUrl, newRoomCode, normalizeCode } from '@/lib/config';
import { updateProfile, useProfile } from '@/lib/profile';
import { Rich, useT } from '@/lib/i18n';
import { authEnabled, supa, useAuth } from '@/lib/auth';

// posiciones de las 5 medias de la portada (la del centro, la grande, es siempre La Peste)
const HERO_SPOTS = [
  { x: '8%', y: '10%', r: '-14deg', w: 92, d: '0s' },
  { x: '40%', y: '24%', r: '8deg', w: 130, d: '.6s' },
  { x: '72%', y: '4%', r: '18deg', w: 88, d: '1.2s' },
  { x: '18%', y: '58%', r: '10deg', w: 80, d: '1.8s' },
  { x: '68%', y: '56%', r: '-10deg', w: 86, d: '.3s' },
];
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
  const profile = useProfile();
  const auth = useAuth();
  const t = useT();
  const [code, setCode] = useState('');
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);
  const [busy, setBusy] = useState(false);
  // el azar se elige al montar (no en el servidor) para que el HTML coincida al hidratar;
  // mientras, las medias quedan ocultas para que no se vea el cambio
  const [hero, setHero] = useState<{ socks: string[]; peste: string } | null>(null);
  useEffect(() => setHero(pickHero()), []);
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
        <section className="hero">
          <div>
            <div className="hero-tags">
              <span className="tag peste">{t('🪰 Juego de cartas multijugador · gratis')}</span>
              {registered !== null && registered > 0 && (
                <span className="tag mint">{t('🧦 {n} personas registradas', { n: registered.toLocaleString() })}</span>
              )}
            </div>
            <h1 className="hero-title">
              <Rich text={t('¡Nadie quiere los calcetines **apestosos**!')} />
            </h1>
            <p className="lead">
              <Rich text={t('Junta pares de calcetines, róbale a tus amigos y pásale **La Peste** a otro antes de que se acabe la ronda. De 2 a 8 jugadores, en el celular o en el computador')} />
            </p>
            <div className="hero-actions panel glow-panel">
              <label className="row" style={{ fontWeight: 800 }}>
                {t('Tu nombre')}
                {auth.user ? (
                  <Link href="/cuenta" className="tag mint" style={{ fontSize: '0.95rem' }}>
                    ☁️ {profile?.name}
                  </Link>
                ) : (
                  <input
                    value={profile?.name ?? ''}
                    maxLength={16}
                    onChange={(e) => updateProfile((p) => ({ ...p, name: e.target.value }))}
                    style={{ flex: 1, minWidth: 0 }}
                  />
                )}
              </label>
              <button className="btn big pulse shine" onClick={quick} disabled={busy}>
                {t('🎮 Jugar rápido')}
              </button>
              <Link className="btn ghost how-btn" href="/tutorial">
                {t('🎓 Cómo jugar')}
                <small>{t('Tutorial guiado de 2 minutos')}</small>
              </Link>
              <div className="grid-2" style={{ gap: 10 }}>
                <button className="btn lav" onClick={() => router.push(`/sala/${newRoomCode()}`)}>
                  {t('🧺 Crear sala privada')}
                </button>
                <form
                  className="join-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const c = normalizeCode(code);
                    if (c.length === 5) router.push(`/sala/${c}`);
                  }}
                >
                  <input placeholder={t('CÓDIGO')} value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} aria-label={t('Código de sala')} />
                  <button className="btn butter" disabled={code.length !== 5}>
                    {t('Entrar')}
                  </button>
                </form>
              </div>
              {/* sin sesión: que se vea que existe la cuenta (antes solo estaba en la esquina) */}
              {authEnabled && auth.ready && !auth.user && (
                <div className="home-account">
                  <p>{t('☁️ Con una cuenta guardas tu progreso, sales en el ranking y juegas con amigos')}</p>
                  <div className="row">
                    <Link className="btn small mint" href="/cuenta?modo=entrar">
                      {t('Iniciar sesión')}
                    </Link>
                    <Link className="btn small ghost" href="/cuenta?modo=crear">
                      {t('Crear cuenta')}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className={`hero-art ${hero ? 'ready' : ''}`} aria-hidden>
            {HERO_SPOTS.map((s, i) => {
              const h = hero ?? HERO_DEFAULT;
              const kind = i === 1 ? PESTE_ID : h.socks[i < 1 ? i : i - 1];
              return (
                <div key={i} className="floaty" style={{ left: s.x, top: s.y, ['--w' as string]: `${s.w}px`, ['--r' as string]: s.r, animationDelay: s.d }}>
                  <Sock kind={kind} skin={i === 1 ? h.peste : undefined} />
                </div>
              );
            })}
            <div className="hero-fly">
              <Art name="fly-happy" />
            </div>
          </div>
        </section>

        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />

        <section className="grid-2" style={{ marginTop: 16 }}>
          <div className="panel">
            <div className="row between">
              <h2>{t('🧺 Salas públicas')}</h2>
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
                      🎲 {t('En juego')}
                      {r.watchers ? ` · 🍿 ${r.watchers}` : ''}
                    </span>
                  ) : (
                    <span className="tag mint">
                      {r.players}/{r.max} 🧦
                    </span>
                  )}
                  {r.watch ? (
                    <Link className="btn small ghost" href={`/sala/${r.code}?ver=1`}>
                      {t('👀 Mirar')}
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
            <h2>{t('📖 ¿Cómo se juega?')}</h2>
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
              <Link href="/tutorial">{t('🎓 Tutorial guiado →')}</Link>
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
