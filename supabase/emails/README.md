# Correos de la cuenta (Supabase)

Supabase manda dos correos: al **crear la cuenta** y al **recuperar la contraseña**.
Por defecto salen con texto genérico y como «Supabase Auth». Para que se vean de ParesPeste:

## 1. Plantillas (Authentication › Emails › Templates)

| Plantilla en Supabase | Asunto | Contenido |
|---|---|---|
| **Confirm signup** | `🧦 Confirma tu cuenta de ParesPeste` | `confirmar-registro.html` |
| **Reset password** | `🔑 Tu nueva contraseña de ParesPeste` | `recuperar-contrasena.html` |

Copia el archivo entero en «Message body» (pestaña Source) y guarda.
El idioma (español, inglés, portugués, francés, italiano o alemán) sale del idioma del juego al registrarse (`lang` en los
datos de la cuenta); si no hay, va en español.

## 2. Remitente propio (Authentication › Emails › SMTP Settings)

El nombre «Supabase Auth» y la dirección de Supabase solo se cambian con un SMTP propio.
Además, el correo de Supabase sin SMTP propio solo envía unos pocos correos por hora:
con más jugadores registrándose, algunos no recibirían el correo.

Con [Resend](https://resend.com) (gratis hasta 3 000 correos al mes):

1. Crea la cuenta y añade el dominio `v3d1.com` (o un subdominio, p. ej. `mail.v3d1.com`).
2. Copia en el DNS del dominio (Cloudflare) los registros que te da Resend (SPF, DKIM y MX).
3. Crea una API key con permiso de envío.
4. En Supabase › SMTP Settings activa «Enable custom SMTP» y pon:
   - Sender email: `hola@v3d1.com` (o el que prefieras del dominio)
   - Sender name: `ParesPeste`
   - Host: `smtp.resend.com` · Port: `465`
   - Username: `resend` · Password: la API key
5. En Authentication › Rate Limits sube el límite de correos por hora (p. ej. 30).

## 3. Revisa las URL (Authentication › URL Configuration)

- Site URL: `https://parespeste.v3d1.com`
- Redirect URLs: `https://parespeste.v3d1.com/**`
