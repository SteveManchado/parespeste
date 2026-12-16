// Catálogo de cosméticos de ParesPeste.
// Precio en "pelusas" (moneda que se gana jugando), por nivel, gratis o premium (dinero real).

import { avatarArt } from './art';
import { BACKS, FRAMES, PESTES } from './artManifest';

export type Category = 'avatar' | 'back' | 'frame' | 'peste' | 'fondo' | 'titulo' | 'efecto' | 'emotes';

export type Price =
  | { type: 'free' }
  | { type: 'pelusas'; amount: number }
  | { type: 'level'; level: number }
  | { type: 'premium'; bundle: string }
  /** solo se gana como premio de un reto (ver lib/challenges.ts) */
  | { type: 'reward' };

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
  /** paquete premium del que salía antes (quien lo compró lo sigue teniendo) */
  was?: string;
}

export const CATEGORY_LABEL: Record<Category, string> = {
  avatar: 'Avatares',
  back: 'Dorsos',
  frame: 'Marcos',
  peste: 'La Peste',
  fondo: 'Fondos de perfil',
  titulo: 'Títulos',
  efecto: 'Efectos',
  emotes: 'Reacciones',
};

export const CATEGORY_ICON: Record<Category, string> = {
  avatar: '🐱',
  back: '🂠',
  frame: '⭕',
  peste: '🪰',
  fondo: '🖼️',
  titulo: '🏷️',
  efecto: '✨',
  emotes: '😂',
};

export const CATEGORY_HINT: Record<Category, string> = {
  avatar: 'Tu cara en la mesa',
  back: 'Lo ven los demás cuando te roban',
  frame: 'El borde de tu avatar',
  peste: 'La primera persona que recibe cada Peste le pone su estilo, y todos la ven así',
  fondo: 'El fondo de tu tarjeta de perfil: lo ve quien abre tu perfil',
  titulo: 'Sale bajo tu nombre en tu tarjeta de perfil',
  efecto: 'Partículas sobre tus dorsos: las ven todos cuando te roban',
  emotes: 'Reacciones para la sala y la partida',
};

/** Colecciones en el orden en que se muestran. */
export const SET_LABEL: Record<string, string> = {
  clasicos: 'Clásicos',
  animales: 'Animales y plantas',
  fantasia: 'Fantasía',
  espacio: 'Espacio',
  oficios: 'Oficios',
  lavanderia: 'Lavandería',
  naturaleza: 'Naturaleza',
  dulces: 'Dulces',
  aventura: 'Aventura',
  fiestas: 'Fiestas',
  monstruos: 'Monstruos',
  elementos: 'Elementos',
  gamer: 'Gamer',
  brillo: 'Brillo',
  especiales: 'Especiales',
  slime: 'Slime dorado',
  pijamada: 'Pijamada',
  lujo: 'Lujo',
  retos: 'Premios de retos',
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
  if (p.type === 'reward') return 'legendario';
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
const reto: Price = { type: 'reward' };
/** Título de perfil: el nombre es el texto que se muestra. */
const tt = (key: string, name: string, desc: string, price: Price, set: string) => it('titulo', key, name, desc, price, set, { fresh: price.type !== 'free' });
/** Antes era de un paquete premium: ahora se compra con muchas pelusas. */
/** Efecto de cartas. */
const fx = (key: string, name: string, desc: string, price: Price, set: string) => it('efecto', key, name, desc, price, set, { fresh: price.type !== 'free' });
const was = (bundle: string) => ({ was: bundle });

/** Avatar con emoji propio (compatible con versiones viejas). */
const av = (key: string, name: string, desc: string, price: Price, set: string, emoji: string) => it('avatar', key, name, desc, price, set, { emoji });
/** Avatar nuevo: se guarda como «@dibujo» (dibujo de 7 letras o menos). */
const av2 = (art: string, name: string, desc: string, price: Price, set: string) =>
  it('avatar', art, name, desc, price, set, { emoji: `@${art}`, fresh: true });
const nb = (key: string, name: string, desc: string, price: Price, set: string) => it('back', key, name, desc, price, set, { fresh: true });
const np = (key: string, name: string, desc: string, price: Price, set: string) => it('peste', key, name, desc, price, set, { fresh: true });
const nf = (key: string, name: string, desc: string, price: Price, set: string) => it('frame', key, name, desc, price, set, { fresh: true });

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
  it('avatar', 'zorrillo', 'Zorrillo', 'El rey de la peste', pel(3000), 'animales', { emoji: '🦨', ...was('peste-total') }),
  it('avatar', 'flamenco', 'Flamenco', 'Elegancia en una pata', pel(2500), 'animales', { emoji: '🦩', ...was('fiesta') }),
  it('avatar', 'pulpo', 'Pulpo', 'Ocho calcetines a la vez', pel(2500), 'animales', { emoji: '🐙', ...was('fiesta') }),
  av('unicornio', 'Unicornio', 'Brillante y apestoso', pel(500), 'fantasia', '🦄'),
  av('fantasma', 'Fantasma', 'El calcetín perdido', pel(600), 'fantasia', '👻'),
  av('dragon', 'Dragón', 'Seca la ropa con fuego', pel(800), 'fantasia', '🐲'),
  av2('pumpkin', 'Calabaza', 'Truco o calcetín', pel(450), 'fantasia'),
  av2('mummy', 'Momia', 'Muy bien envuelta', pel(550), 'fantasia'),
  av2('wizard', 'Gato mago', 'Hace aparecer pares', pel(650), 'fantasia'),
  av2('witch', 'Rana bruja', 'Pociones de suavizante', pel(650), 'fantasia'),
  av2('vampire', 'Vampiro', 'Solo juega de noche', pel(750), 'fantasia'),
  av2('yeti', 'Yeti', 'Nunca tiene frío en los pies', pel(750), 'fantasia'),
  av2('mermaid', 'Sirena', 'Calcetines de escamas', pel(900), 'fantasia'),
  av2('kraken', 'Kraken', 'Ocho brazos, ocho pares', pel(1200), 'fantasia'),
  av2('phoenix', 'Fénix', 'Renace de la secadora', pel(1600), 'fantasia'),
  av2('fairy', 'Hada', 'Encuentra los pares perdidos', lvl(11), 'fantasia'),

  av('robot', 'Robot', 'Bip bup, calcetines', pel(250), 'espacio', '🤖'),
  av('alien', 'Alien', 'Vino por los pares', pel(400), 'espacio', '👽'),
  av2('star', 'Estrella', 'Brilla en la mesa', pel(350), 'espacio'),
  av2('moon', 'Luna', 'Juega medio dormida', pel(450), 'espacio'),
  av2('planet', 'Planeta', 'Con anillos de pelusa', pel(550), 'espacio'),
  av2('astro', 'Astronauta', 'Calcetines en gravedad cero', pel(650), 'espacio'),
  av2('ufo', 'OVNI', 'Abduce calcetines', pel(750), 'espacio'),
  av2('comet', 'Cometa', 'Pasa volando', lvl(14), 'espacio'),

  // Oficios y lavandería: cada uno tiene su versión «ella» (hoja avatares-6-2, prefijo f) al mismo precio
  av('mapache', 'Mapache Ninja', 'Roba sin que lo veas', lvl(5), 'oficios', '🥷'),
  av2('chef', 'Chef', 'Receta secreta: sopa de calcetín', pel(400), 'oficios'),
  av2('fchef', 'Cocinera', 'Receta secreta: sopa de calcetín', pel(400), 'oficios'),
  av2('clown', 'Payaso', 'Zapatos grandes, calcetines también', pel(400), 'oficios'),
  av2('fclown', 'Payasa', 'Zapatos grandes, calcetines también', pel(400), 'oficios'),
  av2('painter', 'Pintor', 'Pinta calcetines a mano', pel(450), 'oficios'),
  av2('fpaint', 'Pintora', 'Pinta calcetines a mano', pel(450), 'oficios'),
  av2('cowboy', 'Vaquero', 'El más rápido del tendedero', pel(500), 'oficios'),
  av2('fcowboy', 'Vaquera', 'La más rápida del tendedero', pel(500), 'oficios'),
  av2('dj', 'DJ', 'Pone la música de la ronda', pel(500), 'oficios'),
  av2('fdj', 'DJ Trenzas', 'Pone la música de la ronda', pel(500), 'oficios'),
  av2('pirate', 'Pirata', 'Busca el tesoro de los pares', pel(550), 'oficios'),
  av2('fpirate', 'Capitana pirata', 'Busca el tesoro de los pares', pel(550), 'oficios'),
  av2('knight', 'Caballero', 'Defiende su cesto', pel(600), 'oficios'),
  av2('fknight', 'Guerrera', 'Defiende su cesto', pel(600), 'oficios'),
  av2('sleuth', 'Detective', 'Siempre sabe dónde está La Peste', pel(600), 'oficios'),
  av2('fsleuth', 'Inspectora', 'Siempre sabe dónde está La Peste', pel(600), 'oficios'),
  av2('rocker', 'Rockero', 'Calcetines de cuero', pel(650), 'oficios'),
  av2('frocker', 'Rockera', 'Calcetines de cuero', pel(650), 'oficios'),
  av2('hero', 'Superhéroe', 'Rescata calcetines perdidos', pel(1000), 'oficios'),
  av2('fhero', 'Superheroína', 'Rescata calcetines perdidos', pel(1000), 'oficios'),
  av2('gamer', 'Gamer', 'GG, buenos pares', lvl(8), 'oficios'),
  av2('fgamer', 'Gamer gatuna', 'GG, buenos pares', lvl(8), 'oficios'),

  av2('pin', 'Pinza', 'Sujeta tus pares', pel(250), 'lavanderia'),
  av2('fpin', 'Pinza con lazo', 'Sujeta tus pares con estilo', pel(250), 'lavanderia'),
  av2('soap', 'Jabón', 'Huele a limpio', pel(350), 'lavanderia'),
  av2('fsoap', 'Jabón coqueto', 'Huele a limpio y a lazo nuevo', pel(350), 'lavanderia'),
  av2('iron', 'Plancha', 'Ni una arruga', pel(450), 'lavanderia'),
  av2('firon', 'Plancha coqueta', 'Ni una arruga, ni un lazo torcido', pel(450), 'lavanderia'),
  av2('washer', 'Lavadora', 'Centrifugado máximo', pel(900), 'lavanderia'),
  av2('fwasher', 'Lavadora coqueta', 'Centrifugado con flores', pel(900), 'lavanderia'),
  av2('puppet', 'Títere', 'El calcetín más famoso', lvl(18), 'lavanderia'),
  av2('fpuppet', 'Títere con trenzas', 'La calcetina más famosa', lvl(18), 'lavanderia'),

  av2('slime', 'Rey Slime', 'Hasta su corona gotea', pel(1000), 'slime'),

  // ---------- Dorsos (los ven los demás cuando te roban) ----------
  it('back', 'cesto', 'Cesto de mimbre', 'El dorso clásico', free, 'clasicos'),
  nb('jabon', 'Pompas de jabón', 'Recién lavado', pel(250), 'clasicos'),
  it('back', 'cuadros', 'Mantel de picnic', 'Cuadritos coral', pel(300), 'clasicos'),
  it('back', 'lunares', 'Lunares lavanda', 'Dulce y suave', pel(300), 'clasicos'),
  nb('corazones', 'Corazones', 'Cartas de amor', pel(350), 'fiestas'),
  nb('pascua', 'Huevos de pascua', 'Pastel y moteado', pel(350), 'fiestas'),
  nb('caramelo', 'Caramelos', 'Piruletas y dulces', pel(400), 'fiestas'),
  nb('navidad', 'Navidad', 'Con su calcetín colgado', pel(600), 'fiestas'),
  nb('halloween', 'Halloween', 'Murciélagos y calabazas', pel(600), 'fiestas'),
  it('back', 'arcoiris', 'Arcoíris', 'Todos los colores', pel(2500), 'fiestas', was('fiesta')),
  nb('safari', 'Safari', 'Manchas y hojas', pel(400), 'aventura'),
  nb('marinero', 'Marinero', 'Rayas y ancla', pel(400), 'aventura'),
  nb('dinos', 'Dinosaurios', 'Rawr', pel(450), 'aventura'),
  nb('tesoro', 'Mapa del tesoro', 'La X marca el par', pel(800), 'aventura'),
  nb('luna', 'Luna', 'Noche tranquila', pel(600), 'espacio'),
  it('back', 'galaxia', 'Galaxia', 'Calcetines del espacio', pel(900), 'espacio'),
  nb('aurora', 'Aurora boreal', 'Luces del norte', lvl(12), 'espacio'),
  it('back', 'pixel', 'Pixel gamer', 'Modo retro activado', lvl(4), 'gamer'),
  nb('arcade', 'Arcade', 'Inserta una moneda', lvl(6), 'gamer'),
  nb('vaporwave', 'Vaporwave', 'Atardecer retro', pel(700), 'gamer'),
  nb('vitral', 'Vitral', 'Luz de colores', pel(1000), 'lujo'),
  it('back', 'dorado', 'Oro puro', 'Para presumir en cada robo', pel(4000), 'lujo', was('dorado')),
  nb('diamante', 'Diamante negro', 'El dorso más exclusivo', pel(2500), 'lujo'),
  nb('slime', 'Slime dorado', 'Oro líquido y pegajoso', pel(1200), 'slime'),

  // ---------- Marcos de avatar ----------
  it('frame', 'none', 'Sin marco', 'Simple y limpio', free, 'clasicos'),
  it('frame', 'madera', 'Madera', 'Cálido como una cabaña', pel(200), 'clasicos'),
  it('frame', 'burbujas', 'Burbujas', 'Recién lavado', pel(450), 'clasicos'),
  nf('calcetines', 'Calcetines', 'Un corro de pares', pel(500), 'clasicos'),
  nf('flores', 'Flores', 'Corona de primavera', pel(250), 'naturaleza'),
  nf('nubes', 'Nubes', 'Esponjoso', pel(300), 'naturaleza'),
  nf('cactus', 'Cactus', 'Pincha un poquito', pel(400), 'naturaleza'),
  nf('fuego', 'Fuego', 'En racha', pel(700), 'elementos'),
  nf('hielo', 'Hielo', 'Sangre fría', pel(700), 'elementos'),
  nf('rayo', 'Rayo', 'Rápido al robar', pel(800), 'elementos'),
  nf('baston', 'Bastón de caramelo', 'Rayas dulces', pel(300), 'dulces'),
  nf('donut', 'Dona', 'Con glaseado rosa', pel(350), 'dulces'),
  nf('corazones', 'Corazones', 'Mucho amor', pel(400), 'dulces'),
  nf('estrellas', 'Estrellas', 'Un poco de magia', pel(450), 'brillo'),
  it('frame', 'arcoiris', 'Arcoíris', 'Brilla en la mesa', pel(800), 'brillo'),
  nf('galaxia', 'Galaxia', 'Polvo de estrellas', pel(1000), 'brillo'),
  nf('gemas', 'Gemas', 'Plata y piedras preciosas', pel(1200), 'brillo'),
  it('frame', 'corona', 'Corona', 'Solo para veteranos', lvl(10), 'brillo'),
  nf('pixel', 'Pixel', '8 bits de estilo', lvl(5), 'gamer'),
  it('frame', 'neon', 'Neón', 'Estilo gamer', pel(3000), 'gamer', was('neon')),
  nf('moscas', 'Moscas', 'Huele a Peste', lvl(13), 'especiales'),
  nf('dragon', 'Dragón', 'Te protege un dragón', pel(2000), 'especiales'),
  nf('slime', 'Slime dorado', 'Tres slimes cuidan tu cara', pel(1300), 'slime'),


  // ---------- Estilo de La Peste (lo elige quien la recibe primero; lo ven todos) ----------
  it('peste', 'clasica', 'Peste clásica', 'Verde y con moscas', free, 'clasicos'),
  np('pantano', 'Peste del pantano', 'Con rana incluida', pel(600), 'elementos'),
  np('chicle', 'Peste de chicle', 'Pegajosa', pel(700), 'elementos'),
  np('hielo', 'Peste congelada', 'El olor queda dentro… por ahora', pel(1000), 'elementos'),
  np('fuego', 'Peste en llamas', 'Quema en las manos', pel(1000), 'elementos'),
  it('peste', 'radiactiva', 'Peste radiactiva', 'Brilla en la oscuridad', pel(3500), 'elementos', was('peste-total')),
  np('momia', 'Peste momia', 'Vendada y polvorienta', pel(900), 'monstruos'),
  np('fantasma', 'Peste fantasma', 'Atraviesa los cestos', pel(900), 'monstruos'),
  np('vampiro', 'Peste vampiro', 'Te chupa los pares', pel(1000), 'monstruos'),
  it('peste', 'zombi', 'Peste zombi', 'No muere ni lavándola', pel(1200), 'monstruos'),
  np('arcoiris', 'Peste arcoíris', 'Apesta de colores', pel(800), 'fiestas'),
  np('navidad', 'Peste navideña', 'Nadie la quiere de regalo', pel(800), 'fiestas'),
  np('calabaza', 'Peste calabaza', 'Truco y peste', pel(800), 'fiestas'),
  np('disco', 'Peste disco', 'Baila mientras apesta', pel(1500), 'fiestas'),
  np('pixel', 'Peste 8 bits', 'Game over', lvl(7), 'especiales'),
  np('pirata', 'Peste pirata', 'Al abordaje del cesto', pel(900), 'especiales'),
  np('robot', 'Peste robot', 'Olor programado', pel(1100), 'especiales'),
  np('galaxia', 'Peste galáctica', 'Apesta en todo el universo', pel(1300), 'especiales'),
  it('peste', 'dorada', 'Peste dorada', 'Apesta, pero con clase', lvl(15), 'lujo'),
  np('cristal', 'Peste de cristal', 'Brilla, apesta y no se rompe', lvl(18), 'lujo'),
  np('slime', 'Peste de slime dorado', 'Se pega a las manos… y brilla', pel(1600), 'slime'),
  np('mosca-dorada', 'Mosca dorada', 'Reto: terminar 50 veces con La Peste', reto, 'retos'),

  // ---------- Fondos de la tarjeta de perfil (dibujados con CSS: .fondo-<clave>) ----------
  it('fondo', 'crema', 'Crema', 'El de siempre, limpito', free, 'clasicos'),
  it('fondo', 'menta', 'Menta fresca', 'Huele a suavizante', free, 'clasicos', { fresh: true }),
  it('fondo', 'lavanda', 'Lavanda', 'Para una siesta entre sábanas', pel(300), 'clasicos', { fresh: true }),
  it('fondo', 'lunares', 'Lunares', 'Como tus calcetines de los domingos', pel(400), 'lavanderia', { fresh: true }),
  it('fondo', 'rayas', 'Rayas de caramelo', 'Dulce y a rayas', pel(500), 'dulces', { fresh: true }),
  it('fondo', 'atardecer', 'Atardecer', 'Melocotón, rosa y lavanda', pel(600), 'naturaleza', { fresh: true }),
  it('fondo', 'burbujas', 'Burbujas de jabón', 'Recién salido de la lavadora', pel(700), 'lavanderia', { fresh: true }),
  it('fondo', 'cuadros', 'Mantel de picnic', 'Cuadritos rojos y sol', lvl(5), 'naturaleza', { fresh: true }),
  it('fondo', 'nocturno', 'Cielo nocturno', 'Estrellas sobre el tendedero', lvl(10), 'espacio', { fresh: true }),
  it('fondo', 'arcade', 'Arcade', 'Cuadrícula de neón', pel(1200), 'gamer', { fresh: true }),
  it('fondo', 'galaxia', 'Galaxia', 'Apesta en todo el universo', pel(1400), 'espacio', { fresh: true }),
  it('fondo', 'slime', 'Slime dorado', 'Brilla y se pega', pel(1600), 'slime', { fresh: true }),
  it('fondo', 'oro', 'Oro puro', 'Solo para leyendas de la lavandería', lvl(20), 'lujo', { fresh: true }),

  it('fondo', 'limonada', 'Limonada', 'Fresca, con rodajas de limón', pel(450), 'dulces', { fresh: true }),
  it('fondo', 'chicle', 'Chicle', 'Rosa, morado y pegajoso', pel(500), 'dulces', { fresh: true }),
  it('fondo', 'sandia', 'Sandía', 'Con pepitas y todo', pel(600), 'naturaleza', { fresh: true }),
  it('fondo', 'oceano', 'Océano', 'Olas para lavar a mano', pel(800), 'naturaleza', { fresh: true }),
  it('fondo', 'bosque', 'Bosque', 'Pinos y luciérnagas', pel(1000), 'naturaleza', { fresh: true }),
  it('fondo', 'arcoiris', 'Arcoíris pastel', 'Todos los colores, muy suaves', pel(1500), 'brillo', { fresh: true }),
  it('fondo', 'peste', 'Nube de peste', 'Para quien se la llevó muchas veces', reto, 'retos', { fresh: true }),
  it('fondo', 'aurora', 'Aurora', 'Solo para quien juega todos los días', reto, 'retos', { fresh: true }),
  it('fondo', 'amanecer', 'Amanecer', 'Reto: registrarte 30 días', reto, 'retos', { fresh: true }),
  it('fondo', 'papel', 'Cuaderno', 'Hojas a rayas para tus apuntes de pares', pel(700), 'clasicos', { fresh: true }),
  it('fondo', 'jeans', 'Jeans', 'Mezclilla gastada de tanto lavar', pel(1000), 'clasicos', { fresh: true }),
  it('fondo', 'helado', 'Heladería', 'Rayas de sabores y chispitas', pel(1100), 'dulces', { fresh: true }),
  it('fondo', 'desierto', 'Dunas', 'Arena tibia al atardecer', pel(1300), 'naturaleza', { fresh: true }),
  it('fondo', 'tablero', 'Tablero', 'Cuadros para estrategas', pel(1500), 'gamer', { fresh: true }),
  it('fondo', 'hielo', 'Glaciar', 'Frío, azul y brillante', pel(1600), 'naturaleza', { fresh: true }),
  it('fondo', 'cerezo', 'Cerezo en flor', 'Pétalos rosas por todas partes', pel(1800), 'naturaleza', { fresh: true }),
  it('fondo', 'volcan', 'Volcán', 'Lava bajo tus pies', pel(2200), 'elementos', { fresh: true }),
  it('fondo', 'lavadora', 'Centrifugado', 'Da vueltas y vueltas', pel(2500), 'lavanderia', { fresh: true }),
  it('fondo', 'retro', 'Ochentero', 'Rejilla de neón y sol poniente', pel(3000), 'gamer', { fresh: true }),
  it('fondo', 'luciernagas', 'Noche de luciérnagas', 'Lucecitas en el jardín', pel(3200), 'naturaleza', { fresh: true }),
  it('fondo', 'ororosa', 'Oro rosa', 'Elegancia de joyería', pel(5000), 'lujo', { fresh: true }),
  it('fondo', 'diamante', 'Diamante', 'Facetas que reflejan todos los colores', pel(8000), 'lujo', { fresh: true }),
  it('fondo', 'matrix', 'Código verde', 'Lluvia de unos y ceros', lvl(25), 'gamer', { fresh: true }),
  it('fondo', 'nebulosa', 'Nebulosa', 'Polvo de estrellas de colores', lvl(30), 'espacio', { fresh: true }),
  it('fondo', 'podio', 'Podio de leyenda', 'Reto: salir primero 500 veces', reto, 'retos', { fresh: true }),
  it('fondo', 'tendedero', 'Tendedero', 'Reto: jugar 500 partidas', reto, 'retos', { fresh: true }),
  it('fondo', 'eterno', 'Arcoíris eterno', 'Reto: registrarte 100 días', reto, 'retos', { fresh: true }),

  // ---------- Títulos (salen bajo tu nombre en tu tarjeta de perfil) ----------
  tt('ninguno', 'Sin título', 'Solo tu nombre', free, 'clasicos'),
  tt('novato', 'Aprendiz de lavandería', 'Todos empezamos aquí', free, 'clasicos'),
  tt('calcetinero', 'Calcetinero', 'Le encantan los calcetines', pel(400), 'clasicos'),
  tt('suavizante', 'Huele a suavizante', 'Siempre limpito', pel(600), 'lavanderia'),
  tt('ninja', 'Ninja del cesto', 'Roba sin que lo veas', pel(1200), 'oficios'),
  tt('sospechoso', 'Sospechoso de siempre', 'Seguro que tiene La Peste', pel(1500), 'especiales'),
  tt('leyenda', 'Leyenda del tendedero', 'Todos hablan de sus pares', pel(5000), 'lujo'),
  tt('veterano', 'Veterano de la secadora', 'Ha visto girar mucha ropa', lvl(10), 'clasicos'),
  tt('maestro', 'Maestro de los pares', 'Nunca deja un calcetín solo', lvl(20), 'lujo'),
  tt('campeon', 'Campeón de la lavandería', 'Reto: salir primero 25 veces', reto, 'retos'),
  tt('incansable', 'Incansable', 'Reto: jugar 100 partidas', reto, 'retos'),
  tt('cazador', 'Cazador de pares', 'Reto: guardar 500 pares', reto, 'retos'),
  tt('iman', 'Imán de pestes', 'Reto: quedarte con La Peste 10 veces', reto, 'retos'),
  tt('constante', 'Nunca falta', 'Reto: jugar 7 días seguidos', reto, 'retos'),
  tt('puntual', 'Siempre puntual', 'Reto: registrarte 15 días', reto, 'retos'),
  tt('enciclopedia', 'Enciclopedia andante', 'Reto: registrar todos los calcetines de la Calcepedia', reto, 'retos'),
  tt('secadora', 'Rey de la secadora', 'Siempre sale calentito', pel(2500), 'lavanderia'),
  tt('misterioso', 'Calcetín misterioso', 'Nadie sabe dónde está su pareja', pel(3000), 'especiales'),
  tt('millonario', 'Millonario de pelusas', 'Tiene pelusas para regalar', pel(10000), 'lujo'),
  tt('sabio', 'Sabio de la lavandería', 'Conoce cada calcetín por su nombre', lvl(30), 'lujo'),
  tt('mitico', 'Mítico', 'Pocos llegan hasta aquí', lvl(40), 'lujo'),
  tt('rey-podio', 'Rey del podio', 'Reto: salir primero 250 veces', reto, 'retos'),
  tt('fiel', 'Fiel al tendedero', 'Reto: jugar 500 partidas', reto, 'retos'),
  tt('mil-pares', 'Mil pares', 'Reto: guardar 1000 pares', reto, 'retos'),
  tt('brillante', 'Coleccionista de brillos', 'Reto: conseguir 30 medias especiales', reto, 'retos'),
  tt('centenario', 'Cien días de lavandería', 'Reto: registrarte 100 días', reto, 'retos'),

  // ---------- Efectos de cartas (partículas sobre los dorsos en la mesa) ----------
  fx('ninguno', 'Sin efecto', 'Tus dorsos, tranquilos', free, 'clasicos'),
  fx('burbujas', 'Burbujas', 'Pompas de jabón que suben', lvl(3), 'lavanderia'),
  fx('destellos', 'Destellos', 'Brillitos que parpadean', pel(600), 'brillo'),
  fx('corazones', 'Corazones', 'Para que te roben con cariño', pel(900), 'fiestas'),
  fx('nieve', 'Nevada', 'Copos que caen despacio', lvl(8), 'naturaleza'),
  fx('brasas', 'Brasas', 'Chispas calientes que suben', pel(1800), 'elementos'),
  fx('estrellas', 'Lluvia de estrellas', 'Estrellas fugaces sobre tus calcetines', lvl(15), 'espacio'),
  fx('arcoiris', 'Aura arcoíris', 'Tus dorsos brillan de todos los colores', pel(2500), 'brillo'),
  fx('peste', 'Nube apestosa', 'Reto: terminar 100 veces con La Peste', reto, 'retos'),
  fx('confeti', 'Confeti', 'Reto: jugar 250 partidas', reto, 'retos'),
  fx('dorado', 'Polvo de oro', 'Reto: salir primero 100 veces', reto, 'retos'),
  fx('hojas', 'Hojas de otoño', 'Reto: registrarte 60 días', reto, 'retos'),
  fx('lluvia', 'Lluvia', 'Gotas que caen sin parar', pel(900), 'naturaleza'),
  fx('plumas', 'Plumas', 'Guerra de almohadas sobre la mesa', pel(1200), 'lavanderia'),
  fx('luciernagas', 'Luciérnagas', 'Lucecitas que flotan', pel(1400), 'naturaleza'),
  fx('pixeles', 'Lluvia de píxeles', 'Modo retro activado', pel(1500), 'gamer'),
  fx('musica', 'Notas musicales', 'Tus dorsos cantan', pel(1600), 'fiestas'),
  fx('petalos', 'Pétalos de cerezo', 'Primavera en la mesa', pel(2200), 'naturaleza'),
  fx('ondas', 'Ondas', 'Como una gota en el agua', pel(2800), 'lavanderia'),
  fx('matrix', 'Código verde', 'Unos y ceros que caen', pel(3500), 'gamer'),
  fx('fuego-azul', 'Fuego azul', 'Llamas frías que suben', pel(4000), 'elementos'),
  fx('mariposas', 'Mariposas', 'Revolotean sobre tus calcetines', pel(4500), 'naturaleza'),
  fx('diamantes', 'Lluvia de diamantes', 'Para presumir en cada robo', pel(6000), 'lujo'),
  fx('humo', 'Vapor de plancha', 'Recién planchado', lvl(22), 'lavanderia'),
  fx('galaxia', 'Remolino galáctico', 'Estrellas que giran a tu alrededor', lvl(30), 'espacio'),
  fx('rayos', 'Tormenta eléctrica', 'Reto: salir primero 250 veces', reto, 'retos'),
  fx('calcetines', 'Lluvia de calcetines', 'Reto: guardar 1000 pares', reto, 'retos'),
  fx('prisma', 'Prisma', 'Reto: conseguir 30 medias especiales', reto, 'retos'),
  fx('llama', 'Llama eterna', 'Reto: jugar 60 días seguidos', reto, 'retos'),

  // ---------- Lanzamiento: Pack Pijamada (premium; arte en art-src/PROMPTS-tienda.md) ----------
  it('avatar', 'sheep', 'Ovejita dormilona', 'Cuenta humanos para dormirse', prem('pijamada'), 'pijamada', { emoji: '@sheep', fresh: true }),
  it('avatar', 'teddy', 'Osito de peluche', 'Abrazos garantizados', prem('pijamada'), 'pijamada', { emoji: '@teddy', fresh: true }),
  it('avatar', 'pillow', 'Almohada', 'Siempre lista para la guerra', prem('pijamada'), 'pijamada', { emoji: '@pillow', fresh: true }),
  it('avatar', 'pjcat', 'Gato en pijama', 'Ronronea en franela', prem('pijamada'), 'pijamada', { emoji: '@pjcat', fresh: true }),
  it('avatar', 'slipper', 'Pantufla conejo', 'Suave por dentro, feroz por fuera', prem('pijamada'), 'pijamada', { emoji: '@slipper', fresh: true }),
  it('avatar', 'cocoa', 'Chocolate caliente', 'Con malvaviscos, claro', prem('pijamada'), 'pijamada', { emoji: '@cocoa', fresh: true }),
  it('avatar', 'lamp', 'Lámpara de lava', 'Burbujea toda la noche', prem('pijamada'), 'pijamada', { emoji: '@lamp', fresh: true }),
  it('avatar', 'sleepy', 'Mapache con antifaz', 'Duerme de día, roba calcetines de noche', prem('pijamada'), 'pijamada', { emoji: '@sleepy', fresh: true }),
  nb('pijama', 'Pijama de lunas', 'Rayas, lunas y bostezos', prem('pijamada'), 'pijamada'),
  nb('plumas', 'Guerra de almohadas', 'Vuelan plumas por todas partes', prem('pijamada'), 'pijamada'),
  nb('edredon', 'Edredón de estrellas', 'Hecho de retazos y abrazos', prem('pijamada'), 'pijamada'),
  nf('almohadas', 'Marco de almohadas', 'Aterrizaje suave', prem('pijamada'), 'pijamada'),
  nf('luces', 'Lucecitas', 'Como en el fuerte de sábanas', prem('pijamada'), 'pijamada'),
  nf('ovejas', 'Ovejas saltarinas', 'Una, dos, tres… zzz', prem('pijamada'), 'pijamada'),
  // ---- colección de lujo (art-src/PROMPTS-lujo.md): aparecen cuando exista su dibujo ----
  nb('obsidiana', 'Obsidiana', 'Negro brillante con filigrana de oro', pel(6000), 'lujo'),
  nb('marmol', 'Mármol y oro', 'Vetas doradas sobre piedra blanca', pel(4500), 'lujo'),
  nb('terciopelo', 'Terciopelo real', 'Bordado en oro con perlitas', pel(5000), 'lujo'),
  nb('zafiro', 'Zafiro', 'Azul profundo con líneas de plata', pel(5500), 'lujo'),
  nb('esmeralda', 'Esmeralda', 'Laca verde y abanicos dorados', pel(5500), 'lujo'),
  nb('rubi', 'Rubí', 'Laca roja con volutas de oro', pel(5500), 'lujo'),
  nb('perla', 'Nácar', 'Brilla con todos los colores', pel(7000), 'lujo'),
  nb('prisma', 'Cristal prisma', 'Rompe la luz en un arcoíris', lvl(35), 'lujo'),
  nb('engranajes', 'Relojería', 'Engranajes de latón que encajan', lvl(40), 'lujo'),
  nb('porcelana', 'Porcelana', 'Flores azules y borde dorado', pel(4000), 'lujo'),
  nb('holografico', 'Holográfico', 'Cambia de color al moverlo', pel(8000), 'lujo'),
  nb('dragon-oro', 'Escamas de dragón', 'Reto: guardar 2000 pares', reto, 'retos'),
  nb('corona-real', 'Corona real', 'Reto: salir primero 500 veces', reto, 'retos'),
  nb('constelacion', 'Constelaciones', 'Reto: registrarte 100 días', reto, 'retos'),
  nb('fenix', 'Plumas de fénix', 'Reto: jugar 100 días seguidos', reto, 'retos'),
  nb('leyenda', 'Leyenda', 'Reto: jugar 1000 partidas', reto, 'retos'),
  nf('aro-oro', 'Aro de oro', 'Oro pulido con laureles grabados', pel(4000), 'lujo'),
  nf('diamantes', 'Diamantes', 'Talla brillante sobre platino', pel(8000), 'lujo'),
  nf('perlas', 'Collar de perlas', 'Dos vueltas de perlas', pel(5000), 'lujo'),
  nf('zafiros', 'Zafiros', 'Plata, zafiros y estrellitas', pel(5500), 'lujo'),
  nf('rubies', 'Rubíes', 'Oro y rubíes', pel(5500), 'lujo'),
  nf('esmeraldas', 'Esmeraldas', 'Oro y esmeraldas', pel(5500), 'lujo'),
  nf('sol', 'Sol dorado', 'Rayos de oro todo alrededor', pel(6000), 'lujo'),
  nf('mandala', 'Mandala', 'Vitral de colores', pel(4500), 'lujo'),
  nf('planetas', 'Sistema solar', 'Planetas que giran a tu alrededor', lvl(35), 'lujo'),
  nf('copos', 'Copos de cristal', 'Nieve tallada a mano', pel(3500), 'lujo'),
  nf('vortice', 'Vórtice', 'Reto: conseguir 15 medias especiales', reto, 'retos'),
  nf('leyenda', 'Leyenda', 'Reto: jugar 1000 partidas', reto, 'retos'),
  nf('laurel', 'Laurel de campeón', 'Reto: salir primero 250 veces', reto, 'retos'),
  nf('corona-real', 'Corona real', 'Reto: salir primero 1000 veces', reto, 'retos'),
  nf('fenix', 'Fénix', 'Reto: jugar 100 días seguidos', reto, 'retos'),
  nf('reloj', 'Reloj antiguo', 'Las horas pasan a tu alrededor', lvl(40), 'lujo'),
  np('pijama', 'Peste en pijama', 'Apesta, pero con gorrito', prem('pijamada'), 'pijamada'),
  np('dormida', 'Peste dormilona', 'Ronca y apesta a la vez', prem('pijamada'), 'pijamada'),
  it('fondo', 'pijamada', 'Noche de pijamada', 'Zzz que flotan entre estrellas', prem('pijamada'), 'pijamada', { fresh: true }),

  // ---------- Reacciones ----------
  it('emotes', 'basicas', 'Reacciones básicas', '😂 🤢 😱 😏 🧦 👏 😭 🔥 🪰 💞', free, 'clasicos'),
  it('emotes', 'peste-total', 'Pack Peste Total', '🤮 💀 👑 🧼 🦨 🫠', pel(2500), 'especiales', was('peste-total')),
  it('emotes', 'chisme', 'Pack Chisme y burla', '👀 🫢 😝 🙄 🫵 🍿 🤡 🧂 🤫 🤦', pel(800), 'especiales', { fresh: true }),
  it('emotes', 'gestos', 'Pack Gestos', '👍 👎 🙏 💪 👋 🤞 🫶 🙌 🫡', pel(500), 'especiales', { fresh: true }),
  it('emotes', 'caritas', 'Pack Caritas', '😍 🥰 😜 😎 🥳 🥺 😬 😰 😤 😡 😴 😌 🤔 🤯', pel(700), 'especiales', { fresh: true }),
  it('emotes', 'jugadas', 'Pack Jugadas', '🐐 🎯 🚨 🦹 ⏰ 🏳️ 🎉', pel(600), 'especiales', { fresh: true }),
];

export interface Bundle {
  id: string;
  name: string;
  desc: string;
  usd: number;
  emoji: string;
}

/** Paquetes que se compran con dinero real (solo cosméticos: las pelusas no se venden, se ganan jugando). */
export const BUNDLES: Bundle[] = [
  {
    id: 'pijamada',
    name: 'Pack Pijamada',
    desc: '17 cosméticos: 8 avatares, 3 dorsos, 3 marcos, 2 Pestes y un fondo de perfil animado',
    usd: 4.99,
    emoji: '🌙',
  },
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
  // lo de un paquete premium que aún no sale a la venta tampoco se muestra suelto
  return ITEMS.filter((i) => i.category === category && hasArt(i) && (i.price.type !== 'premium' || bundleReady(i.price.bundle)));
}

export function getItem(id: string) {
  return ITEMS.find((i) => i.id === id);
}

export function bundleItems(bundle: string) {
  return ITEMS.filter((i) => (i.price.type === 'premium' && i.price.bundle === bundle) || i.was === bundle);
}

/** Un paquete sale a la venta cuando TODO lo que trae ya tiene dibujo (así nadie paga por algo invisible). */
export function bundleReady(bundle: string) {
  const items = bundleItems(bundle);
  return items.length > 0 && items.every(hasArt);
}

/** Estilos al azar para un bot: dorso, marco, Peste y fondo entre todo lo que tiene dibujo. */
export function randomBotCosmetics() {
  const pick = (c: Category) => {
    const xs = itemsOf(c);
    return xs[Math.floor(Math.random() * xs.length)]?.key;
  };
  return { back: pick('back') ?? 'cesto', frame: pick('frame') ?? 'none', peste: pick('peste') ?? 'clasica', fondo: pick('fondo') ?? 'crema' };
}

export const DEFAULT_EQUIPPED = {
  avatar: 'avatar:a0',
  back: 'back:cesto',
  frame: 'frame:none',
  peste: 'peste:clasica',
  fondo: 'fondo:crema',
  titulo: 'titulo:ninguno',
  efecto: 'efecto:ninguno',
};
/** Fondos oscuros: la tarjeta usa letra clara. */
export const DARK_FONDOS = new Set(['nocturno', 'arcade', 'galaxia', 'pijamada', 'bosque', 'peste', 'aurora', 'jeans', 'volcan', 'retro', 'luciernagas', 'matrix', 'nebulosa', 'podio']);

/** Texto del título que se muestra (nada si es «Sin título»). */
export function titleText(id: string | null | undefined): string | null {
  const i = id ? getItem(id.includes(':') ? id : `titulo:${id}`) : undefined;
  return i && i.category === 'titulo' && i.key !== 'ninguno' ? i.name : null;
}
export type Equipped = typeof DEFAULT_EQUIPPED;
