// Valores públicos (no son secretos): en producción ya vienen puestos y no hace falta
// configurar variables en Vercel. Se pueden sobreescribir con NEXT_PUBLIC_PARTY_HOST / NEXT_PUBLIC_SITE_URL.
const isProd = process.env.NODE_ENV === 'production';
export const PARTY_HOST = process.env.NEXT_PUBLIC_PARTY_HOST || (isProd ? 'parespeste-salas.v3d1.com' : '127.0.0.1:1999');
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || (isProd ? 'https://parespeste.v3d1.com' : 'http://localhost:3000');
export const GAME_NAME = 'ParesPeste';

// Responsable legal (lo exige Paddle en los términos). Debe coincidir con el nombre verificado en Paddle.
export const STUDIO = 'V3D1';
export const LEGAL_OWNER = 'Steven Arias';
/** Correo de la página de Contacto (se puede cambiar sin tocar código con NEXT_PUBLIC_CONTACT_EMAIL). */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'info@v3d1.com';
export const LEGAL_COUNTRY = 'Colombia';

// Supabase (cuentas). La URL y la clave «anon» son públicas por diseño: la seguridad la dan las
// reglas RLS de supabase/schema.sql. Vacías = cuentas desactivadas (se juega como invitado).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://sjrpaskhurethlwfjoai.supabase.co';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_E5NzqC8C7ApIycoP9LF_Cg_VH_17DGf';

// Google AdSense: el ID de editor es público (también está en v3d1.com/ads.txt).
// Solo se carga en producción para no generar visitas inválidas al probar en local.
export const ADSENSE_PUB = 'ca-pub-4325671609150427';
/**
 * Interruptor general de anuncios. Apagados por ahora: el sitio está en el plan gratis de Vercel,
 * que no permite uso comercial. Para volver a mostrarlos, ponlo en true (y pasa a Vercel Pro).
 */
export const ADS_ON = false;
export const ADSENSE_CLIENT = ADS_ON ? process.env.NEXT_PUBLIC_ADSENSE_CLIENT || (isProd ? ADSENSE_PUB : '') : '';

export function isLocalHost(host: string) {
  return /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.)/.test(host);
}

export function apiUrl(path: string) {
  const proto = isLocalHost(PARTY_HOST) ? 'http' : 'https';
  return `${proto}://${PARTY_HOST}${path}`;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newRoomCode() {
  let s = '';
  for (let i = 0; i < 5; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}

export function normalizeCode(s: string) {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
}
