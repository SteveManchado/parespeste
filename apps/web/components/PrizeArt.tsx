'use client';

import { PESTE_ID } from '@pp/engine';
import { Avatar, CardBack, CardFace } from '@/components/bits';
import { FxBack } from '@/components/BackFx';
import { CATEGORY_ICON, getItem, titleText, type Item } from '@/lib/cosmetics';
import { avatarEmoji, type Profile } from '@/lib/profile';
import { ico } from '@/lib/icons';
import type { T } from '@/lib/i18n';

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
      return <span className="prize-emoji">{ico(CATEGORY_ICON[item.category])}</span>;
  }
}

