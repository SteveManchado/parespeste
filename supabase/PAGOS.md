# Cobrar los paquetes premium con Paddle

Paddle es el **vendedor oficial** (*merchant of record*): cobra en todo el mundo (tarjeta,
PayPal, Apple Pay, Google Pay…), calcula y paga los impuestos de cada país, gestiona
reembolsos y contracargos, y te transfiere lo vendido. Tú no tienes que registrarte en cada país.

Cómo funciona en el juego:
1. En la tienda, el jugador (con su cuenta iniciada) pulsa el precio de un paquete y se abre
   la ventana de pago de Paddle encima de la página.
2. Al confirmarse el pago, Paddle avisa a `https://parespeste.v3d1.com/api/webhooks/payments`.
   Ese aviso viene firmado; el servidor comprueba la firma y guarda la compra en
   `purchases` de Supabase. El paquete se deduce del **precio** de Paddle, nunca de lo que
   mande el navegador.
3. La tienda espera unos segundos a que aparezca la compra y entrega los objetos.
4. Si haces un reembolso total o hay un contracargo, el aviso borra esa compra y el paquete
   deja de contar.

Las pelusas **no se venden**: solo se ganan jugando.

## 1. Primero en modo de prueba (sandbox)

En <https://sandbox-vendors.paddle.com> (cuenta de prueba, separada de la real):

1. **Productos.** Catalog → Products: crea un producto por paquete y, dentro, un precio
   **único** (no suscripción) en USD. Copia el ID de cada precio (`pri_…`).
   Paquetes del juego (ID → nombre):
   - `peste-total` → Pack Peste Total
   - `neon` → Pack Arcade Neón
   - `fiesta` → Pack Fiesta
   - `dorado` → Dorso de Oro
   - `apoyo` → Invítame un café
2. **Token de cliente.** Developer tools → Authentication → Client-side tokens: crea uno
   (empieza por `test_`). Es público, va en la web.
3. **Aviso de pago.** Developer tools → Notifications → New destination:
   - URL: `https://parespeste.v3d1.com/api/webhooks/payments`
   - Eventos: `transaction.completed`, `adjustment.created`, `adjustment.updated`
   - Copia la **clave secreta** del destino (secret key). Es secreta.
4. **Dominio.** Checkout → Website approval / Default payment link: añade
   `https://parespeste.v3d1.com` (Paddle solo abre el pago en dominios aprobados).

## 2. Variables en Vercel

Vercel → tu proyecto → Settings → Environment Variables:

| Variable | Valor | ¿Secreta? |
| --- | --- | --- |
| `NEXT_PUBLIC_PADDLE_ENV` | `sandbox` (luego `production`) | no |
| `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | `test_…` (luego `live_…`) | no |
| `NEXT_PUBLIC_PADDLE_PRICES` | `{"peste-total":"pri_…","neon":"pri_…","fiesta":"pri_…","dorado":"pri_…","apoyo":"pri_…"}` | no |
| `PADDLE_WEBHOOK_SECRET` | la clave secreta del paso 1.3 | **sí** |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → *secret* | **sí** |

- Las dos secretas **nunca** llevan `NEXT_PUBLIC_` y no se pegan en el código ni en chats.
- La clave `service_role`/*secret* de Supabase salta las reglas RLS: solo la usa el aviso de
  pago, en el servidor, para escribir en `purchases`.
- Tras guardarlas, vuelve a desplegar (Deployments → Redeploy).

## 3. Probar

1. Entra con tu cuenta en la tienda y compra un paquete. Usa las tarjetas de prueba que
   indica la documentación de Paddle (*sandbox test cards*): no se cobra nada.
2. A los pocos segundos debe aparecer «¡… es tuyo!». En Supabase verás la fila en `purchases`
   con `provider = paddle`.
3. Haz un reembolso total desde Paddle (Transactions → la compra → Refund): la fila se borra
   y, al recargar, el paquete vuelve a estar a la venta.
4. Si algo falla: Paddle → Notifications → el destino → ver los intentos; y en Vercel →
   Logs, busca `[pagos]`.

## 4. Pasar a real

1. Crea la cuenta real en <https://vendors.paddle.com> y pasa su revisión. Suelen pedir:
   tu identidad, la web en marcha con precios visibles, términos, privacidad y política de
   reembolsos. Si preguntan, aclara que vendes **cosméticos de tu propio juego**.
2. Repite el paso 1 en la cuenta real (productos, token `live_…`, destino del aviso, dominio).
3. Cambia las variables de Vercel a los valores reales y `NEXT_PUBLIC_PADDLE_ENV=production`.

Sin `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` o sin precios, la tienda sigue mostrando «La tienda premium
abrirá muy pronto».
