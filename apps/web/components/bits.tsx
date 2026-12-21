'use client';

import Link from 'next/link';
import { BugReportButton } from './BugReport';
import { ADS_ON, ADSENSE_CLIENT, SITE_URL } from '@/lib/config';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { flipOrientation, useTouchDevice } from '@/lib/orientation';
import { getSock, PESTE_ID } from '@pp/engine';
import { SOCK_TINT } from '@/lib/sockTint';
import { FRAME_ART, REACTION_ART, avatarArt, backKey, backStyle } from '@/lib/art';
import { Sock, sockName } from './Sock';
import { avatarEmoji, levelOf, useProfile } from '@/lib/profile';
import { setSettings, useSettings } from '@/lib/settings';
import { LANGS, useLang, useT, type Lang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { incomingCount, unreadTotal, useSocial } from '@/lib/social';
import { readyCount } from '@/lib/challenges';

import { Icon, ico, iconFor } from '@/lib/icons';
export function Avatar({ emoji, frame = 'none', size = 48 }: { emoji: string; frame?: string; size?: number }) {
  const art = avatarArt(emoji);
  const framed = FRAME_ART.has(frame);
  return (
    <div className={`avatar f-${frame} ${art ? 'has-art' : ''} ${framed ? 'has-frame' : ''}`} style={{ ['--size' as string]: `${size}px` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {art ? <img className="avatar-img" src={`/art/avatars/${art}.webp`} alt="" draggable={false} /> : emoji.startsWith('@') ? '🧦' : emoji}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {framed && <img className={`frame-img fr-${frame}`} src={`/art/frames/${frame}.webp`} alt="" draggable={false} />}
    </div>
  );
}

/** Invitar a alguien nuevo al juego: abre el menú de compartir del móvil o copia el enlace. */
export function ShareSite({ className = 'btn ghost small' }: { className?: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = SITE_URL;
    const text = t('Juega ParesPeste conmigo: junta pares de calcetines y que nadie te deje La Peste');
    try {
      if (navigator.share) await navigator.share({ title: 'ParesPeste', text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* cancelado o sin permiso */
    }
  };
  return (
    <button type="button" className={className} onClick={share}>
      {ico(copied ? `✓ ${t('¡Enlace copiado!')}` : t('📣 Invita a alguien nuevo'))}
    </button>
  );
}

/** Avatar pequeño en línea (p. ej. en el chat). */
export function AvatarInline({ emoji }: { emoji: string }) {
  const art = avatarArt(emoji);
  // eslint-disable-next-line @next/next/no-img-element
  return art ? <img className="avatar-inline" src={`/art/avatars/${art}.webp`} alt="" draggable={false} /> : <>{ico(emoji.startsWith('@') ? '🧦' : emoji)}</>;
}

/** Reacción ilustrada (o el emoji si no tiene dibujo). */
export function Emote({ e, size }: { e: string; size?: number }) {
  const art = REACTION_ART[e];
  // eslint-disable-next-line @next/next/no-img-element
  if (art) return <img className="emote-img" src={`/art/reactions/${art}.webp`} alt={e} width={size} height={size} draggable={false} />;
  const icon = iconFor(e);
  return icon ? <Icon name={icon} size={size} className="emote-img" /> : <>{e}</>;
}

export function CardFace({
  kind,
  skin,
  lock = false,
  special,
  className = '',
  onClick,
  ...rest
}: {
  kind: string;
  skin?: string;
  /** versión especial (brillante). Sin indicarlo: la que tengas desbloqueada en tu Calcepedia */
  special?: boolean;
  /** muestra la ✕ roja: esta carta no se puede guardar ni descartar */
  lock?: boolean;
  className?: string;
  onClick?: () => void;
  ref?: React.Ref<HTMLDivElement>;
} & React.HTMLAttributes<HTMLDivElement>) {
  const settings = useSettings();
  const t = useT();
  const profile = useProfile();
  const peste = kind === PESTE_ID;
  const shiny = !peste && (special ?? !!profile?.specials?.includes(kind));
  const s = getSock(kind);
  const { style, children, ...other } = rest;
  return (
    <div
      className={`card face ${peste ? `peste-card skin-${skin}` : ''} ${shiny ? 'special' : ''} ${className}`}
      onClick={onClick}
      data-kind={kind}
      style={{ ['--sock' as string]: SOCK_TINT[kind] ?? s.base, ...style }}
      {...other}
    >
      <Sock kind={kind} skin={skin} special={shiny} />
      {peste && lock && (
        <span className="peste-lock" title={t('La Peste no se puede guardar: pásasela a alguien')} aria-label={t('La Peste no se puede guardar: pásasela a alguien')}>
          ✕
        </span>
      )}
      {settings.showNames && <span className="label">{t(sockName(kind))}</span>}
      {children}
    </div>
  );
}

export function CardBack({
  back = 'cesto',
  className = '',
  style,
  ...rest
}: { back?: string; className?: string; ref?: React.Ref<HTMLDivElement> } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`card back back-${backKey(back)} ${className}`} style={{ ...backStyle(back), ...style }} {...rest} />;
}

export function Logo({ small }: { small?: boolean }) {
  // logo dibujado (art-src/brand.py): una versión para el modo día y otra para el modo noche
  return (
    <Link href="/" className="logo" aria-label="ParesPeste" style={small ? { fontSize: '1.2rem' } : undefined}>
      <img className="logo-img logo-day" src="/brand/logo.webp" alt="ParesPeste" width={718} height={160} draggable={false} />
      <img className="logo-img logo-night" src="/brand/logo-night.webp" alt="" width={681} height={160} draggable={false} />
      <img className="logo-img logo-mark" src="/brand/symbol.webp" alt="" width={203} height={256} draggable={false} />
    </Link>
  );
}

const NAV = [
  { href: '/', label: 'Jugar', icon: '🎮' },
  { href: '/amigos', label: 'Amigos', icon: '👥' },
  { href: '/tienda', label: 'Tienda', icon: '🛍️' },
  { href: '/ranking', label: 'Ranking', icon: '🏆' },
  { href: '/cuenta', label: 'Perfil', icon: '🧦' },
  { href: '/ajustes', label: 'Ajustes', icon: '⚙️' },
  // en el celular no cabe abajo: las reglas siguen en el pie de página y en el tutorial
  { href: '/reglas', label: 'Reglas', icon: '📖', top: true },
];

/** Botón día/noche: alterna el tema (y recuerda la elección). */
export function ThemeToggle({ row = false }: { row?: boolean }) {
  const t = useT();
  return (
    <button
      type="button"
      className={row ? 'pop-row theme-btn' : 'icon-btn theme-btn'}
      title={row ? undefined : t('Día / noche')}
      aria-label={row ? undefined : t('Día / noche')}
      onClick={() => setSettings({ theme: document.documentElement.dataset.theme === 'night' ? 'day' : 'night' })}
    >
      <span className="sun"><Icon name="day" /></span>
      <span className="moon"><Icon name="night" /></span>
      {row && <span className="pop-lbl">{t('Día / noche')}</span>}
    </button>
  );
}

/**
 * Menú que se abre desde un botón: en lugar de filas de botones que se deslizan.
 * `place` dice hacia dónde se abre; con `sheet`, en el celular en vertical sale como hoja desde abajo.
 * Se cierra al tocar fuera o con Escape; `children` recibe `close` para cerrarlo desde dentro.
 */
export function PopMenu({
  label,
  icon,
  showLabel = false,
  place = 'down',
  sheet = false,
  hot = false,
  className = '',
  children,
}: {
  label: string;
  icon: ReactNode;
  showLabel?: boolean;
  place?: 'up' | 'down';
  sheet?: boolean;
  hot?: boolean;
  className?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!box.current?.contains(n) && !panel.current?.contains(n)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  // el panel va fijo en la pantalla (así ninguna caja con overflow lo recorta), pegado a su botón
  const btn = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const place1 = () => {
      const r = btn.current!.getBoundingClientRect();
      const W = window.innerWidth;
      const H = window.innerHeight;
      const side: CSSProperties = r.left + r.width / 2 > W / 2 ? { right: Math.max(8, W - r.right) } : { left: Math.max(8, r.left) };
      // si hacia donde pide no cabe (el celular en horizontal, con el botón abajo) y al otro lado hay más sitio, se da la vuelta
      const above = r.top - 16;
      const below = H - r.bottom - 16;
      const up = place === 'up' ? !(above < 240 && below > above) : below < 240 && above > below;
      setPos(
        up
          ? { ...side, bottom: H - r.top + 8, maxHeight: r.top - 16 }
          : { ...side, top: r.bottom + 8, maxHeight: H - r.bottom - 16 },
      );
    };
    place1();
    window.addEventListener('resize', place1);
    return () => window.removeEventListener('resize', place1);
  }, [open, place]);
  const close = () => setOpen(false);
  return (
    <div ref={box} className={`pop-menu ${place} ${sheet ? 'as-sheet' : ''} ${open ? 'open' : ''} ${className}`}>
      <button
        ref={btn}
        type="button"
        className={`pop-btn ${showLabel ? 'btn small' : 'icon-btn'} ${hot ? 'hot' : ''}`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={label}
        title={showLabel ? undefined : label}
        onClick={() => setOpen((o) => !o)}
      >
        {icon}
        {showLabel && <span className="pop-btn-lbl">{label}</span>}
      </button>
      {/* el panel se pinta en <body>: si el botón está dentro de algo movido con transform
          (las sillas del lobby), «fixed» se mediría desde esa caja y no desde la pantalla */}
      {open &&
        createPortal(
          <div className={`pop-menu pop-layer ${sheet ? 'as-sheet' : ''} open`}>
            {sheet && <div className="pop-backdrop" onClick={close} aria-hidden />}
            <div ref={panel} className="pop-panel" role="menu" style={pos}>
              {children(close)}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/**
 * Botón para girar la pantalla (solo en celulares y tabletas). Si el navegador no deja girarla
 * (iPhone, por ejemplo), pide girar el teléfono a mano.
 */
export function RotateButton({ onFail, row = false }: { onFail?: (msg: string) => void; row?: boolean }) {
  const t = useT();
  const touch = useTouchDevice();
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!hint) return;
    const id = setTimeout(() => setHint(false), 4500);
    return () => clearTimeout(id);
  }, [hint]);
  if (!touch) return null;
  const msg = t('📱 Este navegador no deja girar la pantalla: gira tu teléfono (y quita el bloqueo de rotación)');
  const rotate = async () => {
    if (await flipOrientation()) return;
    if (onFail) onFail(msg);
    else setHint(true);
  };
  return (
    <>
      <button
        type="button"
        className={row ? 'pop-row rotate-btn' : 'icon-btn rotate-btn'}
        title={row ? undefined : t('Girar pantalla')}
        aria-label={row ? undefined : t('Girar pantalla')}
        onClick={rotate}
      >
        <Icon name="rotate" />
        {row && <span className="pop-lbl">{t('Girar pantalla')}</span>}
      </button>
      {hint && (
        <div className="toasts" aria-live="polite">
          <div className="toast">{ico(msg)}</div>
        </div>
      )}
    </>
  );
}

/** Selector de idioma compacto. */
export function LangPicker() {
  const t = useT();
  const cur = useLang();
  return (
    // la bandera va de fondo: las banderas emoji no existen en Windows (salen letras) y un <option> no admite imágenes
    <select
      className="lang-pick"
      aria-label={t('Idioma')}
      value={cur}
      style={{ backgroundImage: `url(/art/icons/flag-${cur}.webp)` }}
      onChange={(e) => setSettings({ lang: e.target.value as Lang })}
    >
      {LANGS.map((l) => (
        <option key={l.id} value={l.id}>
          {l.id.toUpperCase()}
        </option>
      ))}
    </select>
  );
}

export function TopNav() {
  const path = usePathname();
  const profile = useProfile();
  const auth = useAuth();
  const t = useT();
  const lvl = profile ? levelOf(profile.xp).level : 1;
  const social = useSocial();
  // solicitudes nuevas y mensajes sin leer
  const pending = auth.user ? incomingCount(social) + unreadTotal(social) : 0;
  // retos cumplidos que faltan por reclamar
  const prizes = readyCount(profile) + (profile?.calceNew?.length ?? 0);
  const badge = (href: string) =>
    href === '/amigos' && pending > 0 ? (
      <b className="nav-badge">{pending > 9 ? '9+' : pending}</b>
    ) : href === '/ranking' && prizes > 0 ? (
      <b className="nav-badge">{prizes > 9 ? '9+' : prizes}</b>
    ) : null;
  return (
    <>
      <header className="topnav">
        <Logo />
        <nav>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={path === n.href ? 'on' : ''}>
              {t(n.label)}
              {badge(n.href)}
            </Link>
          ))}
        </nav>
        <div className="topnav-tools">
          <LangPicker />
          <ThemeToggle />
          <RotateButton />
          <Link href="/cuenta" className="chip-profile" title={t('Tu perfil')}>
            <Avatar emoji={avatarEmoji(profile)} frame={profile?.equipped.frame.split(':')[1]} size={32} />
            <span className="chip-name">{profile?.name ?? '…'}</span>
            <span className="tag butter">{t('Nv {n}', { n: lvl })}</span>
            {auth.user && <span className="chip-cloud" title={t('Progreso guardado en tu cuenta')}><Icon name="pelusa" /></span>}
          </Link>
        </div>
      </header>
      <nav className="bottomnav">
        {NAV.filter((n) => !n.top).map((n) => (
          <Link key={n.href} href={n.href} className={path === n.href ? 'on' : ''}>
            <span>{ico(n.icon)}</span>
            {t(n.label)}
            {badge(n.href)}
          </Link>
        ))}
      </nav>
    </>
  );
}

/** Abre de nuevo el aviso de consentimiento de Google (solo aparece donde aplica, p. ej. Europa). */
export function openConsent() {
  type FC = { callbackQueue?: unknown[]; showRevocationMessage?: () => void };
  const w = window as unknown as { googlefc?: FC };
  w.googlefc = w.googlefc || {};
  w.googlefc.callbackQueue = w.googlefc.callbackQueue || [];
  w.googlefc.callbackQueue.push(() => w.googlefc?.showRevocationMessage?.());
}

export function ConsentLink({ className }: { className?: string }) {
  const t = useT();
  if (!ADSENSE_CLIENT) return null;
  return (
    <button type="button" className={className ?? 'link-btn'} onClick={openConsent}>
      {ico(t('🍪 Privacidad y cookies'))}
    </button>
  );
}

export function Footer() {
  const t = useT();
  return (
    <footer className="footer">
      <span>© {new Date().getFullYear()} ParesPeste</span>
      <Link href="/reglas">{t('Cómo jugar')}</Link>
      <Link href="/ideas">{t('Ideas')}</Link>
      <Link href="/privacidad">{t('Privacidad')}</Link>
      <Link href="/terminos">{t('Términos')}</Link>
      <Link href="/reembolsos">{t('Reembolsos')}</Link>
      <Link href="/contacto">{t('Contacto')}</Link>
      <ConsentLink />
      <BugReportButton className="link-btn" />
    </footer>
  );
}

/** Espacio publicitario. Sin AdSense configurado muestra un recuadro (o nada en producción). */
export function AdSlot({ slot, variant = 'banner' }: { slot?: string; variant?: 'banner' | 'rail' }) {
  const client = ADSENSE_CLIENT;
  // con los anuncios apagados no queda ni el recuadro de prueba
  const showPlaceholder = ADS_ON && process.env.NEXT_PUBLIC_SHOW_AD_PLACEHOLDERS === '1';
  const ref = useRef<HTMLModElement>(null);
  const t = useT();
  useEffect(() => {
    if (!client || !slot || !ref.current) return;
    try {
      ((window as unknown as { adsbygoogle: unknown[] }).adsbygoogle ||= []).push({});
    } catch {
      /* bloqueador de anuncios */
    }
  }, [client, slot]);

  if (!client || !slot) {
    if (!showPlaceholder) return null;
    return (
      <div className={`ad-slot ${variant}`}>
        <div className="ad-placeholder">{t('Espacio publicitario')} · {variant === 'rail' ? '300×250' : t('728×90 / adaptable')}</div>
      </div>
    );
  }
  return (
    <div className={`ad-slot ${variant}`}>
      <ins
        ref={ref}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format={variant === 'rail' ? 'rectangle' : 'auto'}
        data-full-width-responsive="true"
      />
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  // el lector de pantalla no lee el emoji del texto («📻 Radio» → «Radio»)
  return <button type="button" aria-label={label.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim()} aria-pressed={on} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

export function Seg<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
  format,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
  format?: (v: T) => string;
}) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={String(o)} type="button" className={o === value ? 'on' : ''} disabled={disabled} onClick={() => onChange(o)}>
          {format ? ico(format(o)) : String(o)}
        </button>
      ))}
    </div>
  );
}
