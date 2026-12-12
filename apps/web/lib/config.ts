export const PARTY_HOST = process.env.NEXT_PUBLIC_PARTY_HOST || '127.0.0.1:1999';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
export const GAME_NAME = 'ParesPeste';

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
