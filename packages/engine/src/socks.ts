// Catálogo de calcetines. Cada calcetín sale 2 veces en el mazo.
// El calcetín "peste" es la pareja especial: nunca se puede descartar.

export type SockPattern =
  | 'plain'
  | 'stripes'
  | 'vstripes'
  | 'dots'
  | 'zigzag'
  | 'argyle'
  | 'checks'
  | 'hearts'
  | 'stars'
  | 'waves';

export interface SockDef {
  id: string;
  name: string;
  base: string;
  accent: string;
  pattern: SockPattern;
  motif: string;
}

export const PESTE_ID = 'peste';

export const PESTE: SockDef = {
  id: PESTE_ID,
  name: 'La Peste',
  base: '#9bb83a',
  accent: '#6b5a2e',
  pattern: 'dots',
  motif: '🪰',
};

export const SOCKS: SockDef[] = [
  { id: 'fresita', name: 'Fresita', base: '#ff8fa3', accent: '#ffffff', pattern: 'dots', motif: '🍓' },
  { id: 'aguacate', name: 'Aguacate', base: '#7fbf5a', accent: '#f4e3a1', pattern: 'plain', motif: '🥑' },
  { id: 'gatito', name: 'Gatito', base: '#a7a9be', accent: '#ffffff', pattern: 'stripes', motif: '🐱' },
  { id: 'pizza', name: 'Pizza', base: '#ffb347', accent: '#e0483e', pattern: 'dots', motif: '🍕' },
  { id: 'estrellado', name: 'Estrellado', base: '#2f3a78', accent: '#ffd36e', pattern: 'stars', motif: '⭐' },
  { id: 'arcoiris', name: 'Arcoíris', base: '#ff7a7a', accent: '#7ad1ff', pattern: 'stripes', motif: '🌈' },
  { id: 'abuelo', name: 'Rombos del Abu', base: '#8a6248', accent: '#e9c46a', pattern: 'argyle', motif: '🧶' },
  { id: 'futbolero', name: 'Futbolero', base: '#f5f5f5', accent: '#222222', pattern: 'stripes', motif: '⚽' },
  { id: 'navideno', name: 'Navideño', base: '#d64545', accent: '#2f8f4e', pattern: 'zigzag', motif: '🎄' },
  { id: 'calabaza', name: 'Calabaza', base: '#ff8c32', accent: '#4a2a5a', pattern: 'vstripes', motif: '🎃' },
  { id: 'dino', name: 'Dino', base: '#5fb86f', accent: '#2d6b3a', pattern: 'zigzag', motif: '🦖' },
  { id: 'corazones', name: 'Corazones', base: '#ffc2d6', accent: '#e0457b', pattern: 'hearts', motif: '💖' },
  { id: 'cohete', name: 'Cohete', base: '#22305e', accent: '#ff6b6b', pattern: 'stars', motif: '🚀' },
  { id: 'pinguino', name: 'Pingüino', base: '#2b2b38', accent: '#ffffff', pattern: 'dots', motif: '🐧' },
  { id: 'lunes', name: 'Lunes', base: '#9ea3a8', accent: '#6d7378', pattern: 'plain', motif: '☕' },
  { id: 'rana', name: 'Rana', base: '#b6e35a', accent: '#3f7d20', pattern: 'dots', motif: '🐸' },
  { id: 'pina', name: 'Piña', base: '#ffd84d', accent: '#d49a1f', pattern: 'checks', motif: '🍍' },
  { id: 'fantasma', name: 'Fantasma', base: '#f1eefc', accent: '#b7a6f5', pattern: 'waves', motif: '👻' },
  { id: 'pulpo', name: 'Pulpo', base: '#9b6ad6', accent: '#e7d4ff', pattern: 'dots', motif: '🐙' },
  { id: 'hongo', name: 'Hongo', base: '#e0483e', accent: '#ffffff', pattern: 'dots', motif: '🍄' },
  { id: 'taco', name: 'Taco', base: '#f6c453', accent: '#7cb342', pattern: 'zigzag', motif: '🌮' },
  { id: 'gamer', name: 'Gamer', base: '#1b1730', accent: '#38f2c4', pattern: 'checks', motif: '🎮' },
  { id: 'unicornio', name: 'Unicornio', base: '#d9c8ff', accent: '#ff9ad5', pattern: 'stars', motif: '🦄' },
  { id: 'abeja', name: 'Abeja', base: '#ffd23f', accent: '#2a2a2a', pattern: 'stripes', motif: '🐝' },
  { id: 'sandia', name: 'Sandía', base: '#ff5d73', accent: '#2e9e5b', pattern: 'vstripes', motif: '🍉' },
  { id: 'panda', name: 'Panda', base: '#ffffff', accent: '#2b2b2b', pattern: 'checks', motif: '🐼' },
  { id: 'rock', name: 'Rockero', base: '#30303a', accent: '#ff4d6d', pattern: 'zigzag', motif: '🎸' },
  { id: 'donut', name: 'Donut', base: '#ffb4c8', accent: '#8b5a3c', pattern: 'dots', motif: '🍩' },
  { id: 'nube', name: 'Nube', base: '#9fd8ff', accent: '#ffffff', pattern: 'waves', motif: '☁️' },
  { id: 'tortuga', name: 'Tortuga', base: '#3bb3a0', accent: '#1f6f63', pattern: 'checks', motif: '🐢' },
  { id: 'cactus', name: 'Cactus', base: '#4f9d69', accent: '#f6e7a7', pattern: 'vstripes', motif: '🌵' },
];

/** Épicas: salen en el mazo, pero menos que las demás (ver EPIC_WEIGHT en game.ts). */
export const EPIC_SOCKS: SockDef[] = [
  { id: 'dragon', name: 'Dragoncito', base: '#8fd6b4', accent: '#ff9a8a', pattern: 'waves', motif: '🐉' },
  { id: 'astronauta', name: 'Astronauta', base: '#eef0f7', accent: '#8d93d8', pattern: 'stars', motif: '👩‍🚀' },
  { id: 'sirena', name: 'Sirena', base: '#c7b6f0', accent: '#8fe0d2', pattern: 'waves', motif: '🧜' },
  { id: 'robot', name: 'Robot', base: '#b8c7d6', accent: '#f2cf6a', pattern: 'checks', motif: '🤖' },
  { id: 'ninja', name: 'Ninja', base: '#2d3550', accent: '#d94b4b', pattern: 'plain', motif: '🥷' },
  { id: 'volcan', name: 'Volcán', base: '#4a4544', accent: '#ff7a2e', pattern: 'zigzag', motif: '🌋' },
  { id: 'galaxia', name: 'Galaxia', base: '#4b3a8f', accent: '#c59bff', pattern: 'stars', motif: '🪐' },
  { id: 'pirata', name: 'Pirata', base: '#f6e3cf', accent: '#d9473f', pattern: 'stripes', motif: '🏴‍☠️' },
  { id: 'mago', name: 'Mago', base: '#3f3a86', accent: '#f2cf6a', pattern: 'stars', motif: '🧙' },
];

/** Legendarias: se ganan con retos; desde ahí pueden salir en el mazo de quien las tiene. */
export const LEGEND_SOCKS: SockDef[] = [
  { id: 'corona', name: 'Corona real', base: '#a3262f', accent: '#f5c542', pattern: 'plain', motif: '👑' },
  { id: 'medalla', name: 'Medalla de oro', base: '#2b3a6b', accent: '#f5c542', pattern: 'plain', motif: '🥇' },
  { id: 'fenix', name: 'Fénix', base: '#f08a2c', accent: '#ffd36e', pattern: 'waves', motif: '🐦‍🔥' },
  { id: 'reloj', name: 'Reloj de arena', base: '#eadcbc', accent: '#c99a3c', pattern: 'dots', motif: '⏳' },
  { id: 'libro', name: 'Libro de calcetines', base: '#f6eedc', accent: '#c99a3c', pattern: 'plain', motif: '📖' },
  { id: 'mosca-dorada', name: 'Mosca dorada', base: '#8db45a', accent: '#f5c542', pattern: 'waves', motif: '🪰' },
  { id: 'diamante', name: 'Diamante', base: '#cfe9f7', accent: '#f5c542', pattern: 'checks', motif: '💎' },
  { id: 'arcoiris-cosmico', name: 'Arcoíris cósmico', base: '#232445', accent: '#ff9ad5', pattern: 'stars', motif: '🌈' },
  { id: 'perdido', name: 'El calcetín perdido', base: '#dbe6f5', accent: '#b9a3ff', pattern: 'plain', motif: '❓' },
];

const BY_ID = new Map<string, SockDef>([...[...SOCKS, ...EPIC_SOCKS, ...LEGEND_SOCKS].map((s) => [s.id, s] as const), [PESTE_ID, PESTE]]);

export function getSock(id: string): SockDef {
  return BY_ID.get(id) ?? PESTE;
}
