'use client';

import { PADDLE_ENV, PADDLE_TOKEN, priceFor } from './payments';

// Carga Paddle.js solo cuando alguien va a pagar y abre su ventana de pago encima de la tienda.

interface PaddleEvent {
  name?: string;
}
interface PaddleJs {
  Environment: { set(env: string): void };
  Initialize(o: { token: string; eventCallback?: (e: PaddleEvent) => void }): void;
  Checkout: {
    open(o: {
      items: { priceId: string; quantity: number }[];
      customer?: { email: string };
      customData?: Record<string, string>;
      settings?: Record<string, unknown>;
    }): void;
  };
}

let loading: Promise<PaddleJs> | null = null;
let onEvent: ((e: PaddleEvent) => void) | null = null;

function load(): Promise<PaddleJs> {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
    s.async = true;
    s.onload = () => {
      const P = (window as unknown as { Paddle?: PaddleJs }).Paddle;
      if (!P) return reject(new Error('Paddle no cargó'));
      if (PADDLE_ENV === 'sandbox') P.Environment.set('sandbox');
      P.Initialize({ token: PADDLE_TOKEN, eventCallback: (e) => onEvent?.(e) });
      resolve(P);
    };
    s.onerror = () => {
      loading = null;
      reject(new Error('Paddle no cargó'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export async function openCheckout(o: {
  bundle: string;
  userId: string;
  email?: string | null;
  lang: string;
  dark: boolean;
  /** se llama cuando Paddle confirma el pago en la ventana (la entrega llega por el aviso de pago) */
  onPaid: () => void;
  onClosed?: () => void;
}) {
  const priceId = priceFor(o.bundle);
  if (!priceId) throw new Error('sin precio');
  const P = await load();
  onEvent = (e) => {
    if (e.name === 'checkout.completed') o.onPaid();
    if (e.name === 'checkout.closed') o.onClosed?.();
  };
  P.Checkout.open({
    items: [{ priceId, quantity: 1 }],
    customer: o.email ? { email: o.email } : undefined,
    // a quién se le entrega la compra (el paquete se deduce del precio, no de aquí)
    customData: { user_id: o.userId },
    settings: { displayMode: 'overlay', locale: o.lang, theme: o.dark ? 'dark' : 'light', allowLogout: false },
  });
}
