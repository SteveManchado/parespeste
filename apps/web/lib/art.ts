// Qué ilustración (public/art) corresponde a cada emoji de avatar o reacción.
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
};

/** Marcos de avatar con ilustración. */
export const FRAME_ART = new Set(['madera', 'burbujas', 'arcoiris', 'corona', 'neon']);

/** Estilos de La Peste con ilustración propia (la clásica usa el calcetín normal). */
export const PESTE_ART = new Set(['zombi', 'radiactiva', 'dorada']);
