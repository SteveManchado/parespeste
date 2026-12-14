// Qué ilustración (public/art) corresponde a cada emoji de avatar o reacción.
import type React from 'react';
import { AVATARS, BACKS, FRAMES, PESTES } from './artManifest';

// Se guardan como emoji para que el servidor y los jugadores sin la web nueva sigan funcionando.

export const AVATAR_ART: Record<string, string> = {
  '🧦': 'sock', '🐱': 'cat', '🐶': 'dog', '🦊': 'fox', '🐸': 'frog', '🐼': 'panda', '🐵': 'monkey', '🦝': 'raccoon',
  '🐻': 'bear', '🐰': 'bunny', '🐨': 'koala', '🐷': 'pig', '🤖': 'robot', '👽': 'alien', '🦄': 'unicorn', '🐲': 'dragon',
  '🥷': 'ninja', '🦨': 'skunk', '🦩': 'flamingo', '🐙': 'octopus', '🦉': 'owl', '🐧': 'penguin', '🐹': 'hamster',
  '🐢': 'turtle', '🦥': 'sloth', '🦔': 'hedgehog', '🦎': 'axolotl', '🦫': 'capybara', '🐥': 'chick', '🐳': 'whale',
  '👻': 'ghost', '🌵': 'cactus',
};

export const REACTION_ART: Record<string, string> = {
  '😂': 'laugh', '🤢': 'sick', '😱': 'scream', '😏': 'smirk', '🧦': 'sock', '👏': 'clap', '😭': 'sob', '🔥': 'fire',
  '🤮': 'vomit', '💀': 'skull', '👑': 'crown', '🧼': 'soap', '🦨': 'skunk', '🫠': 'melt', '🪰': 'fly', '💞': 'love',
  // packs de reacciones
  '👀': 'eyes', '🫢': 'gasp', '😝': 'mock', '🙄': 'eyeroll', '🫵': 'you', '🍿': 'popcorn', '🤡': 'clown', '🧂': 'salt',
  '🤫': 'shush', '🤦': 'facepalm', '👍': 'thumbup', '👎': 'thumbdn', '🙏': 'pray', '💪': 'flex', '👋': 'wave',
  '🤞': 'crossed', '🫶': 'hearts', '🙌': 'yay', '🫡': 'salute', '😍': 'hearteye', '🥰': 'adore', '😜': 'wink',
  '😎': 'cool', '🥳': 'party', '🥺': 'plead', '😬': 'grimace', '😰': 'anxious', '😤': 'pout', '😡': 'angry',
  '😴': 'sleep', '😌': 'relief', '🤔': 'think', '🤯': 'boom', '🐐': 'goat', '🎯': 'target', '🚨': 'siren',
  '🦹': 'thief', '⏰': 'hurry', '🏳️': 'flag', '🎉': 'confetti',
};

/** Marcos de avatar con ilustración. */
export const FRAME_ART = FRAMES;

/** Estilos de La Peste con ilustración propia (la clásica usa el calcetín normal). */
export const PESTE_ART = new Set([...PESTES].filter((k) => k !== 'clasica'));

/** Dibujo de un avatar: emoji conocido, o «@nombre» para los avatares sin emoji. */
export function avatarArt(emoji: string): string | null {
  if (emoji.startsWith('@')) {
    const name = emoji.slice(1);
    return AVATARS.has(name) ? name : null;
  }
  return AVATAR_ART[emoji] ?? null;
}

/** Dorso que se puede pintar (si llega uno desconocido de otra versión, se usa el clásico). */
export function backKey(back: string | undefined): string {
  return back && BACKS.has(back) ? back : 'cesto';
}
export const backStyle = (back: string | undefined): React.CSSProperties => ({ backgroundImage: `url(/art/backs/${backKey(back)}.webp)` });
