# Logo de ParesPeste · súper prompt + kit de marca completo

Igual que en `PROMPTS-tienda.md`: los prompts van en **inglés** (los generadores responden mejor) y los
fondos que deban quedar transparentes van sobre verde chroma `#00FF00` (o magenta `#FF00FF` si el
dibujo lleva verdes; **La Peste es verde**, así que aquí casi siempre usaremos **magenta**).

> ⚠️ Los generadores de imagen escriben mal las letras. Lo más fiable es: generar el **símbolo**
> (calcetín + mosca) con IA y montar el texto «ParesPeste» con la fuente **Fredoka Bold** (la misma de
> la web). Aun así, el prompt pide también el logotipo con texto por si el generador lo clava.

---

## 0. Flujo para Gemini · Nano Banana (recomendado)

Nano Banana trabaja mejor **conversando en un mismo chat**, **una imagen por mensaje** y con
**imágenes de referencia**. Por eso no pegues el súper prompt de la sección 1 de una vez: sigue estos pasos.

**Antes de empezar**
- Abre un chat nuevo y **adjunta estas referencias** en el primer mensaje (son el arte real del juego):
  `apps/web/public/art/peste/clasica.webp`, `apps/web/public/art/ui/fly-happy.webp`,
  `apps/web/public/art/ui/fly-laugh.webp`, `apps/web/public/art/ui/washer.webp` y dos calcetines normales
  (por ejemplo `apps/web/public/art/socks/gatito.webp` y `apps/web/public/art/socks/fresita.webp`).
- Gemini no entrega PNG transparente ni tamaños exactos en píxeles. Pide **proporción** (1:1, 16:9, 3:2,
  21:9…) y fondo magenta; yo recorto, quito el fondo y saco los tamaños exactos.
- Escribe el texto **dentro de comillas** y revisa la ortografía en cada resultado: «ParesPeste», sin espacio.
- Cuando una imagen salga bien, **descárgala antes de seguir**: si pides cambios, a veces se pierde.
- Si algo sale mal, no repitas todo: responde «Keep everything identical, only change …».

**Mensaje 1 · fijar el personaje y el símbolo (con las referencias adjuntas)**
```
These images are the official art of my cozy online card game "ParesPeste". Study their style closely: thick clean dark-plum outline (#3b2f4a), soft rounded chunky shapes, flat colors with gentle cel shading and one small white highlight, warm pastel palette. The patched olive-green sock is "La Peste", the cursed sock nobody wants, and the little grey-lilac fly is its cheeky companion.

Create the master logo SYMBOL for the game in exactly this style: La Peste sock (olive green #9bb83a with darker #6f8a1d shading, ribbed cuff, two stitched patches, one tiny hole) with the happy fly buzzing proudly next to its cuff, plus two or three small wavy stink lines. Simplify it compared to the reference so it reads clearly even as a tiny 16-pixel favicon: bold silhouette, fewer details, the fly a bit bigger. No text. Centered with generous margin, on a solid flat pure magenta background (#FF00FF) with no shadow on the background. Square 1:1.
```

**Mensaje 2 · logo horizontal (día)**
```
Now, using exactly the same symbol you just made (same sock, same fly, same outline weight), create the horizontal logo: the symbol on the left and the word "ParesPeste" on the right, written as one word with only the two P's capitalized. Use a bubbly, round, thick friendly font like Fredoka Bold. "Pares" in dark plum #3b2f4a and "Peste" in olive green #6f8a1d, letters bouncing very slightly on the baseline. Spelling must be exactly "ParesPeste". Solid flat magenta background (#FF00FF), generous margin. Aspect ratio 21:9.
```

**Mensaje 3 · logo horizontal (noche)**
```
Keep the logo identical, but make the night-mode version for a very dark purple website (#15121e): "Pares" in #f3eeff and "Peste" in #c9e36d, keep the plum outline on the symbol and add a thin #f3eeff outer stroke around the whole logo so it pops on dark. Same magenta background, same 21:9.
```

**Mensaje 4 · logo apilado**
```
Same symbol and same lettering, now stacked: symbol on top, "ParesPeste" centered below. Solid magenta background, square 1:1.
```

**Mensaje 5 · icono de app**
```
Create the app icon: the same symbol centered and filling the middle 70% of the image, on a full-bleed cream (#fff6ea) square with a subtle lilac (#b7a6f5) polka-dot pattern at low opacity. The background must reach all four edges, no rounded corners, no border. No text. Square 1:1.
```

**Mensaje 6 · favicon**
```
Make an ultra-simplified version of the symbol for a 16x16 favicon: the sock silhouette in olive green with a thick plum outline, no patches, and the fly reduced to a simple round body with two wings. Maximum contrast, no tiny details. Solid magenta background, square 1:1.
```

**Mensaje 7 · versiones a una tinta**
```
Make two flat one-color versions of the horizontal logo side by side: left one entirely solid plum #3b2f4a, right one entirely solid white on a plum background, no shading, no highlights. Aspect ratio 16:9.
```

**Mensaje 8 · imagen para compartir la web**
```
Create a social share card in the same style, aspect ratio 16:9. Left half: the stacked logo. Right half: a cozy top-down card table with warm cream felt, a few scattered sock playing cards (cute pastel socks, and La Peste among them), soap bubbles and the happy fly flying over. Below the logo, the Spanish tagline "¡Junta pares y pásale La Peste a tus amigos!" in the same round font, plum color. Keep all text and the logo well away from the edges (at least 8% margin on every side).
```

**Mensaje 9 · invitación a sala**
```
Same scene and layout as the share card, but replace the tagline with "¡Ven a jugar conmigo!" and add below it an empty rounded white pill with a plum outline, wide enough for 4 big letters. Leave the pill completely blank. 16:9.
```

**Mensaje 10 · avatar de redes**
```
Social media profile picture: the symbol big and centered on a flat mint (#4fc4a6) circle that fills the square, cream background outside the circle. No text. Square 1:1.
```

**Mensaje 11 · banner de redes**
```
Wide channel banner, aspect ratio 21:9: a laundry-day scene in the same style — a clothesline across the image with pastel sock pairs hung by wooden clothespins, La Peste hanging alone at the far right with the fly and stink lines, a cute washing machine and soap bubbles in the background, soft cream sky. The horizontal logo is centered, not too big, inside the middle third of the image. Nothing important near the top and bottom edges.
```

**Mensaje 12 · animación de carga**
```
Sprite sheet for a loading animation, square 1:1, exactly 4 columns x 2 rows of equal cells, no grid lines. Each cell shows the same small symbol; across the 8 cells (left to right, top to bottom) the fly makes one full loop around the sock while the sock wobbles slightly left and right. Same size and position of the sock in every cell. Solid magenta background.
```

**Mensaje 13 · expresiones de la mosca**
```
Character sheet of the fly only, aspect ratio 3:2, exactly 3 columns x 2 rows of equal cells, no grid lines, same size in every cell: happy, laughing, sad with a tear, sleeping with a "z", surprised, winking. Solid magenta background.
```

**Mensaje 14 · variantes de temporada** (una por mensaje, 1:1, fondo magenta)
```
Same symbol, same pose, only add small seasonal accessories: [Christmas: tiny Santa hat on the fly and a snowflake patch] / [Halloween: pumpkin-orange patch and bat-shaped wings on the fly] / [Valentine: heart-shaped patch and a tiny heart above the fly] / [Summer: the fly wears sunglasses, a small sun patch]. Solid magenta background, square 1:1.
```

**Cómo guardarlos** (en `art-src/`)

| Mensaje | Nombre del archivo |
|---|---|
| 1 | `logo-simbolo.png` |
| 2 · 3 | `logo-horizontal.png` · `logo-horizontal-noche.png` |
| 4 | `logo-apilado.png` |
| 5 · 6 | `logo-icono-app.png` · `logo-favicon.png` |
| 7 | `logo-una-tinta.png` |
| 8 · 9 | `logo-og.png` · `logo-og-sala.png` |
| 10 · 11 | `logo-avatar.png` · `logo-banner.png` |
| 12 · 13 | `logo-loader.png` · `logo-mosca-expresiones.png` |
| 14 | `logo-navidad.png` · `logo-halloween.png` · `logo-sanvalentin.png` · `logo-verano.png` |

La cabecera de correo (600×200), los logos de Paddle y el resto de banners salen de estas imágenes:
no hace falta pedirlos aparte.

---

## 1. Súper prompt (pégalo entero en ChatGPT / Midjourney / Ideogram / un diseñador)

```
You are a senior game brand designer. Create the complete logo and brand-asset kit for "ParesPeste", a cozy multiplayer online card game for 2–8 players, played in the browser and installable as a phone app (PWA).

GAME CONCEPT
Everyone collects matching PAIRS of socks ("pares") and steals cards from their neighbours. Every sock comes in a pair except one: "La Peste" — a single, smelly, worn-out, patched sock with a cute little fly buzzing around it. Whoever is left holding La Peste loses. The tone is playful, mischievous, friendly and family-safe: think laundry day, washing machines, clotheslines, soap bubbles, lint fluff and a funny stink — never gross or scary.

MASCOT / SYMBOL
The core symbol is La Peste: a chunky, slightly saggy olive-green sock (#9bb83a, darker #6f8a1d) with a ribbed cuff, a couple of stitched patches and a tiny hole, plus a small grey-lilac cartoon fly with big shiny black eyes, pink cheeks, a happy open smile and translucent mint wings. The fly is the character's personality: cheeky, proud of the stink. Optional: two or three wavy cartoon "stink lines" in soft olive. A second clean pastel sock (mint #4fc4a6 or coral #ff8a7a) may appear paired/overlapping to tell the "pairs" story, but La Peste must always be the hero.

VISUAL STYLE (must match the existing game art exactly)
Cozy kawaii game asset. Soft rounded chunky shapes. Thick clean dark-plum outline (#3b2f4a) of consistent weight. Flat colors with gentle cel shading and one small white highlight per shape. Warm pastel palette: cream #fff6ea, paper #fffdf8, plum ink #3b2f4a, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b7a6f5, sky #8fd3ff, peste green #9bb83a / #6f8a1d. No gradients on the logo itself, no photorealism, no 3D render look, no thin hairlines, no drop shadows baked into transparent assets, no watermark.

WORDMARK
The name is written as one word: "ParesPeste" (capital P twice, nothing else capitalized, no space, no accents). Typeface feel: Fredoka Bold — round, bubbly, friendly, thick. "Pares" in plum ink #3b2f4a, "Peste" in peste green #6f8a1d. Letters may bounce slightly on the baseline; the "o"-shaped counters or the dot area may host tiny bubbles. Optional playful touch: the fly sits on the last "e" of "Peste", or a small sock hangs from the "P" like a clothespin. Text must be perfectly spelled and perfectly legible at 24 px tall.

DELIVERABLES (each one a separate image, centered, generous margin)
1. Primary logo, horizontal: symbol on the left + wordmark on the right. Light version for cream background (#fff6ea).
2. Primary logo, horizontal, night version for dark background (#15121e): wordmark "Pares" in #f3eeff, "Peste" in #c9e36d, outline stays plum but add a thin #f3eeff outer stroke so it pops on dark.
3. Stacked logo: symbol on top, wordmark below, centered. Light and night versions.
4. Symbol only (app icon master): La Peste sock + fly, no text, square 1024×1024, must read clearly when shrunk to 16×16 px — so simplify: fewer patches, bigger fly, bold silhouette.
5. App icon tile: the symbol on a rounded-square cream (#fff6ea) tile with a subtle lilac dot pattern, 1024×1024, full-bleed square (the OS rounds the corners).
6. Maskable PWA icon: same as 5 but the symbol fits entirely inside the central 80% safe circle, background fills the whole square edge to edge.
7. Favicon glyph: ultra-simplified 1-color-plus-outline sock + fly silhouette, readable at 16×16 and 32×32.
8. One-color versions of logo and symbol: solid plum #3b2f4a, and solid white, no shading.
9. Open Graph / social share card, 1200×630: stacked logo left-center, on a cozy table scene (warm cream felt background, a few scattered sock cards, soap bubbles, the happy fly), tagline in Spanish "¡Junta pares y pásale La Peste a tus amigos!" in Fredoka. Keep 60 px safe margin; nothing important near edges.
10. Room-invite share card, 1200×630: same scene, text "¡Ven a jugar conmigo!" and an empty rounded white pill placeholder where a 4-letter room code will be overlaid later (leave the pill blank).
11. Social profile avatar, 1:1: the symbol big on a mint circle, for TikTok / Instagram / Discord / YouTube.
12. Banners: YouTube/TikTok channel art 2560×1440 (logo inside the central 1546×423 safe area), X/Twitter header 1500×500, Discord server banner 960×540. Laundry-day scene: clothesline with pastel sock pairs clipped by wooden clothespins, La Peste hanging alone at the end with the fly, washing machine and bubbles.
13. Email header 600×200 (for sign-in / password emails): horizontal logo on cream, simple, light.
14. Checkout / payment-provider logo: horizontal logo on white, plus a square 512×512 symbol on white (for Paddle checkout and receipts).
15. Loading animation sprite sheet: 8 frames in a single row, same size each, the fly doing a small loop around the sock, sock wobbling slightly — for a loading spinner.
16. Mascot expression set for the logo fly (for 404 page, empty states, celebrations): happy, laughing, sad, sleeping, surprised, winking — 6 cells in a 3×2 grid, same size and style.
17. Seasonal logo variants of the symbol only (same pose, small accessories): Christmas (tiny Santa hat on the fly, snowflake), Halloween (pumpkin-orange patch, bat-wing fly), Valentine (heart patch), Summer (fly with sunglasses).

TECHNICAL RULES
- Assets that need transparency (1, 2, 3, 4, 7, 8, 15, 16, 17): solid flat pure magenta background (#FF00FF) filling the whole image, no magenta tones inside the artwork, no shadow on the background, crisp outline edges so it can be chroma-keyed.
- Assets with backgrounds (5, 6, 9–14): exact pixel size listed, sRGB.
- Same camera angle, same sock design, same fly design and same outline weight across ALL deliverables: this is one coherent brand.
- No other text than what is requested. No watermark, no signature, no mockup frames.
- Everything must still look good at small sizes and in both light (cream) and night (deep purple #15121e) themes.
```

---

## 2. Si el generador solo hace una imagen por vez

Pega **primero** este bloque de estilo y **después** la línea de la pieza que quieras:

```
Style: cozy kawaii game asset for the card game "ParesPeste". Soft rounded chunky shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and one small white highlight, warm pastel palette (cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter #ffd36e, lilac #b7a6f5, peste olive green #9bb83a/#6f8a1d). Hero symbol: "La Peste", a chunky saggy olive-green sock with ribbed cuff, stitched patches and a tiny hole, with a cute grey-lilac cartoon fly (big shiny eyes, pink cheeks, happy smile, translucent mint wings) buzzing next to it. Family-friendly, playful, never gross. No watermark, no extra text.
```

| # | Pieza | Línea a añadir |
|---|---|---|
| A | Símbolo maestro | `Symbol only, no text, centered, 1024x1024, bold simple silhouette readable at 16px, solid flat magenta background #FF00FF.` |
| B | Logo horizontal | `Horizontal logo: the symbol on the left and the word "ParesPeste" on the right in a bubbly rounded bold font like Fredoka, "Pares" in #3b2f4a and "Peste" in #6f8a1d, perfectly spelled, solid flat magenta background #FF00FF.` |
| C | Logo apilado | `Stacked logo: symbol on top, the word "ParesPeste" centered below, same colors and font as above, solid flat magenta background #FF00FF.` |
| D | Icono de app | `App icon 1024x1024: the symbol centered inside the middle 80% of a full-bleed cream #fff6ea square with a subtle lilac polka-dot pattern.` |
| E | Imagen para compartir | `Wide 1200x630 share card: stacked logo on the left, cozy cream table with scattered sock playing cards and soap bubbles on the right, tagline "¡Junta pares y pásale La Peste a tus amigos!".` |
| F | Banner redes | `Wide banner 1500x500: clothesline with pastel sock pairs held by wooden clothespins, La Peste hanging alone at the end with the fly, washing machine and bubbles, horizontal logo centered.` |
| G | Carga animada | `Sprite strip, 8 equal frames in one row, the fly loops around the sock while the sock wobbles, solid flat magenta background #FF00FF.` |
| H | Expresiones mosca | `Grid 3 columns x 2 rows of equal cells, the fly only: happy, laughing, sad, sleeping, surprised, winking, solid flat magenta background #FF00FF.` |

---

## 3. Lista final de archivos (dónde va cada uno en el repo)

Cuando tengas las imágenes maestras (A–H) guárdalas en `art-src/` como `logo-*.png` y avísame:
recorto el fondo magenta y genero todos los tamaños.

| Archivo final | Tamaño | Uso en la web |
|---|---|---|
| `apps/web/app/favicon.ico` | 16, 32, 48 | Pestaña del navegador (antiguos) |
| `apps/web/app/icon.png` | 192×192 | Favicon moderno (reemplaza al viejo `icon.svg`) |
| `apps/web/app/apple-icon.png` | 180×180 | Icono al «Añadir a inicio» en iPhone |
| `apps/web/public/icon-192.png` | 192×192 | PWA (`manifest.ts`) |
| `apps/web/public/icon-512.png` | 512×512 | PWA (`manifest.ts`) |
| `apps/web/public/icon-maskable.png` | 512×512 | PWA Android, zona segura 80 % |
| `apps/web/app/opengraph-image.jpg` | 1200×630 | Vista previa al compartir la web |
| `apps/web/app/twitter-image.jpg` | 1200×630 | Vista previa en X |
| `apps/web/app/sala/[code]/opengraph-image.tsx` | 1200×630 | Invitación a sala (fondo E2 + código encima) |
| `apps/web/public/art/ui/logo.webp` / `logo-night.webp` | ~600 px ancho | Cabecera (`Logo` en `bits.tsx`), modo día/noche |
| `apps/web/public/art/ui/logo-stacked.webp` | ~512 px | Portada / pantalla de carga |
| `apps/web/public/art/ui/loader.webp` | 8 frames | Spinner de carga |
| `apps/web/public/art/ui/fly-*.webp` | ~320 px | 404, estados vacíos (ya hay happy/laugh/sad/sleep) |
| `brand/logo-mono-plum.svg` / `logo-mono-white.svg` | vector | Usos a una tinta |
| `brand/email-header.png` | 600×200 | Plantillas de correo de Supabase |
| `brand/paddle-logo.png` / `paddle-icon.png` | horizontal / 512×512 | Checkout y recibos de Paddle |
| `brand/social-avatar.png` | 1080×1080 | TikTok, Instagram, Discord, YouTube |
| `brand/banner-youtube.png` · `banner-x.png` · `banner-discord.png` | 2560×1440 · 1500×500 · 960×540 | Portadas de redes |
| `brand/seasonal-*.png` | 1024×1024 | Navidad, Halloween, San Valentín, verano |
