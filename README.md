# ParesPeste · real-time multiplayer card game

**Play: [parespeste.v3d1.com](https://parespeste.v3d1.com)** · TypeScript · Cloudflare Workers + Durable Objects · Next.js · Supabase

Collect pairs of socks, steal from your neighbours and don't get stuck with the Plague. Players join rooms that run in real time on Cloudflare Durable Objects.

- **Authoritative server:** the room deals, validates every move and sends each player only their own cards, so nobody can cheat by watching network traffic.
- **Shared rules engine:** pure TypeScript package with tests, used by both the server and the web client.
- **Monorepo:** `packages/engine`, `apps/server` (Cloudflare), `apps/web` (Next.js on Vercel).

> Documentación completa en español abajo.

---

# 🧦 ParesPeste

Juego de cartas multijugador por salas: junta pares de calcetines, róbale a tus vecinos y no te quedes con **La Peste** 🪰.

## Estructura

| Carpeta | Qué es | Dónde corre |
|---|---|---|
| `packages/engine` | Reglas del juego (TypeScript puro) + pruebas | Lo usan la web y el servidor |
| `apps/server` | Salas en tiempo real (Cloudflare Workers + Durable Objects, `partyserver`) | Cloudflare |
| `apps/web` | Web (Next.js): portada, sala, tienda, perfil, ajustes, reglas, páginas legales | Vercel |

El servidor es la autoridad: reparte, valida cada jugada y solo le envía a cada jugador sus propias cartas, así que no se puede hacer trampa mirando la red.

## Desarrollo local

```powershell
npm install
npm run dev
```

- Web: http://localhost:3000
- Servidor de salas: http://127.0.0.1:1999
- Pruebas del motor: `npm test`

Copia `apps/web/.env.example` a `apps/web/.env.local` (ya hecho en local).

## Despliegue

### 1. GitHub
Crea un repositorio y sube este proyecto. Vercel y Cloudflare se conectan a él.

### 2. Servidor de salas → Cloudflare (gratis para empezar)
```powershell
cd apps/server
npx wrangler login
npx wrangler deploy
```
Te dará una URL tipo `parespeste-server.TU-CUENTA.workers.dev`. Recomendado: en Cloudflare → Workers → *Custom domains*, ponle `salas.tudominio.com`.
Cuando tengas el dominio, pon en `wrangler.toml` → `ALLOWED_ORIGINS = "https://tudominio.com,https://www.tudominio.com"` y vuelve a desplegar.

### 3. Web → Vercel
1. *Add New Project* → importa el repo.
2. **Root Directory:** `apps/web` (Vercel detecta Next.js y los workspaces).
3. Variables de entorno:
   - `NEXT_PUBLIC_PARTY_HOST` = `salas.tudominio.com` (sin `https://`)
   - `NEXT_PUBLIC_SITE_URL` = `https://tudominio.com`
   - `NEXT_PUBLIC_CONTACT_EMAIL` = tu correo de contacto (opcional: por defecto `info@v3d1.com`)
   - `NEXT_PUBLIC_SHOW_AD_PLACEHOLDERS` = vacío en producción

### 4. Dominio en Cloudflare
En Vercel → *Domains* añade `tudominio.com`. En Cloudflare DNS crea los registros que te indique Vercel (normalmente `A @ 76.76.21.21` y `CNAME www cname.vercel-dns.com`) con la **nube en gris (DNS only)** para que Vercel gestione el certificado.

### 5. Cuentas de usuario → Supabase
1. Crea un proyecto gratis en https://supabase.com (región cercana a tus jugadores).
2. **SQL Editor → New query**: pega `supabase/schema.sql` y pulsa *Run* (crea `profiles` y `purchases` con reglas RLS).
3. **Authentication → URL Configuration**: *Site URL* = `https://parespeste.v3d1.com` y en *Redirect URLs* añade `https://parespeste.v3d1.com/**` y `http://localhost:3000/**`.
4. **Authentication → Sign In / Providers**: deja *Email* activo. Para Google: crea un cliente OAuth en Google Cloud (tipo *Web*, URI de redirección `https://TU-PROYECTO.supabase.co/auth/v1/callback`) y pega el Client ID y el Secret en el proveedor *Google*.
5. **Project Settings → API**: copia la *Project URL* y la clave *anon public* en `apps/web/lib/config.ts` (o en Vercel como `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Son públicas por diseño: la seguridad la dan las reglas RLS. **Nunca** pongas la clave `service_role` en la web.

Sin esos dos valores el juego funciona igual, solo que como invitado.

## Monetización

### Anuncios (Google AdSense)
Espacios ya preparados: portada, sala de espera, barra lateral (escritorio), pantalla de resultados, tienda y reglas. **Nunca** se muestran anuncios encima de la mesa mientras juegas (Google lo penaliza).

1. Publica el sitio con tu dominio (AdSense pide contenido real: ya están `/reglas`, `/privacidad`, `/terminos`, `/contacto`).
2. Solicita AdSense con tu dominio. Al aprobarte, crea unidades de anuncio y llena:
   `NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXX` y `NEXT_PUBLIC_AD_SLOT_*`.
3. `/ads.txt` se genera solo a partir de tu `ca-pub`.
4. Opcional después: Google **H5 Games Ads** (anuncios entre rondas y con recompensa, «mira un anuncio y gana pelusas»).

### Cosméticos
- Catálogo: `apps/web/lib/cosmetics.ts` (avatares, dorsos, marcos, mesas, estilos de La Peste, reacciones).
- Se consiguen con **pelusas** (se ganan jugando), por **nivel** o en **paquetes premium** (dinero real).
- Todo es visual: no da ventaja en el juego.
- El progreso de invitado se guarda en el navegador. Para vender premium hacen falta **cuentas + pagos** (abajo).

### Cobrar los paquetes premium
Con **Paddle** (vendedor oficial: cobra en todo el mundo y maneja los impuestos de cada país).
Ya está programado: falta crear la cuenta y poner las claves. Guía paso a paso: [`supabase/PAGOS.md`](supabase/PAGOS.md).
- Pago: `apps/web/lib/paddle.ts` (abre la ventana de Paddle) y `apps/web/lib/payments.ts` (precios).
- Entrega: `apps/web/app/api/webhooks/payments/route.ts` (aviso firmado de Paddle → tabla `purchases`).
