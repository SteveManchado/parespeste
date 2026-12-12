// Catálogo de cosméticos de ParesPeste.
// Precio en "pelusas" (moneda que se gana jugando), por nivel, gratis o premium (dinero real).

export type Category = 'avatar' | 'back' | 'frame' | 'table' | 'peste' | 'emotes';

export type Price =
  | { type: 'free' }
  | { type: 'pelusas'; amount: number }
  | { type: 'level'; level: number }
  | { type: 'premium'; bundle: string };

export interface Item {
  id: string; // único en todo el catálogo: `${category}:${key}`
  key: string;
  category: Category;
  name: string;
  desc: string;
  price: Price;
  emoji?: string;
}

export const CATEGORY_LABEL: Record<Category, string> = {
  avatar: 'Avatares',
  back: 'Dorsos',
  frame: 'Marcos',
  table: 'Mesas',
  peste: 'La Peste',
  emotes: 'Reacciones',
};

const it = (category: Category, key: string, name: string, desc: string, price: Price, emoji?: string): Item => ({
  id: `${category}:${key}`,
  key,
  category,
  name,
  desc,
  price,
  emoji,
});

const free: Price = { type: 'free' };
const pel = (amount: number): Price => ({ type: 'pelusas', amount });
const lvl = (level: number): Price => ({ type: 'level', level });
const prem = (bundle: string): Price => ({ type: 'premium', bundle });

export const ITEMS: Item[] = [
  // Avatares
  ...['🧦', '🐱', '🐶', '🦊', '🐸', '🐼', '🐵', '🦝', '🐻', '🐰', '🐨', '🐷'].map((e, i) =>
    it('avatar', `a${i}`, 'Avatar', 'Gratis para todos', free, e),
  ),
  it('avatar', 'robot', 'Robot', 'Bip bup, calcetines', pel(250), '🤖'),
  it('avatar', 'alien', 'Alien', 'Vino por los pares', pel(400), '👽'),
  it('avatar', 'unicornio', 'Unicornio', 'Brillante y apestoso', pel(500), '🦄'),
  it('avatar', 'dragon', 'Dragón', 'Seca la ropa con fuego', pel(800), '🐲'),
  it('avatar', 'mapache', 'Mapache Ninja', 'Roba sin que lo veas', lvl(5), '🥷'),
  it('avatar', 'zorrillo', 'Zorrillo', 'El rey de la peste', prem('peste-total'), '🦨'),
  it('avatar', 'flamenco', 'Flamenco', 'Elegancia en una pata', prem('fiesta'), '🦩'),
  it('avatar', 'pulpo', 'Pulpo', 'Ocho calcetines a la vez', prem('fiesta'), '🐙'),
  it('avatar', 'pollito', 'Pollito', 'Recién salido del cascarón', pel(150), '🐥'),
  it('avatar', 'pinguino', 'Pingüino', 'Siempre de etiqueta', pel(200), '🐧'),
  it('avatar', 'hamster', 'Hámster', 'Guarda calcetines en los cachetes', pel(200), '🐹'),
  it('avatar', 'tortuga', 'Tortuga', 'Lenta pero segura', pel(250), '🐢'),
  it('avatar', 'erizo', 'Erizo', 'Suave por dentro', pel(300), '🦔'),
  it('avatar', 'buho', 'Búho', 'Juega de noche', pel(350), '🦉'),
  it('avatar', 'perezoso', 'Perezoso', 'Ya robará… mañana', pel(400), '🦥'),
  it('avatar', 'ballena', 'Ballena', 'Lava a lo grande', pel(450), '🐳'),
  it('avatar', 'cactus', 'Cactus', 'No lo abraces', pel(500), '🌵'),
  it('avatar', 'fantasma', 'Fantasma', 'El calcetín perdido', pel(600), '👻'),
  it('avatar', 'capibara', 'Capibara', 'Tranquilidad total', lvl(6), '🦫'),
  it('avatar', 'ajolote', 'Ajolote', 'Sonríe siempre', lvl(12), '🦎'),

  // Dorsos (los ven los demás cuando te roban)
  it('back', 'cesto', 'Cesto de mimbre', 'El dorso clásico', free),
  it('back', 'cuadros', 'Mantel de picnic', 'Cuadritos coral', pel(300)),
  it('back', 'lunares', 'Lunares lavanda', 'Dulce y suave', pel(300)),
  it('back', 'galaxia', 'Galaxia', 'Calcetines del espacio', pel(900)),
  it('back', 'pixel', 'Pixel gamer', 'Modo retro activado', lvl(4)),
  it('back', 'arcoiris', 'Arcoíris', 'Todos los colores', prem('fiesta')),
  it('back', 'dorado', 'Oro puro', 'Para presumir en cada robo', prem('dorado')),

  // Marcos de avatar
  it('frame', 'none', 'Sin marco', 'Simple y limpio', free),
  it('frame', 'madera', 'Madera', 'Cálido como una cabaña', pel(200)),
  it('frame', 'burbujas', 'Burbujas', 'Recién lavado', pel(450)),
  it('frame', 'arcoiris', 'Arcoíris', 'Brilla en la mesa', pel(800)),
  it('frame', 'corona', 'Corona', 'Solo para veteranos', lvl(10)),
  it('frame', 'neon', 'Neón', 'Estilo gamer', prem('neon')),

  // Mesas (solo las ves tú)
  it('table', 'lavanderia', 'Lavandería', 'Crema, cálida y cozy', free),
  it('table', 'noche', 'Noche de pijamas', 'Lavanda y estrellas', pel(500)),
  it('table', 'cabana', 'Cabaña', 'Madera y chimenea', pel(700)),
  it('table', 'nieve', 'Día de nieve', 'Fresquito', lvl(8)),
  it('table', 'neon', 'Arcade neón', 'Luces y cuadrícula', prem('neon')),

  // Estilo de La Peste (en tu cesto)
  it('peste', 'clasica', 'Peste clásica', 'Verde y con moscas', free),
  it('peste', 'zombi', 'Peste zombi', 'No muere ni lavándola', pel(1200)),
  it('peste', 'radiactiva', 'Peste radiactiva', 'Brilla en la oscuridad', prem('peste-total')),
  it('peste', 'dorada', 'Peste dorada', 'Apesta, pero con clase', lvl(15)),

  // Reacciones
  it('emotes', 'basicas', 'Reacciones básicas', '😂 🤢 😱 😏 🧦 👏 😭 🔥 🪰 💞', free),
  it('emotes', 'peste-total', 'Pack Peste Total', '🤮 💀 👑 🧼 🦨 🫠', prem('peste-total')),
];

export interface Bundle {
  id: string;
  name: string;
  desc: string;
  usd: number;
  emoji: string;
  pelusas?: number;
}

/** Paquetes que se compran con dinero real. */
export const BUNDLES: Bundle[] = [
  { id: 'peste-total', name: 'Pack Peste Total', desc: 'Peste radiactiva + avatar Zorrillo + 6 reacciones', usd: 2.99, emoji: '🦨' },
  { id: 'neon', name: 'Pack Arcade Neón', desc: 'Mesa neón + marco neón', usd: 2.99, emoji: '🕹️' },
  { id: 'fiesta', name: 'Pack Fiesta', desc: 'Dorso arcoíris + Flamenco + Pulpo', usd: 1.99, emoji: '🎉' },
  { id: 'dorado', name: 'Dorso de Oro', desc: 'El dorso más brillante de la lavandería', usd: 1.49, emoji: '✨' },
  { id: 'pelusas-2000', name: 'Bolsa de pelusas', desc: '2.000 pelusas para la tienda', usd: 1.99, emoji: '🧺', pelusas: 2000 },
  { id: 'apoyo', name: 'Invítame un café', desc: 'Apoya el juego + insignia de Mecenas', usd: 3.99, emoji: '☕' },
];

export function itemsOf(category: Category) {
  return ITEMS.filter((i) => i.category === category);
}

export function getItem(id: string) {
  return ITEMS.find((i) => i.id === id);
}

export function bundleItems(bundle: string) {
  return ITEMS.filter((i) => i.price.type === 'premium' && i.price.bundle === bundle);
}

export const DEFAULT_EQUIPPED = {
  avatar: 'avatar:a0',
  back: 'back:cesto',
  frame: 'frame:none',
  table: 'table:lavanderia',
  peste: 'peste:clasica',
};
export type Equipped = typeof DEFAULT_EQUIPPED;
