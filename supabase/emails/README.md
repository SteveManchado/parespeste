# Correos de la cuenta (Supabase)

Supabase manda dos correos: al **crear la cuenta** y al **recuperar la contraseña**.
Por defecto salen con texto genérico y como «Supabase Auth». Para que se vean de ParesPeste:

## 1. Plantillas (Authentication › Emails › Templates)

| Plantilla en Supabase | Asunto | Contenido |
|---|---|---|
| **Confirm signup** | ver abajo | `confirmar-registro.html` |
| **Reset password** | ver abajo | `recuperar-contrasena.html` |

Copia el archivo entero en «Message body» (pestaña Source) y guarda.
El asunto también cambia de idioma; Supabase no admite más de 255 caracteres:

- Confirm signup: `{{$l:=or .Data.lang ""}}🧦 {{if eq $l "en"}}Confirm your email{{else if eq $l "fr"}}Confirme l'e-mail{{else if eq $l "pt"}}Confirme o e-mail{{else if eq $l "it"}}Conferma l'email{{else if eq $l "de"}}E-Mail bestätigen{{else}}Confirma tu correo{{end}}`
- Reset password: `{{$l:=or .Data.lang ""}}🔑 {{if eq $l "en"}}Your new password{{else if eq $l "fr"}}Nouveau mot de passe{{else if eq $l "pt"}}Sua nova senha{{else if eq $l "it"}}Nuova password{{else if eq $l "de"}}Neues Passwort{{else}}Tu nueva contraseña{{end}}`
El idioma (español, inglés, portugués, francés, italiano o alemán) sale del idioma del juego al registrarse (`lang` en los
datos de la cuenta); si no hay, va en español.

## 2. Remitente propio (Authentication › Emails › SMTP Settings)

El nombre «Supabase Auth» y la dirección de Supabase solo se cambian con un SMTP propio.
Además, el correo de Supabase sin SMTP propio solo envía unos pocos correos por hora:
con más jugadores registrándose, algunos no recibirían el correo.

Con [Resend](https://resend.com) (gratis hasta 3 000 correos al mes):

1. Crea la cuenta y añade el dominio de envío `parespeste.v3d1.com` (región São Paulo).
2. Copia en el DNS de `v3d1.com` (Cloudflare), sin proxy («DNS only»), los registros que te da Resend:
   TXT `resend._domainkey.parespeste` (DKIM), CNAME `send.parespeste` y `rsend.parespeste`,
   y TXT `_dmarc` = `v=DMARC1; p=none;`. El MX de recepción no hace falta para enviar.
3. Crea una API key con permiso solo de envío («Sending access») para ese dominio.
4. En Supabase › SMTP Settings activa «Enable custom SMTP» y pon:
   - Sender email: `no-reply@parespeste.v3d1.com`
   - Sender name: `ParesPeste`
   - Host: `smtp.resend.com` · Port: `465`
   - Username: `resend` · Password: la API key
5. En Authentication › Rate Limits sube el límite de correos por hora (p. ej. 30).

## 3. Revisa las URL (Authentication › URL Configuration)

- Site URL: `https://parespeste.v3d1.com`
- Redirect URLs: `https://parespeste.v3d1.com/**`
