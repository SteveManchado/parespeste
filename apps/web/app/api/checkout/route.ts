import { BUNDLES } from '@/lib/cosmetics';

// Inicia el pago de un paquete premium.
// Se conecta a un proveedor (Lemon Squeezy, Paddle, Mercado Pago, Stripe…) según PAYMENT_PROVIDER.
// Hasta configurarlo, responde que la tienda premium aún no está activa.
export async function POST(req: Request) {
  const { bundle } = (await req.json().catch(() => ({}))) as { bundle?: string; user?: string | null };
  const b = BUNDLES.find((x) => x.id === bundle);
  if (!b) return Response.json({ error: 'Paquete desconocido' }, { status: 400 });

  const provider = process.env.PAYMENT_PROVIDER;
  if (!provider) {
    return Response.json({ error: 'La tienda premium abrirá muy pronto. ¡Gracias por tu interés! 💚' }, { status: 501 });
  }
  // TODO: crear la sesión de pago en el proveedor elegido y devolver { url }.
  return Response.json({ error: `Proveedor ${provider} aún no implementado` }, { status: 501 });
}
