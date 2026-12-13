import { SUPABASE_URL } from '@/lib/config';
import { bundleForPrice } from '@/lib/payments';
import { verifyPaddle } from '@/lib/paddleSignature';

// Aviso de pago de Paddle (webhook). Paddle lo envía al confirmarse un pago o un reembolso.
// - Comprueba la firma con PADDLE_WEBHOOK_SECRET (si no cuadra, se ignora).
// - transaction.completed  → registra la compra en `purchases` (Supabase) y el juego entrega el paquete.
// - reembolso total o contracargo aprobado → borra esa compra (el paquete deja de contar).
// Variables SOLO del servidor (Vercel → Settings → Environment Variables, nunca NEXT_PUBLIC_):
//   PADDLE_WEBHOOK_SECRET, SUPABASE_SERVICE_ROLE_KEY

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function db(path: string, init: RequestInit) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const headers: Record<string, string> = { apikey: key, 'Content-Type': 'application/json', ...(init.headers as Record<string, string>) };
  // las claves antiguas (JWT) también van en Authorization; las nuevas «sb_secret_…» solo en apikey
  if (!key.startsWith('sb_')) headers.Authorization = `Bearer ${key}`;
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}

interface PaddleEvent {
  event_type?: string;
  data?: {
    id?: string;
    status?: string;
    action?: string;
    type?: string;
    transaction_id?: string;
    currency_code?: string;
    custom_data?: { user_id?: string } | null;
    items?: { price?: { id?: string } }[];
    details?: { totals?: { grand_total?: string } };
  };
}

export async function POST(req: Request) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!secret || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new Response('Pagos no configurados', { status: 501 });

  const raw = await req.text();
  if (!verifyPaddle(raw, req.headers.get('paddle-signature'), secret)) return new Response('Firma inválida', { status: 401 });

  let ev: PaddleEvent;
  try {
    ev = JSON.parse(raw);
  } catch {
    return new Response('JSON inválido', { status: 400 });
  }
  const d = ev.data ?? {};

  if (ev.event_type === 'transaction.completed' && d.id) {
    const user = d.custom_data?.user_id ?? '';
    if (!UUID_RE.test(user)) {
      console.error('[pagos] transacción sin cuenta de jugador', d.id);
      return new Response('ok'); // no hay a quién entregarla: revísala en Paddle
    }
    const bundles = [...new Set((d.items ?? []).map((i) => bundleForPrice(i.price?.id ?? '')).filter((b): b is string => !!b))];
    if (!bundles.length) {
      console.error('[pagos] precio desconocido en', d.id);
      return new Response('ok');
    }
    const total = Number(d.details?.totals?.grand_total);
    const rows = bundles.map((bundle) => ({
      user_id: user,
      bundle,
      provider: 'paddle',
      provider_ref: `${d.id}:${bundle}`,
      amount_cents: bundles.length === 1 && Number.isFinite(total) ? Math.round(total) : null,
      currency: d.currency_code ?? null,
    }));
    const res = await db('purchases?on_conflict=provider_ref', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(rows),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error('[pagos] no se pudo registrar', d.id, res.status, body);
      // cuenta inexistente (borrada): no sirve reintentar
      if (res.status === 409 || body.includes('23503')) return new Response('ok');
      return new Response('Error al registrar', { status: 500 }); // Paddle lo reintenta
    }
    return new Response('ok');
  }

  // Reembolso total o contracargo aprobado: el paquete deja de contar.
  if ((ev.event_type === 'adjustment.created' || ev.event_type === 'adjustment.updated') && d.transaction_id && d.status === 'approved') {
    const revoke = d.action === 'chargeback' || (d.action === 'refund' && d.type === 'full');
    if (revoke) {
      const res = await db(`purchases?provider=eq.paddle&provider_ref=like.${encodeURIComponent(`${d.transaction_id}:`)}*`, {
        method: 'DELETE',
        headers: { Prefer: 'return=minimal' },
      });
      if (!res.ok) return new Response('Error al retirar', { status: 500 });
    }
  }

  return new Response('ok');
}
