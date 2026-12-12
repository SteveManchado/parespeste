'use client';

import Link from 'next/link';
import { Avatar, Footer, TopNav } from '@/components/bits';
import { avatarEmoji, levelOf, resetProfile, updateProfile, useProfile } from '@/lib/profile';

export default function Cuenta() {
  const p = useProfile();
  if (!p) return null;
  const lvl = levelOf(p.xp);
  return (
    <>
      <TopNav />
      <main className="shell" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: '2.2rem' }}>🧦 Tu perfil</h1>
        <div className="panel" style={{ display: 'grid', gap: 16 }}>
          <div className="row">
            <Avatar emoji={avatarEmoji(p)} frame={p.equipped.frame.split(':')[1]} size={84} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <label style={{ fontWeight: 800, display: 'block', marginBottom: 6 }}>Nombre en la mesa</label>
              <input value={p.name} maxLength={16} onChange={(e) => updateProfile((x) => ({ ...x, name: e.target.value }))} style={{ width: '100%' }} />
            </div>
          </div>
          <div>
            <div className="row between">
              <b>⭐ Nivel {lvl.level}</b>
              <span className="muted">{lvl.toNext} XP para el siguiente nivel</span>
            </div>
            <div className="xpbar">
              <div style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
            </div>
          </div>
          <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
            <Stat label="Pelusas" value={`☁️ ${p.pelusas}`} />
            <Stat label="Partidas" value={p.stats.games} />
            <Stat label="Veces 1º" value={`🥇 ${p.stats.firsts}`} />
            <Stat label="Pestes" value={`🪰 ${p.stats.pestes}`} />
            <Stat label="Pares guardados" value={p.stats.pairs} />
          </div>
          <div className="row">
            <Link href="/tienda" className="btn butter">
              🛍️ Cambiar avatar y estilos
            </Link>
          </div>
        </div>

        <div className="panel" style={{ marginTop: 16 }}>
          <h2>🔐 Cuenta</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Ahora juegas como <b>invitado</b>: tu progreso se guarda en este navegador. Pronto podrás entrar con Google para guardarlo en la nube y
            usarlo en todos tus dispositivos (y conservar tus compras premium).
          </p>
          <div className="row">
            <button className="btn ghost" disabled>
              Entrar con Google (próximamente)
            </button>
            <button
              className="btn coral small"
              onClick={() => {
                if (confirm('¿Borrar tu progreso de invitado en este navegador? No se puede deshacer.')) resetProfile();
              }}
            >
              Borrar progreso
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="panel center" style={{ padding: 12, boxShadow: 'none' }}>
      <div style={{ fontFamily: 'var(--font-title)', fontSize: '1.5rem' }}>{value}</div>
      <div className="muted" style={{ fontSize: '0.85rem', fontWeight: 800 }}>
        {label}
      </div>
    </div>
  );
}
