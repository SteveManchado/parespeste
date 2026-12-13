// Pagos con Paddle (vendedor oficial: cobra, maneja los impuestos de cada país y te paga).
// Todo esto es público por diseño: el token de cliente de Paddle y los IDs de precio.
// Lo secreto (firma del aviso de pago y clave service_role de Supabase) solo vive en el
// servidor: ver app/api/webhooks/payments/route.ts y supabase/PAGOS.md.

export const PADDLE_ENV: 'sandbox' | 'production' = process.env.NEXT_PUBLIC_PADDLE_ENV === 'production' ? 'production' : 'sandbox';
export const PADDLE_TOKEN = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? '';

/** Paquete del juego -> ID de precio en Paddle («pri_…»). Ej.: {"peste-total":"pri_01…","neon":"pri_01…"} */
function parsePrices(): Record<string, string> {
  try {
    const raw = JSON.parse(process.env.NEXT_PUBLIC_PADDLE_PRICES || '{}') as Record<string, unknown>;
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === 'string' && /^pri_[a-z0-9]+$/i.test(v))) as Record<string, string>;
  } catch {
    return {};
  }
}
export const PADDLE_PRICES = parsePrices();

/** ¿Se puede pagar? (hay token y al menos un precio configurado) */
export const paymentsOn = !!PADDLE_TOKEN && Object.keys(PADDLE_PRICES).length > 0;

export const priceFor = (bundle: string): string | null => PADDLE_PRICES[bundle] ?? null;

/** Al revés: qué paquete es un precio de Paddle. El aviso de pago SOLO se fía de esto, nunca de lo que mande el navegador. */
export const bundleForPrice = (priceId: string): string | null => Object.entries(PADDLE_PRICES).find(([, p]) => p === priceId)?.[0] ?? null;
