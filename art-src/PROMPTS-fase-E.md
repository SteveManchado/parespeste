# Prompts del arte nuevo (fase E del rediseño)

Son las piezas de la sección 4 de `QA-rediseno.md`. Con ellas el centro de la barra, las placas, el
cesto y el estante deja de estirarse, y la lavadora deja de cambiar de tamaño entre estados.

**Cómo usarlos**

1. Pega el **bloque de estilo** que corresponda (A para piezas sueltas, B para hojas de iconos).
2. Debajo, pega el prompt de la pieza.
3. Genera cada pieza **dos veces**: de día tal cual, y de noche añadiendo al final la **línea de noche**.
4. Guarda la imagen en `art-src/fase-e/` con el nombre de la tabla (`barra.png` y `barra-noche.png`…).

El generador no respeta píxeles exactos. Pide la **proporción** indicada y yo recorto y escalo al
tamaño final. Lo importante es que respete la composición: adornos solo en las esquinas, bordes lisos
y centro liso.

---

## Bloque de estilo A · piezas sueltas

```
Single game UI asset, ONE object centered, on solid flat pure green background (#00FF00) filling the whole image, no text, no letters, no numbers, no watermark, no cast shadow on the background. Straight front view, perfectly symmetric left-right. Style: cozy kawaii laundry-room game, soft rounded chunky shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and one small white highlight, warm pastel palette (cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b9a3ff). No green tones inside the object.
```

## Bloque de estilo B · hojas de iconos

```
Game UI icon sheet, perfectly square image, exactly 4 columns x 4 rows of equal square cells, no gaps, no grid lines, no text, no letters, no numbers, no watermark. Solid flat pure green background (#00FF00) filling the entire image. Each cell contains exactly ONE icon, centered, about 70% of the cell, never touching cell edges, same visual size in every cell. Same camera angle (straight front view), same line weight in every cell. Style: cozy kawaii laundry-room game, soft rounded chunky shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and one small white highlight, warm pastel palette (cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b9a3ff). Bold, readable at 24 pixels, no background badge or circle behind the icon, no faces unless asked, no green tones inside the icons.
```

## Línea de noche (añádela al final para la versión de noche)

```
DARK THEME version: deep plum-night colors (base #15121e, surfaces #2a2340), muted pastel accents with soft glowing highlights, moonlight lighting. Exactly the same shape, composition and proportions as the light version so the two swap one-to-one.
```

---

## 1 · Marcos (9-slice)

Añade esta frase **después del bloque A** en todos los marcos:

```
This is a 9-slice FRAME: all ornaments stay inside the four corner squares; the edges between the corners are straight and plain, with the same look along their whole length (no pattern that changes, no centered ornament); the center is flat, plain and uniform. Everything outside the frame is the green background.
```

| Archivo | Proporción | Prompt de la pieza |
|---|---|---|
| `barra` | 4:1 | `A wide top bar made of soft quilted cream fabric with mint piping and a stitched seam running along the edges, small sewn button ornaments only in the four corners, rounded ends, flat plain cream center.` |
| `tela-acolchada` | 1:1 | *(sin la frase de marco)* `Seamless tileable texture filling the whole square, no background, no object: soft cream quilted fabric with a regular diamond stitch pattern, tiles perfectly on all four sides.` |
| `dock` | 4:1 | `A wide wooden shelf plank, warm honey wood with soft rounded carved corners, a thin mint felt strip on top, plain smooth wood grain along the edges, flat plain center.` |
| `plate` | 1:1 | `A square player nameplate made of thick cream paper card with a stitched border, slightly rounded corners with a tiny paper-clip ornament in each corner, flat plain cream center.` |
| `plate-turn` | 1:1 | `Exactly the same square nameplate, but the border is glowing butter-yellow gold with tiny sparkles only in the corners, flat plain warm cream center (active turn).` |
| `plate-off` | 1:1 | `Exactly the same square nameplate, desaturated grey and slightly faded, flat plain grey center (player out).` |
| `panel` | 1:1 | `A large square dialog panel like a laundry note on cream paper, stitched border, a wooden clothespin ornament in each top corner only, flat plain cream center.` |
| `hoja` | 3:2 | `A bottom sheet panel: only the two TOP corners are rounded, with a small rounded grab handle bar centered at the top edge, the bottom edge is perfectly straight and cut flat, cream paper with stitched border, flat plain center.` |
| `toast` | 4:1 | `A wide speech-banner panel, cream paper with a thin mint stitched border, rounded ends, flat plain center (help line and notices).` |
| `pill` | 2:1 | `A small pill-shaped counter, cream with a thick plum outline and a soft 3D bottom edge, flat plain center.` |
| `btn-primary` | 2:1 | `A big rounded game button, mint green, soft 3D darker bottom edge, small highlight in the top corners only, flat plain mint center for text.` |
| `btn-secondary` | 2:1 | `Exactly the same button shape, cream color, soft 3D darker bottom edge, flat plain center.` |
| `btn-danger` | 2:1 | `Exactly the same button shape, coral color, soft 3D darker bottom edge, flat plain center.` |

---

## 2 · El cesto (tres piezas)

| Archivo | Proporción | Prompt de la pieza |
|---|---|---|
| `cesto-borde` | 2:1 | *(con la frase de marco)* `The rim of a laundry basket seen from the front as a rectangular FRAME: thick woven wicker border all around, the weave on the straight edges is a regular repeating pattern so it can be tiled, rounded woven corners, the whole center is EMPTY green background (a hole), no handles.` |
| `cesto-forro` | 1:1 | *(sin la frase de marco)* `Seamless tileable texture filling the whole square, no background, no object: smooth light cream cotton lining with a very subtle soft fabric weave, low contrast so playing cards read clearly on top, tiles perfectly on all four sides.` |
| `cesto-asa` | 3:4 | `One single woven wicker basket handle seen from the front, a rounded loop sticking out to the right side, as if attached to the left edge of a basket, nothing else.` |

---

## 3 · Ilustraciones

### Lavadora (tres estados, mismo lienzo)

Los tres deben salir **idénticos en tamaño y posición**: solo cambian la puerta, el tambor y el
movimiento. Genera primero `washer` y usa esa imagen como referencia para las otras dos (si el
generador deja subir una imagen, súbela y pide «same machine, same size and position»).

| Archivo | Proporción | Prompt de la pieza |
|---|---|---|
| `washer` | 4:5 | `A front-loading washing machine seen straight on, filling 85% of the image height, centered, round porthole door closed with a dark empty drum inside, small blank control panel on top with two round knobs, short little feet.` |
| `washer-spin` | 4:5 | `The SAME washing machine, same size and position, porthole closed with swirling soapy bubbles inside, small motion lines at both sides, the machine slightly tilted as if shaking.` |
| `washer-open` | 4:5 | `The SAME washing machine, same size and position, the round porthole door swung open to the left, empty drum glowing softly from inside.` |

### Tendederos

| Archivo | Proporción | Prompt de la pieza |
|---|---|---|
| `tendedero-ancho` | 4:1 | `A clothesline seen from the front: two small wooden posts at the far left and far right edges, one rope stretched straight and almost horizontal between them, EXACTLY 8 empty wooden clothespins clipped to the rope, all identical and evenly spaced at the same distance from each other, nothing hanging.` |
| `tendedero-corto` | 5:2 | `The same clothesline style: two small wooden posts at the far left and far right edges, one rope stretched almost horizontal, EXACTLY 5 empty wooden clothespins clipped to the rope, identical and evenly spaced, nothing hanging.` |

### Mesa del lobby

| Archivo | Proporción | Prompt de la pieza |
|---|---|---|
| `mesa-lobby` | 8:5 | `A round wooden table seen from slightly above so it looks like a wide oval, cream felt tabletop with a soft stitched rim, the center of the table is a large plain empty area (a washing machine will be placed there), nothing on the table, no chairs.` |

---

## 4 · Iconos (22 nuevos)

Usa el **bloque B**. Yo los paso a lienzos cuadrados de 160×160.

### `iconos-5.png` · Partida, social y navegación

```
Reading order left-to-right, top-to-bottom:
1 cute round housefly with small wings (La Peste fly), 2 striped popcorn box overflowing (spectators), 3 round face with a scared surprised expression and a sweat drop (victim being robbed), 4 party popper with confetti,
5 cluster of three soap bubbles, 6 two hands covering, palms forward (hide cards), 7 round smiling face (reactions), 8 open hand waving with small motion lines,
9 chubby heart, 10 bold rounded arrow pointing left, 11 bold rounded arrow pointing right, 12 bold rounded chevron pointing down,
13 curved arrow turning back to the left (back), 14 three round dots in a row (more), 15 empty, 16 empty.
```

### `iconos-6.png` · Formas de colocar los dorsos al robar

Cada icono son **7 dorsos de carta pequeños** (rectángulos lila con borde plum) en una forma distinta.

```
Every icon shows exactly SEVEN small identical card backs (lilac rectangles with a plum outline and a tiny sock emblem), arranged as follows. Reading order left-to-right, top-to-bottom:
1 seven cards side by side in one straight row,
2 seven cards fanned out in an arc like a hand of cards,
3 seven cards overlapping diagonally like a staircase,
4 seven cards placed around a circle,
5 seven cards stacked in a neat pile, slightly offset,
6 seven cards scattered at random angles,
7 seven cards with a small hand cursor dragging one of them (free placement),
8 empty, 9 empty, 10 empty, 11 empty, 12 empty, 13 empty, 14 empty, 15 empty, 16 empty.
```

> Si el generador rellena las celdas vacías, da igual: yo solo recorto las que tienen número.

---

## Resumen

| Grupo | Imágenes de día | Total con noche |
|---|---|---|
| Marcos | 13 | 26 |
| Cesto | 3 | 6 |
| Lavadora, tendederos y mesa | 6 | 12 |
| Iconos (2 hojas) | 2 | 4 |
| **Total** | **24** | **48** |

**Orden recomendado:** lavadora y cesto primero (son lo que más se nota), luego `barra`, `dock` y
`plate*`, luego los iconos y al final el resto de marcos.
