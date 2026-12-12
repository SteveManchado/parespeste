'use client';

import { useState } from 'react';
import { PESTE_ID } from '@pp/engine';
import { AdSlot, Avatar, CardBack, CardFace, Footer, TopNav } from '@/components/bits';
import { BUNDLES, CATEGORY_LABEL, bundleItems, itemsOf, type Category, type Item } from '@/lib/cosmetics';
import { buyWithPelusas, equip, levelOf, owns, useProfile } from '@/lib/profile';
import { sfx } from '@/lib/sound';

const CATS: Category[] = ['avatar', 'back', 'frame', 'table', 'peste', 'emotes'];

function Preview({ item }: { item: Item }) {
  switch (item.category) {
    case 'avatar':
      return <Avatar emoji={item.emoji ?? '🧦'} size={64} />;
    case 'back':
      return <CardBack back={item.key} style={{ ['--card-w' as string]: '58px' }} />;
    case 'frame':
      return <Avatar emoji="🐱" frame={item.key} size={60} />;
    case 'table':
      return (
        <div className="table" data-table={item.key} style={{ minHeight: 80, width: '100%', borderRadius: 12, display: 'grid', placeItems: 'center', fontSize: '1.6rem' }}>
          🧺
        </div>
      );
    case 'peste':
      return <CardFace kind={PESTE_ID} skin={item.key} style={{ ['--card-w' as string]: '58px' }} />;
    case 'emotes':
      return <span style={{ fontSize: '1.4rem', lineHeight: 1.4, padding: 6 }}>{item.desc}</span>;
  }
}

export default function Tienda() {
  const profile = useProfile();
  const [cat, setCat] = useState<Category>('avatar');
  const [msg, setMsg] = useState<{ text: string; good?: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const flash = (text: string, good = false) => {
    setMsg({ text, good });
    setTimeout(() => setMsg(null), 3200);
  };

  const buyPremium = async (bundle: string) => {
    setBusy(bundle);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bundle, player: profile?.secret }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else flash(data.error ?? 'No se pudo iniciar el pago.');
    } catch {
      flash('No se pudo conectar con el pago.');
    } finally {
      setBusy(null);
    }
  };

  const lvl = profile ? levelOf(profile.xp) : null;
  const equippedId = (c: Category) => (c === 'emotes' ? '' : profile?.equipped[c as keyof typeof profile.equipped]);

  return (
    <>
      <TopNav />
      <main className="shell">
        {msg && (
          <div className="toasts">
            <div className={`toast ${msg.good ? 'good' : 'warn'}`}>{msg.text}</div>
          </div>
        )}
        <div className="row between" style={{ marginBottom: 14 }}>
          <div>
            <h1 style={{ fontSize: '2.2rem' }}>🛍️ Tienda de la lavandería</h1>
            <p className="muted" style={{ margin: 0 }}>
              Gana <b>pelusas</b> ☁️ jugando y cámbialas por cosméticos. Todo es visual: nunca da ventaja en el juego.
            </p>
          </div>
          <div className="row">
            <span className="currency">☁️ {profile?.pelusas ?? 0}</span>
            <span className="currency">⭐ Nivel {lvl?.level ?? 1}</span>
          </div>
        </div>

        <div className="shop-tabs">
          {CATS.map((c) => (
            <button key={c} className={`btn small ${cat === c ? '' : 'ghost'}`} onClick={() => setCat(c)}>
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>

        <div className="items-grid">
          {itemsOf(cat).map((item) => {
            const have = profile ? owns(profile, item) : false;
            const on = equippedId(item.category) === item.id;
            return (
              <div key={item.id} className={`item ${on ? 'equipped' : ''}`}>
                {item.price.type === 'premium' && <span className="ribbon tag coral">Premium</span>}
                {item.price.type === 'level' && <span className="ribbon tag butter">Nivel {item.price.level}</span>}
                <div className="preview">
                  <Preview item={item} />
                </div>
                <div className="name">{item.name}</div>
                <div className="desc">{item.category === 'emotes' ? '' : item.desc}</div>
                {item.category === 'emotes' ? (
                  have ? (
                    <span className="tag mint">✓ Desbloqueado</span>
                  ) : (
                    <span className="tag coral">En un paquete premium</span>
                  )
                ) : on ? (
                  <span className="tag mint">✓ Equipado</span>
                ) : have ? (
                  <button
                    className="btn small"
                    onClick={() => {
                      equip(item);
                      sfx.select();
                    }}
                  >
                    Equipar
                  </button>
                ) : item.price.type === 'pelusas' ? (
                  <button
                    className="btn small butter"
                    onClick={() => {
                      const r = buyWithPelusas(item);
                      if (r.ok) {
                        sfx.pair();
                        equip(item);
                        flash(`¡${item.name} es tuyo!`, true);
                      } else {
                        sfx.nope();
                        flash(r.error ?? 'No se pudo comprar.');
                      }
                    }}
                  >
                    ☁️ {item.price.amount}
                  </button>
                ) : item.price.type === 'level' ? (
                  <span className="tag butter">Llega al nivel {item.price.level}</span>
                ) : (
                  <span className="tag coral">En un paquete premium ↓</span>
                )}
              </div>
            );
          })}
        </div>

        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />

        <h2 style={{ marginTop: 26 }}>✨ Paquetes premium</h2>
        <p className="muted" style={{ marginTop: 0 }}>Apoyan el desarrollo de ParesPeste y desbloquean estilos exclusivos.</p>
        <div className="grid-2">
          {BUNDLES.map((b) => {
            const items = bundleItems(b.id);
            const all = profile && items.length > 0 && items.every((i) => owns(profile, i));
            return (
              <div key={b.id} className="panel bundle">
                <span style={{ fontSize: '2.6rem' }}>{b.emoji}</span>
                <div>
                  <b style={{ fontSize: '1.1rem' }}>{b.name}</b>
                  <div className="muted" style={{ fontSize: '0.9rem' }}>
                    {b.desc}
                  </div>
                </div>
                {all ? (
                  <span className="tag mint">✓ Lo tienes</span>
                ) : (
                  <button className="btn coral" disabled={busy === b.id} onClick={() => buyPremium(b.id)}>
                    US$ {b.usd.toFixed(2)}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </>
  );
}
