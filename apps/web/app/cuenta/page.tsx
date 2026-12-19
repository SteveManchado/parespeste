'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Avatar, CardFace, Footer, Switch, TopNav } from '@/components/bits';
import { avatarEmoji, levelOf, resetProfile, updateProfile, useProfile } from '@/lib/profile';
import { authEnabled, sendReset, signIn, signInWithGoogle, signOut, signUp, updatePassword, useAuth } from '@/lib/auth';
import { Rich, useT, type T } from '@/lib/i18n';
import { askConfirm } from '@/components/Confirm';
import { sfx } from '@/lib/sound';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/config';
import { getSock } from '@pp/engine';
import { openProfile } from '@/components/ProfileCard';
import { equippedKey, type Profile } from '@/lib/profile';
import { ROMAN, favGoalOf } from '@/lib/challenges';

import { Icon, ico } from '@/lib/icons';
export default function Cuenta() {
  const p = useProfile();
  const t = useT();
  if (!p) return null;
  const lvl = levelOf(p.xp);
  return (
    <>
      <TopNav />
      <main className="shell" style={{ maxWidth: 820 }}>
        <h1 className="page-title">{ico(t('🧦 Tu perfil'))}</h1>
        <div className="panel profile-card" style={{ display: 'grid', gap: 16 }}>
          <div className="row">
            <Avatar emoji={avatarEmoji(p)} frame={p.equipped.frame.split(':')[1]} size={84} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <label style={{ fontWeight: 800, display: 'block', marginBottom: 6 }}>{t('Nombre en la mesa')}</label>
              <input value={p.name} maxLength={16} onChange={(e) => updateProfile((x) => ({ ...x, name: e.target.value }))} style={{ width: '100%' }} />
            </div>
          </div>
          <div>
            <div className="row between">
              <b>{ico(t('⭐ Nivel {n}', { n: lvl.level }))}</b>
              <span className="muted">{t('{n} XP para el siguiente nivel', { n: lvl.toNext })}</span>
            </div>
            <div className="xpbar">
              <div style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
            </div>
          </div>
          <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))' }}>
            <Stat label={t('Pelusas')} value={ico(`☁️ ${p.pelusas}`)} />
            <Stat label={t('Partidas')} value={p.stats.games} />
            <Stat label={t('Veces 1º')} value={ico(`🥇 ${p.stats.firsts}`)} />
            <Stat label={t('Pestes')} value={ico(`🪰 ${p.stats.pestes}`)} />
            <Stat label={t('Pares guardados')} value={p.stats.pairs} />
          </div>
          <div className="row">
            <Link href="/tienda" className="btn butter">
              {ico(t('🛍️ Cambiar avatar y estilos'))}
            </Link>
          </div>
        </div>

        <PublicProfilePanel p={p} t={t} />

        <AccountPanel t={t} />
      </main>
      <Footer />
    </>
  );
}

/** Lo que ven los demás al tocar tu nombre: «sobre mí», calcetín favorito y logro favorito. */
function PublicProfilePanel({ p, t }: { p: Profile; t: T }) {
  const auth = useAuth();
  const bio = p.bio ?? '';
  const goal = favGoalOf(p);
  return (
    <div className="panel public-profile" id="perfil" style={{ marginTop: 16 }}>
      <h2>{ico(t('🪪 Tu perfil público'))}</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        {t('Es lo que ven los demás cuando tocan tu nombre en la mesa, en la sala o en sus amigos: tu ícono, marco, dorso, La Peste, nivel y estadísticas, más lo que pongas aquí')}
      </p>
      <div className="setting-row" style={{ marginBottom: 10 }}>
        <label>
          {t('Perfil abierto')}
          <small>
            {p.open
              ? t('En el ranking pueden tocar tu ícono para ver tu ficha y enviarte solicitud de amistad')
              : t('Actívalo para que en el ranking puedan ver tu ficha y agregarte')}
          </small>
        </label>
        <Switch label={t('Perfil abierto')} on={!!p.open} onChange={(v) => updateProfile((x) => ({ ...x, open: v }))} />
      </div>
      <div className="setting-row" style={{ marginBottom: 10 }}>
        <label>
          {t('Historial de partidas público')}
          <small>
            {p.historyPublic
              ? t('Quien abra tu ficha puede ver tus últimas partidas')
              : t('Tus partidas solo las ves tú en tu ficha')}
          </small>
        </label>
        <Switch label={t('Historial de partidas público')} on={!!p.historyPublic} onChange={(v) => updateProfile((x) => ({ ...x, historyPublic: v }))} />
      </div>
      <label className="pp-label" htmlFor="pp-bio">
        {t('Sobre mí')}
        <small className="muted">{bio.length}/140</small>
      </label>
      <textarea
        id="pp-bio"
        value={bio}
        maxLength={140}
        rows={2}
        placeholder={t('Ej.: Siempre me quedo con La Peste 🪰 ¡Juguemos!')}
        onChange={(e) => updateProfile((x) => ({ ...x, bio: e.target.value.replace(/[\r\n]+/g, ' ').slice(0, 140) }))}
      />
      <div className="pp-label">{t('Calcetín favorito')}</div>
      {/* se elige con la estrella de la Calcepedia */}
      <Link className="fav-current" href="/ranking?tab=calcepedia">
        {p.fav ? (
          <CardFace kind={p.fav} style={{ ['--card-w' as string]: '48px' }} />
        ) : (
          <span className="none">☆</span>
        )}
        <span>
          <b>{p.fav ? t(getSock(p.fav).name) : t('Ninguno')}</b>
          <small className="muted">{ico(t('Elígelo en la Calcepedia con la estrella ⭐'))}</small>
        </span>
      </Link>
      <div className="pp-label">{t('Logro favorito')}</div>
      {/* se elige en un reto ya cobrado */}
      <Link className="fav-current" href="/ranking?tab=retos">
        <span className={`none ${goal ? 'goal' : ''}`}>{ico(goal ? goal.icon : '☆')}</span>
        <span>
          <b>{goal ? `${t(goal.name)} ${ROMAN[goal.tier]}` : t('Ninguno')}</b>
          <small className="muted">{t('Elígelo en Retos: abre uno que ya cobraste y toca «Mostrar en mi tarjeta»')}</small>
        </span>
      </Link>
      <div className="row" style={{ marginTop: 12 }}>
        <button
          type="button"
          className="btn ghost"
          onClick={() =>
            openProfile({
              name: p.name,
              avatar: avatarEmoji(p),
              frame: equippedKey(p, 'frame'),
              back: equippedKey(p, 'back'),
              peste: equippedKey(p, 'peste'),
              account: auth.user?.id ?? null,
              you: true,
            })
          }
        >
          <Icon name="spectate" /> {t('Ver cómo me ven')}
        </button>
        {!auth.user && <small className="muted">{t('Inicia sesión para que los demás vean tu perfil y puedan agregarte')}</small>}
      </div>
    </div>
  );
}

function AccountPanel({ t }: { t: T }) {
  const auth = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  // desde la portada: /cuenta?modo=crear abre en «Crear cuenta», ?modo=entrar en «Iniciar sesión»,
  // y en los dos casos baja directo al formulario (en el celular queda debajo del perfil)
  const ready = auth.ready && !auth.user;
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get('modo');
    if (m === 'crear') setMode('up');
    if ((m === 'crear' || m === 'entrar') && ready) document.getElementById('cuenta-acceso')?.scrollIntoView({ block: 'start' });
  }, [ready]);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; good?: boolean } | null>(null);
  const [resetMode, setResetMode] = useState(false);
  const google = useGoogleEnabled();

  useEffect(() => {
    setResetMode(new URLSearchParams(window.location.search).has('reset'));
  }, []);

  const run = async (fn: () => Promise<{ error: string | null; needsConfirm?: boolean }>, ok?: string) => {
    setBusy(true);
    setMsg(null);
    const r = await fn();
    setBusy(false);
    if (r.error) {
      sfx.nope();
      setMsg({ text: authError(t, r.error) });
    } else if (ok) {
      sfx.pair();
      setMsg({ text: ok, good: true });
    }
    return r;
  };

  if (!authEnabled) {
    return (
      <div className="panel" style={{ marginTop: 16 }}>
        <h2>{ico(t('🔐 Cuenta'))}</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          <Rich text={t('Ahora juegas como **invitado**: tu progreso se guarda en este navegador. Las cuentas llegan muy pronto')} />
        </p>
        <GuestReset t={t} />
      </div>
    );
  }

  if (auth.user) {
    return (
      <div className="panel" style={{ marginTop: 16 }}>
        <h2>{ico(t('🔐 Cuenta'))}</h2>
        <p style={{ marginTop: 0 }}>
          <span className="tag mint"><Icon name="pelusa" /> {t('Conectado')}</span> <b>{auth.user.email}</b>
        </p>
        <p className="muted">{auth.syncing ? t('Sincronizando tu progreso…') : t('Tu nivel, pelusas y cosméticos se guardan en tu cuenta y te siguen a cualquier dispositivo')}</p>
        {resetMode && (
          <form
            className="auth-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await run(() => updatePassword(pass), t('Contraseña actualizada'));
              if (!r.error) setResetMode(false);
            }}
          >
            <label>
              {t('Nueva contraseña')}
              <input type="password" minLength={6} required value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" />
            </label>
            <button className="btn" disabled={busy}>
              {t('Guardar contraseña')}
            </button>
          </form>
        )}
        {msg && <div className={`hint ${msg.good ? 'go' : 'alert'}`}>{msg.text}</div>}
        {auth.error && <div className="hint alert">{t('No se pudo sincronizar: {e}', { e: auth.error })}</div>}
        <div className="row">
          <button className="btn ghost" onClick={() => signOut()}>
            {t('Cerrar sesión')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="panel" id="cuenta-acceso" style={{ marginTop: 16, scrollMarginTop: 80 }}>
      <h2>{ico(t('🔐 Guarda tu progreso'))}</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        {t('Crea tu cuenta gratis para guardar tu nivel, pelusas y cosméticos en la nube y usarlos en todos tus dispositivos. Tu progreso de invitado se pasa a la cuenta')}
      </p>
      <div className="seg" style={{ marginBottom: 12 }}>
        <button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>
          {t('Iniciar sesión')}
        </button>
        <button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>
          {t('Crear cuenta')}
        </button>
      </div>
      <form
        className="auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (mode === 'in') await run(() => signIn(email.trim(), pass));
          else {
            const r = await run(() => signUp(email.trim(), pass, name.trim() || (document.querySelector<HTMLInputElement>('.profile-card input')?.value ?? '')));
            if (!r.error && r.needsConfirm) setMsg({ text: t('¡Listo! Revisa tu correo y confirma la cuenta para entrar'), good: true });
          }
        }}
      >
        {mode === 'up' && (
          <label>
            {t('Nombre en la mesa')}
            <input value={name} maxLength={16} onChange={(e) => setName(e.target.value)} placeholder={t('Opcional')} autoComplete="nickname" />
          </label>
        )}
        <label>
          {t('Correo')}
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>
          {t('Contraseña')}
          <input
            type="password"
            required
            minLength={6}
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
          />
        </label>
        <button className="btn big" disabled={busy}>
          {busy ? t('Un momento…') : mode === 'in' ? t('Iniciar sesión') : t('Crear cuenta')}
        </button>
      </form>
      {google && (
        <>
          <div className="auth-or">
            <span>{t('o')}</span>
          </div>
          <button className="btn ghost block google-btn" disabled={busy} onClick={() => run(() => signInWithGoogle())}>
            <GoogleG /> {t('Continuar con Google')}
          </button>
        </>
      )}
      {mode === 'in' && (
        <p style={{ marginBottom: 0 }}>
          <button
            type="button"
            className="linkish"
            onClick={() => {
              if (!email.trim()) return setMsg({ text: t('Escribe tu correo arriba y vuelve a pulsar') });
              void run(() => sendReset(email.trim()), t('Te enviamos un correo para cambiar la contraseña'));
            }}
          >
            {t('¿Olvidaste tu contraseña?')}
          </button>
        </p>
      )}
      {msg && (
        <div className={`hint ${msg.good ? 'go' : 'alert'}`} style={{ marginTop: 12 }}>
          {msg.text}
        </div>
      )}
      <hr className="soft" />
      <GuestReset t={t} />
    </div>
  );
}

function GuestReset({ t }: { t: T }) {
  return (
    <div className="row">
      <button
        className="btn coral small"
        onClick={() => {
          void askConfirm(t('¿Borrar tu progreso de invitado en este navegador? No se puede deshacer'), { yes: t('Borrar progreso'), danger: true }).then(
            (ok) => ok && resetProfile(),
          );
        }}
      >
        {t('Borrar progreso')}
      </button>
    </div>
  );
}

function authError(t: T, e: string) {
  if (/invalid login credentials/i.test(e)) return t('Correo o contraseña incorrectos');
  if (/email not confirmed/i.test(e)) return t('Confirma tu correo antes de entrar (revisa tu bandeja de entrada)');
  if (/already registered|already exists/i.test(e)) return t('Ese correo ya tiene cuenta. Prueba a entrar');
  if (/password/i.test(e) && /6/.test(e)) return t('La contraseña debe tener al menos 6 caracteres');
  if (/rate limit|too many/i.test(e)) return t('Demasiados intentos. Espera un momento');
  if (/provider is not enabled/i.test(e)) return t('El acceso con Google aún no está activado');
  return e;
}

/** Muestra «Continuar con Google» solo si el proveedor está activado en Supabase. */
function useGoogleEnabled() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!authEnabled) return;
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } })
      .then((r) => r.json())
      .then((j) => setOn(!!j?.external?.google))
      .catch(() => {});
  }, []);
  return on;
}

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="panel center stat" style={{ padding: 12, boxShadow: 'none' }}>
      <div style={{ fontFamily: 'var(--font-title)', fontSize: '1.5rem' }}>{value}</div>
      <div className="muted" style={{ fontSize: '0.85rem', fontWeight: 800 }}>
        {label}
      </div>
    </div>
  );
}
