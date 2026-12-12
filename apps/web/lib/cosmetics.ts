// Catálogo de cosméticos de ParesPeste.
// Precio en "pelusas" (moneda que se gana jugando), por nivel, gratis o premium (dinero real).

import { avatarArt } from './art';
import { BACKS, FRAMES, PESTES } from './artManifest';

export type Category = 'avatar' | 'back' | 'frame' | 'table' | 'peste' | 'emotes';

export type Price =
  | { type: 'free' }
  | { type: 'pelusas'; amount: number }
  | { type: 'level'; level: number }
  | { type: 'premium'; bundle: string };

export type Rarity = 'comun' | 'raro' | 'epico' | 'legendario';

export interface Item {
  id: string; // único en todo el catálogo: `${category}:${key}`
  key: string;
  category: Category;
  name: string;
  desc: string;
  price: Price;
  /** colección dentro de la categoría (para agrupar y filtrar) */
  set: string;
  /** avatar: emoji, o «@nombre» para los que no tienen emoji (máx. 8 caracteres en total) */
  emoji?: string;
  /** aparece con la etiqueta «Nuevo» */
  fresh?: boolean;
}

export const CATEGORY_LABEL: Record<Category, string> = {
  avatar: 'Avatares',
  back: 'Dorsos',
  frame: 'Marcos',
  table: 'Mesas',
  peste: 'La Peste',
  emotes: 'Reacciones',
};

export const CATEGORY_ICON: Record<Category, string> = {
  avatar: '🐱',
  back: '🂠',
  frame: '⭕',
  table: '🧺',
  peste: '🪰',
  emotes: '😂',
};

export const CATEGORY_HINT: Record<Category, string> = {
  avatar: 'Tu cara en la mesa',
  back: 'Lo ven los demás cuando te roban',
  frame: 'El borde de tu avatar',
  table: 'El fondo de tu mesa (solo lo ves tú)',
  peste: 'Cómo se ve La Peste en tu cesto',
  emotes: 'Reacciones para el chat',
};

/** Colecciones en el orden en que se muestran. */
export const SET_LABEL: Record<string, string> = {
  clasicos: 'Clásicos',
  animales: 'Animales y plantas',
  comida: 'Comida',
  fantasia: 'Fantasía',
  espacio: 'Espacio',
  oficios: 'Oficios',
  lavanderia: 'Lavandería',
  texturas: 'Texturas',
  naturaleza: 'Naturaleza',
  dulces: 'Dulces',
  aventura: 'Aventura',
  fiestas: 'Fiestas',
  monstruos: 'Monstruos',
  elementos: 'Elementos',
  gamer: 'Gamer',
  brillo: 'Brillo',
  especiales: 'Especiales',
  lujo: 'Lujo',
};
export const SET_ORDER = Object.keys(SET_LABEL);

export const RARITY_LABEL: Record<Rarity, string> = {
  comun: 'Común',
  raro: 'Raro',
  epico: 'Épico',
  legendario: 'Legendario',
};
export const RARITY_ORDER: Rarity[] = ['comun', 'raro', 'epico', 'legendario'];

export function rarityOf(i: Item): Rarity {
  const p = i.price;
  if (p.type === 'free') return 'comun';
  if (p.type === 'premium') return 'epico';
  if (p.type === 'level') return p.level >= 15 ? 'legendario' : p.level >= 8 ? 'epico' : 'raro';
  return p.amount >= 1500 ? 'legendario' : p.amount >= 800 ? 'epico' : p.amount >= 400 ? 'raro' : 'comun';
}

const it = (category: Category, key: string, name: string, desc: string, price: Price, set: string, extra: Partial<Item> = {}): Item => ({
  id: `${category}:${key}`,
  key,
  category,
  name,
  desc,
  price,
  set,
  ...extra,
});

const free: Price = { type: 'free' };
const pel = (amount: number): Price => ({ type: 'pelusas', amount });
const lvl = (level: number): Price => ({ type: 'level', level });
const prem = (bundle: string): Price => ({ type: 'premium', bundle });

/** Avatar con emoji propio (compatible con versiones viejas). */
const av = (key: string, name: string, desc: string, price: Price, set: string, emoji: string) => it('avatar', key, name, desc, price, set, { emoji });
/** Avatar nuevo: se guarda como «@dibujo» (dibujo de 7 letras o menos). */
const av2 = (art: string, name: string, desc: string, price: Price, set: string) =>
  it('avatar', art, name, desc, price, set, { emoji: `@${art}`, fresh: true });
const nb = (key: string, name: string, desc: string, price: Price, set: string) => it('back', key, name, desc, price, set, { fresh: true });
const nf = (key: string, name: string, desc: string, price: Price, set: string) => it('frame', key, name, desc, price, set, { fresh: true });
const np = (key: string, name: string, desc: string, price: Price, set: string) => it('peste', key, name, desc, price, set, { fresh: true });

export const ITEMS: Item[] = [
  // ---------- Avatares ----------
  av('a0', 'Calcetín', 'El de toda la vida', free, 'clasicos', '🧦'),
  av('a1', 'Gato', 'Duerme sobre la ropa limpia', free, 'clasicos', '🐱'),
  av('a2', 'Perro', 'Se come un calcetín por semana', free, 'clasicos', '🐶'),
  av('a3', 'Zorro', 'Astuto con los robos', free, 'clasicos', '🦊'),
  av('a4', 'Rana', 'Salta de cesto en cesto', free, 'clasicos', '🐸'),
  av('a5', 'Panda', 'Blanco y negro, como sus pares', free, 'clasicos', '🐼'),
  av('a6', 'Mono', 'Cuelga la ropa de la cola', free, 'clasicos', '🐵'),
  av('a7', 'Mapache', 'Revisa los cestos ajenos', free, 'clasicos', '🦝'),
  av('a8', 'Oso', 'Abrazos de lana', free, 'clasicos', '🐻'),
  av('a9', 'Conejo', 'Calcetines con orejas', free, 'clasicos', '🐰'),
  av('a10', 'Koala', 'Siempre con sueño', free, 'clasicos', '🐨'),
  av('a11', 'Cerdito', 'No le molesta el olor', free, 'clasicos', '🐷'),

  av('pollito', 'Pollito', 'Recién salido del cascarón', pel(150), 'animales', '🐥'),
  av('pinguino', 'Pingüino', 'Siempre de etiqueta', pel(200), 'animales', '🐧'),
  av('hamster', 'Hámster', 'Guarda calcetines en los cachetes', pel(200), 'animales', '🐹'),
  av('tortuga', 'Tortuga', 'Lenta pero segura', pel(250), 'animales', '🐢'),
  av('erizo', 'Erizo', 'Suave por dentro', pel(300), 'animales', '🦔'),
  av('buho', 'Búho', 'Juega de noche', pel(350), 'animales', '🦉'),
  av('perezoso', 'Perezoso', 'Ya robará… mañana', pel(400), 'animales', '🦥'),
  av('ballena', 'Ballena', 'Lava a lo grande', pel(450), 'animales', '🐳'),
  av('cactus', 'Cactus', 'No lo abraces', pel(500), 'animales', '🌵'),
  av('capibara', 'Capibara', 'Tranquilidad total', lvl(6), 'animales', '🦫'),
  av('ajolote', 'Ajolote', 'Sonríe siempre', lvl(12), 'animales', '🦎'),
  av('zorrillo', 'Zorrillo', 'El rey de la peste', prem('peste-total'), 'animales', '🦨'),
  av('flamenco', 'Flamenco', 'Elegancia en una pata', prem('fiesta'), 'animales', '🦩'),
  av('pulpo', 'Pulpo', 'Ocho calcetines a la vez', prem('fiesta'), 'animales', '🐙'),
  av2('mouse', 'Ratón', 'Vive en el cajón', pel(150), 'animales'),
  av2('duck', 'Pato', 'Cua cua, ¡par!', pel(150), 'animales'),
  av2('cow', 'Vaca', 'Muuuy apestosa', pel(200), 'animales'),
  av2('sheep', 'Oveja', 'Lana para mil calcetines', pel(200), 'animales'),
  av2('crab', 'Cangrejo', 'Roba de lado', pel(200), 'animales'),
  av2('giraffe', 'Jirafa', 'Calcetines larguísimos', pel(250), 'animales'),
  av2('hippo', 'Hipopótamo', 'Lava la ropa en el río', pel(250), 'animales'),
  av2('seal', 'Foca', 'Aplaude cada par', pel(250), 'animales'),
  av2('lion', 'León', 'Ruge por sus pares', pel(300), 'animales'),
  av2('tiger', 'Tigre', 'Rayas de lavandería', pel(300), 'animales'),
  av2('bat', 'Murciélago', 'Juega de cabeza', pel(300), 'animales'),
  av2('otter', 'Nutria', 'Guarda su piedra favorita', pel(350), 'animales'),
  av2('parrot', 'Loro', 'Repite tus jugadas', pel(350), 'animales'),
  av2('lemur', 'Lémur', 'Cola de calcetín a rayas', pel(350), 'animales'),
  av2('llama', 'Llama', 'Con bufanda tejida', pel(400), 'animales'),
  av2('deer', 'Ciervo', 'Tímido pero rápido', lvl(7), 'animales'),

  av2('toast', 'Tostada', 'Recién tostada', pel(150), 'comida'),
  av2('egg', 'Huevo frito', 'Sale de la sartén', pel(150), 'comida'),
  av2('berry', 'Fresa', 'Dulce pero ácida', pel(200), 'comida'),
  av2('pickle', 'Pepinillo', 'Muy avinagrado', pel(200), 'comida'),
  av2('avocado', 'Aguacate', 'Con hueso y todo', pel(250), 'comida'),
  av2('taco', 'Taco', 'Crujiente y feliz', pel(250), 'comida'),
  av2('pizza', 'Pizza', 'Una porción para ti', pel(250), 'comida'),
  av2('cookie', 'Galleta', 'Con chispas de chocolate', pel(250), 'comida'),
  av2('cupcake', 'Magdalena', 'Dulce y esponjosa', pel(300), 'comida'),
  av2('donut', 'Dona', 'Con chispas de colores', pel(300), 'comida'),
  av2('onigiri', 'Onigiri', 'Bola de arroz feliz', pel(300), 'comida'),
  av2('cone', 'Helado', 'No se derrite nunca', pel(300), 'comida'),
  av2('sushi', 'Sushi', 'Enrollado como un calcetín', pel(350), 'comida'),
  av2('shroom', 'Hongo', 'Crece en la ropa húmeda', pel(350), 'comida'),
  av2('boba', 'Té de burbujas', 'Burbujas por todos lados', pel(400), 'comida'),
  av2('popcorn', 'Palomitas', 'Para ver la partida', lvl(9), 'comida'),

  av('unicornio', 'Unicornio', 'Brillante y apestoso', pel(500), 'fantasia', '🦄'),
  av('fantasma', 'Fantasma', 'El calcetín perdido', pel(600), 'fantasia', '👻'),
  av('dragon', 'Dragón', 'Seca la ropa con fuego', pel(800), 'fantasia', '🐲'),
  av2('pumpkin', 'Calabaza', 'Truco o calcetín', pel(500), 'fantasia'),
  av2('mummy', 'Momia', 'Muy bien envuelta', pel(600), 'fantasia'),
  av2('wizard', 'Gato mago', 'Hace aparecer pares', pel(700), 'fantasia'),
  av2('witch', 'Rana bruja', 'Pociones de suavizante', pel(700), 'fantasia'),
  av2('vampire', 'Vampiro', 'Solo juega de noche', pel(800), 'fantasia'),
  av2('yeti', 'Yeti', 'Nunca tiene frío en los pies', pel(800), 'fantasia'),
  av2('mermaid', 'Sirena', 'Calcetines de escamas', pel(900), 'fantasia'),
  av2('kraken', 'Kraken', 'Ocho brazos, ocho pares', pel(1200), 'fantasia'),
  av2('phoenix', 'Fénix', 'Renace de la secadora', pel(1500), 'fantasia'),
  av2('fairy', 'Hada', 'Encuentra los pares perdidos', lvl(11), 'fantasia'),

  av('robot', 'Robot', 'Bip bup, calcetines', pel(250), 'espacio', '🤖'),
  av('alien', 'Alien', 'Vino por los pares', pel(400), 'espacio', '👽'),
  av2('star', 'Estrella', 'Brilla en la mesa', pel(400), 'espacio'),
  av2('moon', 'Luna', 'Juega medio dormida', pel(500), 'espacio'),
  av2('astro', 'Astronauta', 'Calcetines en gravedad cero', pel(600), 'espacio'),
  av2('planet', 'Planeta', 'Con anillos de pelusa', pel(600), 'espacio'),
  av2('ufo', 'OVNI', 'Abduce calcetines', pel(700), 'espacio'),
  av2('comet', 'Cometa', 'Pasa volando', lvl(14), 'espacio'),

  av('mapache', 'Mapache Ninja', 'Roba sin que lo veas', lvl(5), 'oficios', '🥷'),
  av2('chef', 'Chef', 'Receta secreta: sopa de calcetín', pel(400), 'oficios'),
  av2('clown', 'Payaso', 'Zapatos grandes, calcetines también', pel(400), 'oficios'),
  av2('painter', 'Pintor', 'Pinta calcetines a mano', pel(450), 'oficios'),
  av2('pirate', 'Pirata', 'Busca el tesoro de los pares', pel(500), 'oficios'),
  av2('cowboy', 'Vaquero', 'El más rápido del tendedero', pel(500), 'oficios'),
  av2('dj', 'DJ', 'Pone la música de la ronda', pel(500), 'oficios'),
  av2('knight', 'Caballero', 'Defiende su cesto', pel(600), 'oficios'),
  av2('sleuth', 'Detective', 'Siempre sabe dónde está La Peste', pel(600), 'oficios'),
  av2('rocker', 'Rockero', 'Calcetines de cuero', pel(600), 'oficios'),
  av2('hero', 'Superhéroe', 'Rescata calcetines perdidos', pel(1000), 'oficios'),
  av2('gamer', 'Gamer', 'GG, buenos pares', lvl(8), 'oficios'),

  av2('pin', 'Pinza', 'Sujeta tus pares', pel(250), 'lavanderia'),
  av2('soap', 'Jabón', 'Huele a limpio', pel(350), 'lavanderia'),
  av2('iron', 'Plancha', 'Ni una arruga', pel(450), 'lavanderia'),
  av2('washer', 'Lavadora', 'Centrifugado máximo', pel(900), 'lavanderia'),
  av2('puppet', 'Títere', 'El calcetín más famoso', lvl(18), 'lavanderia'),

  // ---------- Dorsos (los ven los demás cuando te roban) ----------
  it('back', 'cesto', 'Cesto de mimbre', 'El dorso clásico', free, 'clasicos'),
  it('back', 'cuadros', 'Mantel de picnic', 'Cuadritos coral', pel(300), 'clasicos'),
  it('back', 'lunares', 'Lunares lavanda', 'Dulce y suave', pel(300), 'clasicos'),
  nb('jabon', 'Pompas de jabón', 'Recién lavado', pel(250), 'clasicos'),
  nb('vaquero', 'Vaquero', 'Con su bolsillo y todo', pel(300), 'texturas'),
  nb('punto', 'Jersey de punto', 'Calentito', pel(300), 'texturas'),
  nb('escoces', 'Escocés', 'Cuadros de abuela', pel(300), 'texturas'),
  nb('cuaderno', 'Cuaderno', 'Garabatos de clase', pel(250), 'texturas'),
  nb('azulejo', 'Azulejos', 'Como la cocina de casa', pel(400), 'texturas'),
  nb('origami', 'Origami', 'Grullas de papel', pel(500), 'texturas'),
  nb('vitral', 'Vitral', 'Luz de colores', pel(1000), 'texturas'),
  nb('floral', 'Pradera', 'Flores pastel', pel(250), 'naturaleza'),
  nb('sandia', 'Sandía', 'Fresca y jugosa', pel(250), 'naturaleza'),
  nb('cielo', 'Cielo', 'Nubes esponjosas', pel(300), 'naturaleza'),
  nb('oceano', 'Océano', 'Olas y pececitos', pel(350), 'naturaleza'),
  nb('bosque', 'Bosque', 'Hojas verdes', pel(350), 'naturaleza'),
  nb('otono', 'Otoño', 'Hojas que crujen', pel(350), 'naturaleza'),
  nb('copos', 'Copos de nieve', 'Para los pies fríos', pel(400), 'naturaleza'),
  nb('sakura', 'Sakura', 'Flores de cerezo', pel(500), 'naturaleza'),
  nb('fuego', 'Fuego', 'Cartas que queman', pel(700), 'naturaleza'),
  it('back', 'galaxia', 'Galaxia', 'Calcetines del espacio', pel(900), 'espacio'),
  nb('luna', 'Luna', 'Noche tranquila', pel(600), 'espacio'),
  nb('aurora', 'Aurora boreal', 'Luces del norte', lvl(12), 'espacio'),
  nb('safari', 'Safari', 'Manchas y hojas', pel(400), 'aventura'),
  nb('marinero', 'Marinero', 'Rayas y ancla', pel(400), 'aventura'),
  nb('dinos', 'Dinosaurios', 'Rawr', pel(450), 'aventura'),
  nb('tesoro', 'Mapa del tesoro', 'La X marca el par', pel(800), 'aventura'),
  nb('corazones', 'Corazones', 'Cartas de amor', pel(350), 'fiestas'),
  nb('pascua', 'Huevos de pascua', 'Pastel y moteado', pel(350), 'fiestas'),
  nb('caramelo', 'Caramelos', 'Piruletas y dulces', pel(400), 'fiestas'),
  nb('navidad', 'Navidad', 'Con su calcetín colgado', pel(600), 'fiestas'),
  nb('halloween', 'Halloween', 'Murciélagos y calabazas', pel(600), 'fiestas'),
  it('back', 'arcoiris', 'Arcoíris', 'Todos los colores', prem('fiesta'), 'fiestas'),
  it('back', 'pixel', 'Pixel gamer', 'Modo retro activado', lvl(4), 'gamer'),
  nb('circuito', 'Circuito', 'Calcetines conectados', pel(500), 'gamer'),
  nb('vaporwave', 'Vaporwave', 'Atardecer retro', pel(700), 'gamer'),
  nb('arcade', 'Arcade', 'Inserta una moneda', lvl(6), 'gamer'),
  it('back', 'dorado', 'Oro puro', 'Para presumir en cada robo', prem('dorado'), 'lujo'),
  nb('diamante', 'Diamante negro', 'El dorso más exclusivo', pel(2500), 'lujo'),

  // ---------- Marcos de avatar ----------
  it('frame', 'none', 'Sin marco', 'Simple y limpio', free, 'clasicos'),
  it('frame', 'madera', 'Madera', 'Cálido como una cabaña', pel(200), 'clasicos'),
  it('frame', 'burbujas', 'Burbujas', 'Recién lavado', pel(450), 'clasicos'),
  nf('calcetines', 'Calcetines', 'Un corro de pares', pel(500), 'clasicos'),
  nf('flores', 'Flores', 'Corona de primavera', pel(250), 'naturaleza'),
  nf('nubes', 'Nubes', 'Esponjoso', pel(300), 'naturaleza'),
  nf('cactus', 'Cactus', 'Pincha un poquito', pel(400), 'naturaleza'),
  nf('fuego', 'Fuego', 'En racha', pel(700), 'naturaleza'),
  nf('hielo', 'Hielo', 'Sangre fría', pel(700), 'naturaleza'),
  nf('rayo', 'Rayo', 'Rápido al robar', pel(800), 'naturaleza'),
  nf('baston', 'Bastón de caramelo', 'Rayas dulces', pel(300), 'dulces'),
  nf('donut', 'Dona', 'Con glaseado rosa', pel(350), 'dulces'),
  nf('corazones', 'Corazones', 'Mucho amor', pel(400), 'dulces'),
  it('frame', 'arcoiris', 'Arcoíris', 'Brilla en la mesa', pel(800), 'brillo'),
  nf('estrellas', 'Estrellas', 'Un poco de magia', pel(450), 'brillo'),
  nf('galaxia', 'Galaxia', 'Polvo de estrellas', pel(1000), 'brillo'),
  nf('gemas', 'Gemas', 'Plata y piedras preciosas', pel(1200), 'brillo'),
  it('frame', 'corona', 'Corona', 'Solo para veteranos', lvl(10), 'brillo'),
  it('frame', 'neon', 'Neón', 'Estilo gamer', prem('neon'), 'gamer'),
  nf('pixel', 'Pixel', '8 bits de estilo', lvl(5), 'gamer'),
  nf('moscas', 'Moscas', 'Huele a Peste', lvl(13), 'especiales'),
  nf('dragon', 'Dragón', 'Te protege un dragón', pel(2000), 'especiales'),

  // ---------- Mesas (solo las ves tú) ----------
  it('table', 'lavanderia', 'Lavandería', 'Crema, cálida y cozy', free, 'clasicos'),
  it('table', 'noche', 'Noche de pijamas', 'Lavanda y estrellas', pel(500), 'clasicos'),
  it('table', 'cabana', 'Cabaña', 'Madera y chimenea', pel(700), 'clasicos'),
  it('table', 'nieve', 'Día de nieve', 'Fresquito', lvl(8), 'clasicos'),
  it('table', 'neon', 'Arcade neón', 'Luces y cuadrícula', prem('neon'), 'gamer'),

  // ---------- Estilo de La Peste (en tu cesto) ----------
  it('peste', 'clasica', 'Peste clásica', 'Verde y con moscas', free, 'clasicos'),
  np('pantano', 'Peste del pantano', 'Con rana incluida', pel(600), 'elementos'),
  np('chicle', 'Peste de chicle', 'Pegajosa', pel(700), 'elementos'),
  np('hielo', 'Peste congelada', 'El olor queda dentro… por ahora', pel(1000), 'elementos'),
  np('fuego', 'Peste en llamas', 'Quema en las manos', pel(1000), 'elementos'),
  it('peste', 'radiactiva', 'Peste radiactiva', 'Brilla en la oscuridad', prem('peste-total'), 'elementos'),
  it('peste', 'zombi', 'Peste zombi', 'No muere ni lavándola', pel(1200), 'monstruos'),
  np('momia', 'Peste momia', 'Vendada y polvorienta', pel(900), 'monstruos'),
  np('fantasma', 'Peste fantasma', 'Atraviesa los cestos', pel(900), 'monstruos'),
  np('vampiro', 'Peste vampiro', 'Te chupa los pares', pel(1000), 'monstruos'),
  np('arcoiris', 'Peste arcoíris', 'Apesta de colores', pel(800), 'fiestas'),
  np('navidad', 'Peste navideña', 'Nadie la quiere de regalo', pel(800), 'fiestas'),
  np('calabaza', 'Peste calabaza', 'Truco y peste', pel(800), 'fiestas'),
  np('disco', 'Peste disco', 'Baila mientras apesta', pel(1500), 'fiestas'),
  np('pirata', 'Peste pirata', 'Al abordaje del cesto', pel(900), 'especiales'),
  np('robot', 'Peste robot', 'Olor programado', pel(1100), 'especiales'),
  np('galaxia', 'Peste galáctica', 'Apesta en todo el universo', pel(1300), 'especiales'),
  np('pixel', 'Peste 8 bits', 'Game over', lvl(7), 'especiales'),
  it('peste', 'dorada', 'Peste dorada', 'Apesta, pero con clase', lvl(15), 'lujo'),
  np('cristal', 'Peste de cristal', 'Brilla, apesta y no se rompe', lvl(18), 'lujo'),

  // ---------- Reacciones ----------
  it('emotes', 'basicas', 'Reacciones básicas', '😂 🤢 😱 😏 🧦 👏 😭 🔥 🪰 💞', free, 'clasicos'),
  it('emotes', 'peste-total', 'Pack Peste Total', '🤮 💀 👑 🧼 🦨 🫠', prem('peste-total'), 'especiales'),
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

/** ¿Ya existe su dibujo? Lo que aún no tiene arte no se muestra (ver art-src/PROMPTS-tienda.md). */
export function hasArt(i: Item): boolean {
  switch (i.category) {
    case 'avatar':
      return !i.emoji?.startsWith('@') || avatarArt(i.emoji) !== null;
    case 'back':
      return BACKS.has(i.key);
    case 'frame':
      return i.key === 'none' || FRAMES.has(i.key);
    case 'peste':
      return i.key === 'clasica' || PESTES.has(i.key);
    default:
      return true;
  }
}

/** Cosméticos visibles de una categoría (con dibujo). */
export function itemsOf(category: Category) {
  return ITEMS.filter((i) => i.category === category && hasArt(i));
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
