'use client';

import { useSyncExternalStore } from 'react';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { ITEMS, bundleItems } from './cosmetics';
import { ADMIN_PASS, getProfile, grantItems, onProfileSaved, replaceProfile, startGuestProfile, type Profile } from './profile';
import { resolveLang } from './i18n';
import { getSettings } from './settings';

// Cuentas con Supabase. El perfil (nivel, pelusas, cosméticos…) se guarda en la tabla
// `profiles` y las compras premium en `purchases` (solo el servidor de pagos puede escribirla).

export const authEnabled = !!(SUPABASE_URL && SUPABASE_ANON_KEY);

let client: SupabaseClient | null = null;
export function supa(): SupabaseClient | null {
  if (!authEnabled || typeof window === 'undefined') return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true, storageKey: 'pp_auth' },
    });
  }
  return client;
}

interface AuthState {
  ready: boolean;
  user: User | null;
  syncing: boolean;
  error: string | null;
}

let state: AuthState = { ready: !authEnabled, user: null, syncing: false, error: null };
/** Lo que vio el servidor: al hidratar hay que pintar lo mismo, aunque en el cliente la sesión ya esté lista */
const SERVER_STATE: AuthState = { ...state };
const listeners = new Set<() => void>();
const set = (patch: Partial<AuthState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

// ---------- sincronización del perfil ----------
type CloudData = Omit<Profile, 'secret' | 'admin' | 'account'>;

// El pase de admin nunca se sube: solo cuenta si está en `purchases`, que los jugadores no pueden escribir.
const toCloud = (p: Profile): CloudData => {
  const { secret: _secret, admin: _admin, account: _account, ...rest } = p;
  return rest;
};

const PREMIUM = new Set(ITEMS.filter((i) => i.price.type === 'premium').map((i) => i.id));

let pushTimer: ReturnType<typeof setTimeout> | null = null;
let syncedUser: string | null = null;

async function push(p: Profile) {
  const sb = supa();
  if (!sb || !syncedUser) return;
  const { error } = await sb.from('profiles').upsert({ id: syncedUser, username: p.name.slice(0, 16) || null, data: toCloud(p), updated_at: new Date().toISOString() });
  if (error) set({ error: error.message });
}

onProfileSaved((p) => {
  if (!syncedUser) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => push(p), 1200);
});

async function pull(user: User) {
  const sb = supa();
  if (!sb) return;
  set({ syncing: true, error: null });
  try {
    const [{ data: row, error: e1 }, { data: buys }] = await Promise.all([
      sb.from('profiles').select('data').eq('id', user.id).maybeSingle(),
      sb.from('purchases').select('bundle').eq('user_id', user.id),
    ]);
    if (e1) throw e1;
    const bundles = (buys ?? []).map((b: { bundle: string }) => b.bundle);
    const paid = new Set(bundles.flatMap((b) => bundleItems(b).map((i) => i.id)));
    const admin = bundles.includes(ADMIN_PASS);
    const local = getProfile();
    if (row?.data) {
      const remote = row.data as Partial<CloudData>;
      // Los objetos premium solo cuentan si hay una compra registrada por el servidor.
      const owned = Array.from(new Set([...(remote.owned ?? []).filter((id) => !PREMIUM.has(id)), ...paid]));
      syncedUser = user.id;
      replaceProfile({ ...local, ...remote, owned, admin, secret: local.secret, account: user.id } as Profile);
    } else {
      // Primera vez: el progreso de invitado pasa a la cuenta.
      const fromMeta = (user.user_metadata?.name as string | undefined)?.slice(0, 16);
      syncedUser = user.id;
      const owned = Array.from(new Set([...local.owned.filter((id) => !PREMIUM.has(id)), ...paid]));
      replaceProfile({ ...local, owned, admin, name: fromMeta || local.name, account: user.id });
      await push(getProfile());
    }
  } catch (e) {
    set({ error: e instanceof Error ? e.message : String(e) });
  } finally {
    set({ syncing: false });
  }
}

let started = false;
function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  const sb = supa();
  if (!sb) return;
  sb.auth.onAuthStateChange((event, session) => {
    const user = session?.user ?? null;
    const changed = user?.id !== state.user?.id;
    set({ user, ready: true });
    if (user && (changed || event === 'SIGNED_IN') && syncedUser !== user.id) void pull(user);
    if (!user) {
      syncedUser = null;
      // Sin sesión (saliste, aquí o en otra pestaña, o caducó): lo de la cuenta no se queda a la vista
      forgetAccount();
    }
  });
}

export function useAuth(): AuthState {
  return useSyncExternalStore(
    (cb) => {
      start();
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => SERVER_STATE,
  );
}

// ---------- acciones ----------
const redirect = () => `${window.location.origin}/cuenta`;

export async function signUp(email: string, password: string, name: string) {
  const sb = supa();
  if (!sb) return { error: 'off' };
  const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect(), data: { name, lang: resolveLang(getSettings().lang) } } });
  return { error: error?.message ?? null, needsConfirm: !data.session };
}

export async function signIn(email: string, password: string) {
  const sb = supa();
  if (!sb) return { error: 'off' };
  const { error } = await sb.auth.signInWithPassword({ email, password });
  return { error: error?.message ?? null };
}

export async function signInWithGoogle() {
  const sb = supa();
  if (!sb) return { error: 'off' };
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect() } });
  return { error: error?.message ?? null };
}

export async function sendReset(email: string) {
  const sb = supa();
  if (!sb) return { error: 'off' };
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${redirect()}?reset=1` });
  return { error: error?.message ?? null };
}

export async function updatePassword(password: string) {
  const sb = supa();
  if (!sb) return { error: 'off' };
  const { error } = await sb.auth.updateUser({ password });
  return { error: error?.message ?? null };
}

/** Vuelve a leer tus compras (tras pagar) y entrega lo nuevo. Devuelve los paquetes que tienes. */
export async function refreshPurchases(): Promise<string[]> {
  const sb = supa();
  if (!sb || !state.user) return [];
  const { data } = await sb.from('purchases').select('bundle').eq('user_id', state.user.id);
  const bundles = (data ?? []).map((b: { bundle: string }) => b.bundle);
  grantItems(bundles.flatMap((b) => bundleItems(b).map((i) => i.id)));
  return bundles;
}

/** El perfil en pantalla era de una cuenta que ya no está: empieza un invitado nuevo. */
function forgetAccount() {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
  if (getProfile().account) startGuestProfile();
}

export async function signOut() {
  const sb = supa();
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
    await push(getProfile());
  }
  syncedUser = null;
  const before = getProfile();
  // 'local': sales solo en este dispositivo (no en tu celular ni en otros), y la sesión se borra
  // de aquí aunque falle la conexión.
  await sb?.auth.signOut({ scope: 'local' });
  // Tu perfil queda guardado en la cuenta; aquí empieza un invitado nuevo para que se note que saliste.
  forgetAccount();
  if (getProfile() === before) startGuestProfile();
  set({ user: null, error: null });
}
