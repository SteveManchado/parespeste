// Webhook del proveedor de pagos: confirma la compra y entrega los cosméticos.
// Para activarlo hace falta: proveedor de pagos + base de datos de cuentas (ver README).
export async function POST() {
  if (!process.env.PAYMENT_WEBHOOK_SECRET) return new Response('Pagos no configurados', { status: 501 });
  // TODO: verificar firma con PAYMENT_WEBHOOK_SECRET, registrar la compra y otorgar los objetos a la cuenta.
  return new Response('ok');
}
