import { getSock, PESTE_ID } from '@pp/engine';
import { tr } from '@/lib/i18n';

// Dibujos ilustrados (public/art). Se generan con art-src/slice.py a partir de las hojas 4x4.

/** Filtros para los estilos de La Peste que se compran en la tienda. */
const PESTE_SKIN_FILTER: Record<string, string> = {
  radiactiva: 'hue-rotate(35deg) saturate(2.6) brightness(1.12)',
  zombi: 'hue-rotate(200deg) saturate(1.5)',
};

export function Sock({ kind, skin = 'clasica', size }: { kind: string; skin?: string; size?: number }) {
  const s = getSock(kind);
  const filter = kind === PESTE_ID ? PESTE_SKIN_FILTER[skin] : undefined;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="sock"
      src={`/art/socks/${s.id}.webp`}
      alt={tr(s.name)}
      width={size}
      draggable={false}
      decoding="async"
      style={filter ? { filter } : undefined}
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
      decoding="async"
    />
  );
}
