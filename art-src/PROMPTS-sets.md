# Sets: streamers, temporadas y colaboraciones

Todos los sets parten del **Standard** (el estilo actual del juego, ver `PROMPTS-interfaz.md`) y se
generan con el mismo bloque de estilo para que convivan en la misma mesa. Cuando me pases las
imágenes, las corto, las conecto a la tienda y, en los de temporada, también a la interfaz.

**Qué piezas tiene un set**

| Pieza | Streamer | Temporada | Colaboración |
|---|:-:|:-:|:-:|
| Avatar | ✓ | ✓ | ✓ |
| Marco de avatar | ✓ | ✓ | ✓ |
| Dorso de carta | ✓ | ✓ | ✓ |
| La Peste | ✓ | ✓ | opcional |
| Mesa | ✓ | ✓ | ✓ |
| Fondo de perfil | ✓ | ✓ | ✓ |
| Reacciones (4) | ✓ | ✓ | 2 |
| Insignia del set | ✓ | ✓ | ✓ |
| Interfaz día y noche | — | ✓ | — |
| Banner promocional | ✓ | — | ✓ |

> **Permisos:** usa la imagen de un streamer o de una marca solo con su autorización por escrito.
> En las colaboraciones, el logo oficial **nunca** lo dibuja la IA: se deja un espacio vacío y yo pongo
> encima el archivo original.

---

## Bloque de estilo común

```
Cozy kawaii laundry-room card game art. Soft rounded chunky shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and one small white highlight, sticker-like readability at small sizes. Base palette: cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b9a3ff — the set's own colors are added on top but keep this outline, shading and level of detail. No text, no letters, no numbers, no watermark.
```

### Hoja de cosméticos (3×3), igual para los tres tipos

Pega el bloque de estilo, luego la parte propia del tipo de set (más abajo) y al final esto:

```
Sprite sheet, perfectly square image, exactly 3 columns x 3 rows of equal square cells, no gaps, no grid lines. Solid flat pure green background (#00FF00) outside the items; no green inside the items. Each cell holds ONE item, centered, never touching the cell edges. Reading order left-to-right, top-to-bottom:
1 AVATAR: head-and-shoulders portrait inside a soft pastel circle badge, front facing, friendly expression.
2 AVATAR FRAME: a decorative round ring frame with an EMPTY transparent-looking center hole (the hole is plain green), ornaments mostly at the bottom and sides.
3 CARD BACK: vertical playing card back, 5:7 ratio, rounded corners, cream border, symmetrical pattern with a central emblem.
4 LA PESTE: a single stinky sock character (the cursed card of the game) with green stink lines, dressed in the set theme.
5 SET BADGE: a small round emblem that summarizes the set.
6–9 FOUR REACTIONS: round pastel badges with a cream ring, each one an expressive reaction in the set theme: 6 laughing, 7 shocked, 8 victory, 9 disgust at a stinky sock.
```

### Mesa (imagen aparte, 16:9)

```
Top-down view of a round game table filling the whole 16:9 image edge to edge, centered, felt surface in the middle kept calm and low-contrast so cards stay readable, all the theme decoration around the outer rim and corners. Soft vignette. No characters, no cards, no text.
```

### Fondo de perfil (imagen aparte, cuadrada)

```
Seamless tileable pattern, square image, small scattered motifs of the set on a soft single-color background, low contrast so text on top stays readable, edges match perfectly for repeating.
```

---

## 1 · Streamer

Adjunta 2–5 imágenes de referencia: cara o avatar del streamer, su mascota o personaje, sus colores
y su logo. Pega el bloque de estilo, luego esto y después la hoja 3×3, la mesa o el fondo:

```
Create a personal set for a content creator based on the attached reference images. Translate them into OUR art style (do not copy their style): keep their recognizable identity — hair shape and color, glasses, accessories, signature outfit, mascot, main colors and iconic objects — simplified into chunky kawaii shapes. The avatar is a cute chibi version of the creator (or of their mascot if they use one). The frame, card back, Peste and badge reuse their colors and 1–2 signature motifs (for example their mascot ears, a gaming headset, their favorite food). If a logo appears in the references, do NOT draw it: leave a plain empty round plaque where it would go.
```

**Banner del streamer** (16:9): `Wide promo banner: the chibi avatar of the creator on the left, sitting on a pile of socks next to a washing machine, waving; right half is a plain empty area for text and logo. Our style, their colors.`

---

## 2 · Temporadas y celebraciones

Un set de temporada cambia **toda la interfaz** mientras está activo, no solo los cosméticos. Por eso,
además de la hoja 3×3, la mesa y el fondo, lleva un **kit de interfaz en dos versiones**: día y noche.

Plantilla (cambia `{SET}` y `{MOTIVOS}`):

```
Seasonal set "{SET}" for the game. Motifs: {MOTIVOS}. Everything still belongs to the laundry and socks world: socks, washing machines, baskets and clothespins dressed up for the occasion. Keep it festive but cozy, inclusive and not religious-heavy.
```

### Kit de interfaz (genera dos veces: día y noche)

Pega el bloque de estilo, la plantilla de temporada y esto:

```
Game UI decoration sheet, perfectly square image, 4 columns x 4 rows of equal cells, solid flat pure green background (#00FF00), one item per cell, no text. Reading order:
1 top-left corner ornament, 2 top-right corner ornament, 3 bottom-left corner ornament, 4 bottom-right corner ornament,
5 wide header bar topper (decoration that sits on top of a panel), 6 small divider ornament, 7 primary button skin (empty, rounded), 8 secondary button skin (empty, rounded),
9 panel background tile (seamless, very soft), 10 washing machine draw pile dressed for the theme, 11 clothesline with themed clothespins, 12 laundry basket hand tray dressed for the theme,
13 loading mascot: a sock in theme costume, 14 small floating particle 1 (like a snowflake or leaf), 15 small floating particle 2, 16 small floating particle 3.
```

- **Versión día:** `LIGHT THEME: bright cream base (#fff6ea), pastel accents, daylight lighting.`
- **Versión noche:** `DARK THEME: deep plum-night base (#15121e, panels #2a2340), muted pastel accents with soft glowing highlights, moonlight lighting; same composition as the light version so the pieces swap one-to-one.`

Además, pide una **muestra de paleta** de cada versión: `A single row of 6 large flat color swatches (circles) for this theme: background, panel, primary, secondary, accent, text.` Con ella saco los colores de la interfaz.

### Calendario sugerido

| Set | Fechas | `{MOTIVOS}` |
|---|---|---|
| Standard | todo el año (por defecto) | — |
| Primavera | mar–may | flowers, bees, light rain, fresh laundry drying in the sun |
| Verano | jun–ago | beach, sun, ice cream, flip-flops, inflatable float |
| Otoño | sep–nov | falling leaves, knitted wool, warm tea, mushrooms |
| Invierno | dic–feb | snow, mittens, woolly socks, hot cocoa |
| San Valentín | 14 feb | hearts, love letters, matching couple socks |
| Carnaval | feb | masks, confetti, feathers, bright costumes |
| Pascua | mar/abr | pastel eggs, bunnies, spring flowers |
| Día de la Tierra | 22 abr | plants, recycling, planet, washing with cold water |
| Mundial / fútbol | según torneo | footballs, stadium, jerseys, striped football socks |
| Halloween | oct | pumpkins, cute ghosts, bats, candy |
| Día de Muertos | 1–2 nov | marigold flowers, papel picado shapes, sugar skull patterns on socks |
| Navidad | dic | Christmas stockings, lights, gifts, gingerbread |
| Año Nuevo | 31 dic–1 ene | fireworks, clocks, confetti, gold and silver |
| Año Nuevo Lunar | ene/feb | red lanterns, the year's zodiac animal, gold coins |

---

## 3 · Colaboraciones

Adjunta las referencias de la marca o proyecto (producto, mascota, colores, empaque, logo). Pega el
bloque de estilo, luego esto y después la hoja 3×3, la mesa, el fondo o el banner:

```
Create a brand collaboration set based on the attached references. Faithfulness to CONTENT is the priority: keep the exact product shapes, the mascot's design, the brand colors, the packaging layout and key details, so anyone who knows the brand recognizes it instantly — but render them in OUR art style (outline, shading, kawaii proportions). Logos, wordmarks and any written text must NOT be drawn: wherever the logo belongs, leave a plain empty plaque (round or rectangular, cream with plum outline) so the official file can be placed on top later. Combine the brand with our laundry and socks world (for example the mascot holding a sock, the product inside the washing machine, socks in the brand colors).
```

**Banner de la colaboración** (16:9): `Wide promo banner: the brand mascot or product next to our washing machine and a pair of socks, celebrating together; a large plain empty plaque on the right for the official logo and text.`

En las colaboraciones basta con 2 reacciones: usa las celdas 6 y 7 de la hoja y pide en la 8 y la 9 una
**segunda variante del avatar** y un **objeto de la marca convertido en carta**.

---

## Cómo se mete un set en el juego (después de generar el arte)

El sistema ya está listo (`apps/web/lib/uiSets.ts` + `apps/web/app/sets.css`). Para un set nuevo, por ejemplo `navidad`:

1. **Piezas**: genera el kit de interfaz con los prompts de `PROMPTS-interfaz.md` (hoja `partida-1` y las piezas anchas) usando el bloque de estilo del set, una vez de día y otra de noche. Recórtalas con `slice.py` a:
   - `apps/web/public/art/sets/navidad/day/`
   - `apps/web/public/art/sets/navidad/night/`

   Con estos 11 nombres: `barra`, `plate`, `plate-turn`, `plate-off`, `badge`, `tendedero`, `mano`, `dock`, `washer`, `washer-spin`, `washer-open` (`.webp`).
2. **Paleta y piezas**: en `apps/web/app/sets.css`, copia el bloque de ejemplo del principio: `[data-set='navidad']` para el día y `[data-set='navidad'][data-theme='night']` para la noche. Pon los colores de la muestra de paleta (`--cream`, `--paper`, `--mint`, `--coral`, `--butter`, `--lav`…). Si las piezas de noche son oscuras, pon `--on-art-ink` claro.
3. **Fechas**: añade a `UI_SETS` en `lib/uiSets.ts`: `{ id: 'navidad', name: 'Navidad', from: '12-01', to: '01-06' }`. Se activa solo en esas fechas (también cuando cruzan el año) y fuera de ellas vuelve Standard.
4. **Elegirlo a mano** (opcional): el ajuste `uiSet` ya existe (`'auto'` por defecto). Falta el selector en Ajustes, con su traducción a los 5 idiomas.

Lo que un set no define se queda como en Standard, así que se puede empezar solo con la paleta y añadir las piezas después.
