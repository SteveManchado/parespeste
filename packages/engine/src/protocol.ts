import type { Cosmetics, FreePos, Layout, PublicView, Phase, Settings } from './game';

export type ClientMsg =
  | { t: 'hello'; name: string; avatar: string; cosmetics: Cosmetics; layout?: Layout; pub?: boolean; scene?: string; token?: string; watch?: boolean; fav?: string; legends?: string[]; moveFrom?: string }
  | { t: 'sit' }
  | { t: 'settings'; patch: Partial<Settings> }
  /** cosmetics: estilos al azar que elige quien lo añade (el cliente conoce el catálogo) */
  | { t: 'addBot'; cosmetics?: Cosmetics }
  | { t: 'kick'; id: string }
  /** Mover a un jugador una silla a la izquierda (-1) o a la derecha (1). */
  | { t: 'seat'; id: string; dir: number }
  /** el anfitrión le cede el puesto a otra persona de la sala */
  | { t: 'host'; id: string }
  | { t: 'start' }
  /** El anfitrión termina la partida en curso y todos vuelven a la sala de espera. */
  | { t: 'abort' }
  | { t: 'ready' }
  | { t: 'lobbyReady'; on: boolean }
  | { t: 'cancelStart' }
  | { t: 'pause' }
  | { t: 'resume' }
  | { t: 'steal'; index: number }
  | { t: 'aim'; index: number | null }
  | { t: 'pair'; a: string; b: string }
  | { t: 'draw' }
  | { t: 'end' }
  | { t: 'reorder'; order: string[] }
  | { t: 'shuffle' }
  | { t: 'layout'; layout: Layout }
  | { t: 'offer'; index: number | null; card?: string | null }
  /** Forma libre: dónde quedó cada calcetín (x, y entre 0 y 1) y, si lo giraste, el ángulo. */
  | { t: 'arrange'; pos: Record<string, FreePos> }
  /** Quien va a ser robado terminó de ordenar su mano: ya le pueden robar. */
  | { t: 'arrangeReady' }
  /** Modo arcade: usar tu suavizante en lugar de robar (Genio: 3 calcetines tuyos; Gancho: a quién). */
  | { t: 'item'; cards?: string[]; target?: string; to?: 'player' | 'pile' }
  /** Modo arcade: robarle el suavizante a quien te toca robar, en lugar de un calcetín. */
  | { t: 'grab' }
  /** Modo arcade: con el Gancho lanzado, el calcetín que te llevas del cesto de tu objetivo. */
  | { t: 'hookPick'; card: string }
  | { t: 'chat'; text: string }
  | { t: 'emote'; emote: string }
  /** Radio: un mensaje de voz ya grabado (audio en base64, como mucho RADIO_MAX_MS). */
  | { t: 'radio'; audio: string; mime: string; ms: number }
  /** Radio: empiezo o dejo de grabar (los demás ven un punto rojo en tu foto). */
  | { t: 'radioRec'; on: boolean }
  | { t: 'leave' }
  /** Reporte de fallo: el servidor guarda la partida completa con este id (el jugador no la ve). */
  | { t: 'bugReport'; id: string };

export interface ChatMsg {
  id: number;
  from: string;
  name: string;
  avatar: string;
  text: string;
  at: number;
  system?: boolean;
}

export type ServerMsg =
  | { t: 'state'; view: PublicView; serverNow: number }
  | { t: 'chat'; msgs: ChatMsg[] }
  | { t: 'error'; error: string }
  | { t: 'emote'; from: string; emote: string }
  | { t: 'radio'; from: string; audio: string; mime: string; ms: number }
  | { t: 'radioRec'; from: string; on: boolean }
  /** Ya estás en otra sala (solo se puede estar en una a la vez): vuelve a ella o sal de ella para entrar aquí. */
  | { t: 'elsewhere'; code: string }
  /** Entraste a otra sala (desde aquí o desde otro dispositivo): saliste de esta. */
  | { t: 'moved'; to: string }
  | { t: 'peek'; room: RoomPeek }
  | { t: 'joinError'; error: string }
  /** Tu cuenta entró a esta sala desde otro dispositivo: ese ocupa tu lugar y este queda fuera. */
  | { t: 'replaced' }
  /** El anfitrión te sacó de la sala: ya no puedes volver a entrar en ella. */
  | { t: 'kicked' };

/** Lo que ve quien todavía no entró (para elegir nombre e ícono). */
export interface RoomPeek {
  phase: Phase;
  players: number;
  max: number;
  /** account: la cuenta de quien lo tiene (si es la tuya, desde otro dispositivo, no te lo quita). */
  taken: { avatar: string; name: string; account?: string }[];
  /** Se puede entrar solo a mirar. */
  spectate?: boolean;
  /** Ya estás dentro de esta sala (ausente): al abrirla vuelves solo. */
  member?: boolean;
}

/** Radio: duración máxima de un mensaje de voz y tamaño máximo (en caracteres base64). */
export const RADIO_MAX_MS = 10_000;
export const RADIO_MAX_B64 = 240_000;
export const RADIO_MIMES = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/mpeg'];

export const EMOTES = ['😂', '🤢', '😱', '😏', '🧦', '👏', '😭', '🔥', '🪰', '💞'];
/** Emotes que se desbloquean en la tienda (pack "Peste Total"). */
export const PREMIUM_EMOTES = ['🤮', '💀', '👑', '🧼', '🦨', '🫠'];
/** Emotes de los packs que se compran con pelusas en la tienda (el servidor solo comprueba que existan). */
export const PACK_EMOTES = [
  // Chisme y burla
  '👀', '🫢', '😝', '🙄', '🫵', '🍿', '🤡', '🧂', '🤫', '🤦',
  // Gestos
  '👍', '👎', '🙏', '💪', '👋', '🤞', '🫶', '🙌', '🫡',
  // Caritas
  '😍', '🥰', '😜', '😎', '🥳', '🥺', '😬', '😰', '😤', '😡', '😴', '😌', '🤔', '🤯',
  // Jugadas
  '🐐', '🎯', '🚨', '🦹', '⏰', '🏳️', '🎉',
];
export const ALL_EMOTES = [...EMOTES, ...PREMIUM_EMOTES, ...PACK_EMOTES];

export interface RoomSummary {
  code: string;
  host: string;
  players: number;
  max: number;
  phase: string;
  updatedAt: number;
  /** Partida en curso que se puede mirar (sala pública con espectadores). */
  watch?: boolean;
  /** Cuántos la están mirando. */
  watchers?: number;
}
