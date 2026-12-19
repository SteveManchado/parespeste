// Iconos ilustrados (public/art/icons) en lugar de los emojis del sistema.
// Los textos traducidos siguen llevando el emoji: al pintarlos, `ico()` lo cambia por el dibujo.
// Así las traducciones no cambian y los textos fuera de React (títulos, avisos) siguen funcionando.
import { Fragment, type ReactNode } from 'react';

export type IconName =
  | 'play' | 'friends' | 'shop' | 'profile' | 'settings' | 'rules' | 'tutorial' | 'day' | 'night' | 'language'
  | 'close' | 'check' | 'plus' | 'search' | 'link' | 'copy'
  | 'pelusa' | 'premium' | 'star' | 'sparkles' | 'gold' | 'silver' | 'bronze' | 'trophy' | 'crown' | 'gift'
  | 'lock' | 'unlock' | 'level' | 'tryon' | 'mirror' | 'cookie'
  | 'leave' | 'seat' | 'bot' | 'spectate' | 'chat' | 'invite' | 'bell' | 'muted' | 'sound' | 'mic' | 'narrator'
  | 'stream' | 'signal' | 'bug' | 'warning' | 'edit'
  | 'steal' | 'take' | 'discard' | 'dice' | 'shuffle' | 'rematch' | 'waiting' | 'timer' | 'pause' | 'hurry'
  | 'target' | 'fairplay' | 'rotate' | 'stink' | 'sock' | 'basket'
  | 'fly' | 'popcorn' | 'victim' | 'party' | 'bubbles' | 'hide' | 'react' | 'wave' | 'heart'
  | 'arrow-left' | 'arrow-right' | 'chevron-down' | 'back' | 'more'
  | 'flag-es' | 'flag-en' | 'flag-pt' | 'flag-fr' | 'flag-it' | 'flag-de' | 'arcade' | 'stop' | 'point' | 'frame' | 'picture'
  | 'lay-fila' | 'lay-abanico' | 'lay-escalera' | 'lay-circulo' | 'lay-monton' | 'lay-desorden' | 'lay-libre';

/** Emoji (sin el selector de variación U+FE0F) → icono. Los que no están aquí se quedan como emoji. */
export const EMOJI_ICON: Record<string, IconName> = {
  '🎮': 'play', '👥': 'friends', '🛍': 'shop', '🪪': 'profile', '⚙': 'settings', '📖': 'rules', '📜': 'rules',
  '🎓': 'tutorial', '☀': 'day', '🌙': 'night', '🌍': 'language', '🌐': 'language',
  '➕': 'plus', '🔎': 'search', '🔍': 'search', '🔗': 'link', '📋': 'copy',
  '☁': 'pelusa', '💎': 'premium', '⭐': 'star', '✨': 'sparkles', '🥇': 'gold', '🥈': 'silver', '🥉': 'bronze',
  '🏆': 'trophy', '👑': 'crown', '🎁': 'gift', '🔒': 'lock', '🔐': 'unlock', '🔓': 'unlock', '👕': 'tryon',
  '🪞': 'mirror', '🍪': 'cookie',
  '🚪': 'leave', '🪑': 'seat', '🤖': 'bot', '👁': 'spectate', '💬': 'chat', '✉': 'invite', '📨': 'invite',
  '🔔': 'bell', '🔇': 'muted', '🔊': 'sound', '🎙': 'mic', '📻': 'narrator', '🎥': 'stream', '📶': 'signal',
  '🐞': 'bug', '⚠': 'warning', '✏': 'edit',
  '🎣': 'steal', '✋': 'take', '🫳': 'discard', '🖐': 'take', '🎲': 'dice', '🔀': 'shuffle', '🔁': 'rematch', '🔄': 'rematch',
  '⏳': 'waiting', '⏱': 'timer', '⏸': 'pause', '⏰': 'hurry', '🎯': 'target', '🤝': 'fairplay', '📱': 'rotate',
  '💨': 'stink', '🧦': 'sock', '🧺': 'basket',
  '✓': 'check', '✔': 'check', '✅': 'check', '✕': 'close', '✖': 'close', '❌': 'close', '👀': 'spectate',
  '🤢': 'stink', '☕': 'waiting', '🗣': 'mic', '🤐': 'muted', '🛠': 'settings', '↺': 'rematch', '💫': 'sparkles',
  '🪰': 'fly', '🍿': 'popcorn', '😬': 'victim', '😱': 'victim', '🎉': 'party', '🥳': 'party', '🫧': 'bubbles',
  '🙈': 'hide', '👋': 'wave', '❤': 'heart', '💖': 'heart', '💚': 'heart', '↩': 'back', '👉': 'point',
  '🇪🇸': 'flag-es', '🇬🇧': 'flag-en', '🇧🇷': 'flag-pt', '🇫🇷': 'flag-fr', '🇮🇹': 'flag-it', '🇩🇪': 'flag-de',
  '🕹': 'arcade', '📣': 'invite', '⏹': 'stop', '🖼': 'picture', '⭕': 'frame',
};

const EMOJI_RE = new RegExp(`(${Object.keys(EMOJI_ICON).join('|')})\uFE0F?`, 'gu');

/** Icono ilustrado. Por defecto se alinea con el texto (1.25em); `size` lo fija en píxeles. */
export function Icon({ name, size, className, label }: { name: IconName; size?: number; className?: string; label?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/art/icons/${name}.webp`}
      className={`ico ${className ?? ''}`}
      style={size ? { width: size, height: size } : undefined}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      draggable={false}
    />
  );
}

/** Icono que corresponde a un emoji, o null si ese emoji no tiene dibujo. */
export const iconFor = (emoji: string): IconName | null => EMOJI_ICON[emoji.replace(/\uFE0F/g, '')] ?? null;

/** Pinta un texto cambiando los emojis conocidos por su icono (el resto del texto queda igual). */
export function ico(text: string | number | null | undefined): ReactNode {
  if (typeof text !== 'string' || !text) return text;
  // test() con la bandera g mueve lastIndex, y matchAll empieza desde ahí: hay que volver a 0
  // o el primer emoji (casi siempre al principio del texto) se queda sin cambiar
  EMOJI_RE.lastIndex = 0;
  const has = EMOJI_RE.test(text);
  EMOJI_RE.lastIndex = 0;
  if (!has) return text;
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(EMOJI_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push(<Fragment key={k++}>{text.slice(last, i)}</Fragment>);
    out.push(<Icon key={k++} name={EMOJI_ICON[m[1]]} />);
    last = i + m[0].length;
  }
  if (last < text.length) out.push(<Fragment key={k++}>{text.slice(last)}</Fragment>);
  return <>{out}</>;
}
