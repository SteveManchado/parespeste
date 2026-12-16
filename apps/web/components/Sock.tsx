import { getSock, PESTE_ID } from '@pp/engine';
import { useT } from '@/lib/i18n';
import { PESTE_ART } from '@/lib/art';
import { SPECIAL_ART } from '@/lib/calcepedia';

// Dibujos ilustrados (public/art). Se generan con art-src/slice.py a partir de las hojas 4x4.

export function Sock({ kind, skin = 'clasica', size, special }: { kind: string; skin?: string; size?: number; special?: boolean }) {
  const t = useT(); // con el hook (no tr) el texto coincide con el del servidor al hidratar
  const s = getSock(kind);
  const src =
    kind === PESTE_ID && PESTE_ART.has(skin)
      ? `/art/peste/${skin}.webp`
      : special && SPECIAL_ART.has(s.id)
        ? `/art/socks-especial/${s.id}.webp` // la versión especial tiene dibujo propio (bordado dorado)
        : `/art/socks/${s.id}.webp`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="sock"
      src={src}
      alt={t(s.name)}
      width={size}
      draggable={false}
    />
  );
}

export function sockName(kind: string) {
  return getSock(kind).name;
}

export type ArtName =
  | 'fly-happy' | 'fly-laugh' | 'fly-sad' | 'fly-sleep'
  | 'washer' | 'drawer' | 'basket' | 'back'
  | 'trophy' | 'gift' | 'fluff' | 'medal'
  | 'stink' | 'bubbles' | 'clothesline' | 'emblem';

/** Ilustración de la interfaz (mascota, lavadora, cajón, trofeo…). */
export function Art({ name, size, className = '', alt = '' }: { name: ArtName; size?: number; className?: string; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`art ${className}`}
      src={`/art/ui/${name}.webp`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={size}
      draggable={false}
    />
  );
}
