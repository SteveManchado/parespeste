'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { RoomSummary } from '@pp/engine';
import { AdSlot, Footer, TopNav } from '@/components/bits';
import { Sock } from '@/components/Sock';
import { apiUrl, newRoomCode, normalizeCode } from '@/lib/config';
import { updateProfile, useProfile } from '@/lib/profile';

export default function Home() {
  const router = useRouter();
  const profile = useProfile();
  const [code, setCode] = useState('');
  const [rooms, setRooms] = useState<RoomSummary[] | null>(null);
  const [busy, setBusy] = useState(false);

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
      router.push(`/sala/${r.code}`);
    } catch {
      router.push(`/sala/${newRoomCode()}`);
    }
  };

  return (
    <>
      <TopNav />
      <main className="shell">
        <section className="hero">
          <div>
            <span className="tag peste">🪰 Juego de cartas multijugador · gratis</span>
            <h1>
              ¡Nadie quiere los calcetines <b>apestosos</b>!
            </h1>
            <p className="lead">
              Junta pares de calcetines, róbale a tus amigos y pásale <b>La Peste</b> a otro antes de que se acabe la ronda. De 2 a 8
              jugadores, en el celular o en el computador.
            </p>
            <div className="hero-actions panel">
              <label className="row" style={{ fontWeight: 800 }}>
                Tu nombre
                <input
                  value={profile?.name ?? ''}
                  maxLength={16}
                  onChange={(e) => updateProfile((p) => ({ ...p, name: e.target.value }))}
                  style={{ flex: 1, minWidth: 0 }}
                />
              </label>
              <button className="btn big pulse" onClick={quick} disabled={busy}>
                🎮 Jugar rápido
              </button>
              <div className="grid-2" style={{ gap: 10 }}>
                <button className="btn lav" onClick={() => router.push(`/sala/${newRoomCode()}`)}>
                  🧺 Crear sala privada
                </button>
                <form
                  className="join-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const c = normalizeCode(code);
                    if (c.length === 5) router.push(`/sala/${c}`);
                  }}
                >
                  <input placeholder="CÓDIGO" value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} aria-label="Código de sala" />
                  <button className="btn butter" disabled={code.length !== 5}>
                    Entrar
                  </button>
                </form>
              </div>
            </div>
          </div>
          <div className="hero-art" aria-hidden>
            {[
              { k: 'fresita', x: '8%', y: '10%', r: '-14deg', w: 92, d: '0s' },
              { k: 'peste', x: '40%', y: '24%', r: '8deg', w: 130, d: '.6s' },
              { k: 'dino', x: '72%', y: '4%', r: '18deg', w: 88, d: '1.2s' },
              { k: 'gamer', x: '18%', y: '58%', r: '10deg', w: 80, d: '1.8s' },
              { k: 'unicornio', x: '68%', y: '56%', r: '-10deg', w: 86, d: '.3s' },
            ].map((s) => (
              <div key={s.k} className="floaty" style={{ left: s.x, top: s.y, width: s.w, ['--r' as string]: s.r, animationDelay: s.d }}>
                <Sock kind={s.k} />
              </div>
            ))}
          </div>
        </section>

        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />

        <section className="grid-2" style={{ marginTop: 16 }}>
          <div className="panel">
            <div className="row between">
              <h2>🧺 Salas públicas</h2>
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                se actualiza sola
              </span>
            </div>
            <div className="rooms-list">
              {rooms === null && <p className="muted">Buscando lavanderías abiertas…</p>}
              {rooms?.length === 0 && (
                <p className="muted">
                  No hay salas públicas ahora mismo. ¡Crea una y comparte el código! (Puedes jugar contra bots mientras llegan tus amigos).
                </p>
              )}
              {rooms?.map((r) => (
                <div className="room-row" key={r.code}>
                  <div>
                    <b style={{ letterSpacing: 2 }}>{r.code}</b>
                    <div className="muted" style={{ fontSize: '0.85rem' }}>
                      Sala de {r.host || 'alguien'}
                    </div>
                  </div>
                  <span className="tag mint">
                    {r.players}/{r.max} 🧦
                  </span>
                  <Link className="btn small" href={`/sala/${r.code}`}>
                    Unirme
                  </Link>
                </div>
              ))}
            </div>
          </div>
          <div className="panel">
            <h2>📖 ¿Cómo se juega?</h2>
            <ol style={{ paddingLeft: 20, lineHeight: 1.6, margin: 0 }}>
              <li>Todos reciben calcetines. Cada calcetín tiene un gemelo… menos uno: los dos de <b>La Peste</b> 🪰 no se pueden guardar.</li>
              <li>Toca dos calcetines iguales para guardarlos en el cajón.</li>
              <li>En tu turno le robas un calcetín a tu vecino. Si no te sirve, sacas otro de la lavadora.</li>
              <li>Después de robar, te roba tu otro vecino. ¡El que roba es robado!</li>
              <li>Quien se queda con La Peste al final… pierde.</li>
            </ol>
            <p style={{ marginBottom: 0 }}>
              <Link href="/reglas">Ver reglas completas →</Link>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
