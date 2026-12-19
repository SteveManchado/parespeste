'use client';

import { PESTE_ID } from '@pp/engine';
import { Avatar, CardBack, CardFace } from '@/components/bits';
import { FxBack } from '@/components/BackFx';
import { CATEGORY_ICON, getItem, titleText, type Category, type Item } from '@/lib/cosmetics';
import { avatarEmoji, type Profile } from '@/lib/profile';
import { ico } from '@/lib/icons';
import type { T } from '@/lib/i18n';

/** Icono de cada categoría con el arte del juego (no el emoji del sistema). Avatares, dorsos y
 *  reacciones usan un ejemplo de su categoría; los títulos, el carné. */
export function CategoryIcon({ c }: { c: Category }) {
  const src: Partial<Record<Category, string>> = {
    avatar: '/art/avatars/cat.webp',
    back: '/art/backs/cesto.webp',
    frame: '/art/icons/frame.webp',
    emotes: '/art/reactions/laugh.webp',
    fondo: '/art/icons/picture.webp',
    titulo: '/art/icons/profile.webp',
  };
  // eslint-disable-next-line @next/next/no-img-element
  return src[c] ? <img className={`ico cat-ico cat-${c}`} src={src[c]} alt="" aria-hidden draggable={false} /> : <>{ico(CATEGORY_ICON[c])}</>;
}

/** Cómo se ve un cosmético de premio (para el detalle del reto). */
export function ItemArt({ item, profile, t }: { item: Item; profile: Profile | null; t: T }) {
  const me = avatarEmoji(profile);
  const back = getItem(profile?.equipped.back ?? 'back:cesto')?.key ?? 'cesto';
  switch (item.category) {
    case 'avatar':
      return <Avatar emoji={item.emoji ?? '🧦'} size={64} />;
    case 'frame':
      return <Avatar emoji={me} frame={item.key} size={64} />;
    case 'back':
      return <CardBack back={item.key} style={{ ['--card-w' as string]: '62px' }} />;
    case 'efecto':
      return <FxBack back={back} fx={item.key} width="62px" />;
    case 'peste':
      return <CardFace kind={PESTE_ID} skin={item.key} style={{ ['--card-w' as string]: '62px' }} />;
    case 'fondo':
      return <span className={`fondo-swatch prize-fondo fondo-${item.key}`} />;
    case 'titulo':
      return <span className="title-chip">{t(titleText(item.id) ?? item.name)}</span>;
    default:
      return (
        <span className="prize-emoji">
          <CategoryIcon c={item.category} />
        </span>
      );
  }
}

