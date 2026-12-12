'use client';

import { useState } from 'react';
import { PESTE_ID } from '@pp/engine';
import { AdSlot, Avatar, CardBack, CardFace, Emote, Footer, TopNav } from '@/components/bits';
import { BUNDLES, CATEGORY_LABEL, bundleItems, itemsOf, type Category, type Item } from '@/lib/cosmetics';
import { buyWithPelusas, equip, levelOf, owns, useProfile } from '@/lib/profile';
import { sfx } from '@/lib/sound';
import { Rich, useT } from '@/lib/i18n';
import { authEnabled, useAuth } from '@/lib/auth';
import Link from 'next/link';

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
        <div className="table table-preview" data-table={item.key} style={{ minHeight: 80, width: '100%', borderRadius: 12, display: 'grid', placeItems: 'center', fontSize: '1.6rem' }}>
          🧺
        </div>
      );
    case 'peste':
      return <CardFace kind={PESTE_ID} skin={item.key} style={{ ['--card-w' as string]: '58px' }} />;
    case 'emotes':
      return (
        <span className="emote-preview">
          {item.desc.split(' ').map((e) => (
            <Emote key={e} e={e} size={30} />
          ))}
        </span>
      );
  }
}

export default function Tienda() {
  const profile = useProfile();
  const t = useT();
  const auth = useAuth();
  const [cat, setCat] = useState<Category>('avatar');
  const [msg, setMsg] = useState<{ text: string; good?: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const flash = (text: string, good = false) => {
    setMsg({ text, good });
    setTimeout(() => setMsg(null), 3200);
  };

  const buyPremium = async (bundle: string) => {
    if (authEnabled && !auth.user) {
      flash(t('Entra con tu cuenta para comprar: así tus compras quedan guardadas'));
      return;
    }
    setBusy(bundle);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bundle, user: auth.user?.id ?? null }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else flash(data.error ? t(data.error) : t('No se pudo iniciar el pago'));
    } catch {
      flash(t('No se pudo conectar con el pago'));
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
            <h1 className="page-title">{t('🛍️ Tienda de la lavandería')}</h1>
            <p className="muted" style={{ margin: 0 }}>
              <Rich text={t('Gana **pelusas** ☁️ jugando y cámbialas por cosméticos. Todo es visual: nunca da ventaja en el juego')} />
            </p>
          </div>
          <div className="row">
            <span className="currency">☁️ {profile?.pelusas ?? 0}</span>
            <span className="currency">{t('⭐ Nivel {n}', { n: lvl?.level ?? 1 })}</span>
          </div>
        </div>

        <div className="shop-tabs">
          {CATS.map((c) => (
            <button key={c} className={`btn small ${cat === c ? '' : 'ghost'}`} onClick={() => setCat(c)}>
              {t(CATEGORY_LABEL[c])}
            </button>
          ))}
        </div>

        <div className="items-grid">
          {itemsOf(cat).map((item) => {
            const have = profile ? owns(profile, item) : false;
            const on = equippedId(item.category) === item.id;
            return (
              <div key={item.id} className={`item ${on ? 'equipped' : ''}`}>
                {item.price.type === 'premium' && <span className="ribbon tag coral">{t('Premium')}</span>}
                {item.price.type === 'level' && <span className="ribbon tag butter">{t('Nivel {n}', { n: item.price.level })}</span>}
                <div className="preview">
                  <Preview item={item} />
                </div>
                <div className="name">{t(item.name)}</div>
                <div className="desc">{item.category === 'emotes' ? '' : t(item.desc)}</div>
                {item.category === 'emotes' ? (
                  have ? (
                    <span className="tag mint">{t('✓ Desbloqueado')}</span>
                  ) : (
                    <span className="tag coral">{t('En un paquete premium')}</span>
                  )
                ) : on ? (
                  <span className="tag mint">{t('✓ Equipado')}</span>
                ) : have ? (
                  <button
                    className="btn small"
                    onClick={() => {
                      equip(item);
                      sfx.select();
                    }}
                  >
                    {t('Equipar')}
                  </button>
                ) : item.price.type === 'pelusas' ? (
                  <button
                    className="btn small butter"
                    onClick={() => {
                      const r = buyWithPelusas(item);
                      if (r.ok) {
                        sfx.pair();
                        equip(item);
                        flash(t('¡{name} es tuyo!', { name: t(item.name) }), true);
                      } else {
                        sfx.nope();
                        flash(r.error ?? t('No se pudo comprar'));
                      }
                    }}
                  >
                    ☁️ {item.price.amount}
                  </button>
                ) : item.price.type === 'level' ? (
                  <span className="tag butter">{t('Llega al nivel {n}', { n: item.price.level })}</span>
                ) : (
                  <span className="tag coral">{t('En un paquete premium ↓')}</span>
                )}
              </div>
            );
          })}
        </div>

        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_HOME} />

        <h2 style={{ marginTop: 26 }}>{t('✨ Paquetes premium')}</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          {t('Apoyan el desarrollo de ParesPeste y desbloquean estilos exclusivos')}{' '}
          {authEnabled && !auth.user && <Link href="/cuenta">{t('Crea tu cuenta para guardar tus compras')}</Link>}
        </p>
        <div className="grid-2">
          {BUNDLES.map((b) => {
            const items = bundleItems(b.id);
            const all = profile && items.length > 0 && items.every((i) => owns(profile, i));
            return (
              <div key={b.id} className="panel bundle">
                <span style={{ fontSize: '2.6rem' }}>{b.emoji}</span>
                <div>
                  <b style={{ fontSize: '1.1rem' }}>{t(b.name)}</b>
                  <div className="muted" style={{ fontSize: '0.9rem' }}>
                    {t(b.desc)}
                  </div>
                </div>
                {all ? (
                  <span className="tag mint">{t('✓ Lo tienes')}</span>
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
