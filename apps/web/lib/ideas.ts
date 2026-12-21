'use client';

// Ideas de la comunidad (/ideas): leer, proponer, apoyar y borrar la tuya.
// Todo pasa por las funciones de Supabase (ver supabase/schema.sql), que ponen los límites.
import { supa } from './auth';

export type IdeaKind = 'idea' | 'mejora' | 'modo' | 'arte' | 'otro';
export type IdeaStatus = 'nueva' | 'pensando' | 'planeada' | 'hecha' | 'descartada';

export const IDEA_KINDS: { key: IdeaKind; label: string; icon: string }[] = [
  { key: 'idea', label: 'Idea', icon: '💡' },
  { key: 'mejora', label: 'Mejora', icon: '🔧' },
  { key: 'modo', label: 'Modo de juego', icon: '🎲' },
  { key: 'arte', label: 'Arte y calcetines', icon: '🎨' },
  { key: 'otro', label: 'Otra cosa', icon: '🧺' },
];

export const IDEA_STATUS: Record<IdeaStatus, { label: string; icon: string }> = {
  nueva: { label: 'Nueva', icon: '🆕' },
  pensando: { label: 'Lo estamos pensando', icon: '🤔' },
  planeada: { label: 'En camino', icon: '🛠️' },
  hecha: { label: '¡Hecha!', icon: '✅' },
  descartada: { label: 'Descartada', icon: '🫧' },
};

export interface Idea {
  id: number;
  created_at: string;
  title: string;
  body: string;
  kind: IdeaKind;
  status: IdeaStatus;
  /** respuesta del equipo */
  note: string | null;
  votes: number;
  voted: boolean;
  mine: boolean;
  /** solo si quien la propuso tiene el perfil abierto (o eres tú) */
  author_uid: string | null;
  author_name: string | null;
  author_avatar: string | null;
  author_frame: string | null;
}

/** null = sin cuentas o falló (el mensaje de error, en español, se traduce al mostrarlo) */
export async function listIdeas(): Promise<{ ideas: Idea[] } | { error: string }> {
  const sb = supa();
  if (!sb) return { error: 'off' };
  const { data, error } = await sb.rpc('ideas_list');
  if (error) return { error: error.message };
  return { ideas: (data ?? []) as Idea[] };
}

export async function postIdea(title: string, body: string, kind: IdeaKind): Promise<{ id: number } | { error: string }> {
  const sb = supa();
  if (!sb) return { error: 'off' };
  const { data, error } = await sb.rpc('idea_post', { t: title, b: body, k: kind });
  if (error) return { error: error.message };
  return { id: data as number };
}

export async function voteIdea(id: number, up: boolean): Promise<{ votes: number } | { error: string }> {
  const sb = supa();
  if (!sb) return { error: 'off' };
  const { data, error } = await sb.rpc('idea_vote', { iid: id, up });
  if (error) return { error: error.message };
  return { votes: data as number };
}

export async function deleteIdea(id: number): Promise<boolean> {
  const sb = supa();
  if (!sb) return false;
  const { data, error } = await sb.rpc('idea_delete', { iid: id });
  return !error && !!data;
}
