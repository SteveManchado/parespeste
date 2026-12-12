# Arte de la tienda ampliada (6 hojas, 96 cosméticos) · ya cortadas

Cada hoja es una imagen **cuadrada** (2048×2048 o 1024×1024) con **4×4 celdas** sobre verde chroma `#00FF00`.
Guárdalas en `art-src/` con el nombre exacto de cada sección (`.jpg` o `.png`) y avísame: las corto con
`python art-src/slice.py` y aparecen solas en la tienda (lo que no tiene dibujo todavía, no se muestra).

Los prompts van en inglés porque los generadores responden mejor. Pega **primero el bloque de estilo** y
después el bloque de la hoja. El orden de las celdas importa: es izquierda → derecha, arriba → abajo.

> Si un objeto sale verde muy parecido al fondo (ranas, cactus, aguacate, peste radiactiva…), cambia
> `#00FF00` por magenta `#FF00FF` en el bloque de estilo y dime en qué hoja lo usaste.
> Si alguna celda sale mal, puedes regenerar solo esa hoja: no hace falta repetir las demás.

## Bloque de estilo (va al inicio de TODAS las hojas)

```
Sprite sheet, perfectly square image, exactly 4 columns x 4 rows of equal square cells, no gaps, no borders, no grid lines, no text, no numbers, no watermark. Solid flat pure green background (#00FF00) filling the entire image. Each cell contains exactly ONE object, centered, occupying about 75% of the cell height, fully inside its cell with generous margin, never touching or crossing cell edges. Same camera angle, same scale and same lighting in every cell. Style: cozy kawaii game asset, soft rounded shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and a small white highlight, warm pastel palette (cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b9a3ff). No cast shadows on the background, no green tones inside the objects.
```

---

## Avatares (3 hojas · 48 avatares)

Todas las hojas de avatares empiezan con esta línea (después del bloque de estilo):

```
Each cell is a character HEAD portrait, front facing, cute and friendly, inside a soft pastel circle badge of the same size in every cell, same head size in every cell.
```

### `avatares-5.png` · Fantasía y espacio

```
Reading order left-to-right, top-to-bottom:
1 cat wizard with starry hat, 2 frog witch with pointy hat, 3 cute vampire with cape collar, 4 mummy with bandages,
5 jack-o-lantern pumpkin, 6 fluffy white yeti, 7 mermaid with shell top, 8 phoenix bird with flame feathers,
9 purple kraken, 10 astronaut in round helmet, 11 flying saucer UFO with tiny alien, 12 sleepy crescent moon,
13 smiling star, 14 ringed planet like Saturn, 15 comet with sparkly tail, 16 tiny fairy with wings.
```

### `avatares-6.png` · Oficios y lavandería

```
Reading order left-to-right, top-to-bottom:
1 chef with tall hat, 2 pirate with eye patch and bandana, 3 knight with helmet visor up, 4 cowboy with hat,
5 detective with deerstalker hat and magnifying glass, 6 DJ with big headphones, 7 gamer with headset and controller, 8 rock star with sunglasses,
9 clown with red nose, 10 superhero with mask and cape, 11 painter with beret and brush, 12 front-loading washing machine character,
13 bar of soap character with bubbles, 14 clothes iron character, 15 wooden clothespin character, 16 sock puppet with button eyes.
```

---

### `avatares-6-2.jpg` · Oficios y lavandería, versión «ella»

Mismo prompt que `avatares-6`, pidiendo la variante femenina de cada celda en el mismo orden
(los objetos de lavandería llevan lazo). En el juego se guardan con prefijo `f` (`fchef`, `fpirate`…).

---

## Dorsos de carta (1 hoja · 16 dorsos)

Las dos hojas de dorsos empiezan con esta línea:

```
Each cell is a playing-card BACK: a portrait rounded rectangle (aspect 5:7) filling 85% of the cell height, flat front view, exactly the same size and corner radius in every cell, a decorative border and a small centered sock emblem, the pattern fills the whole card.
```

### `dorsos-2.jpg` · Fiestas y especiales

```
Reading order left-to-right, top-to-bottom:
1 christmas: red with snowflakes and a tiny stocking, 2 halloween: purple with bats and pumpkins, 3 pink hearts and envelopes, 4 pastel easter eggs,
5 candy and lollipops, 6 retro arcade with pixel ghosts and joystick, 7 vaporwave sunset grid in pink and teal, 8 safari animal print with leaves,
9 navy and white sailor stripes with anchor, 10 soap bubbles on soft blue, 11 little dinosaurs pattern, 12 old treasure map with a red X,
13 night sky with a big crescent moon, 14 northern lights aurora over snowy hills, 15 colorful stained glass window, 16 luxurious black card with diamonds and gold filigree.
```

---

## `marcos-1.png` · Marcos de avatar (16)

```
Each cell is a ROUND AVATAR FRAME: a circular ring seen from the front, the inside of the ring left EMPTY showing the green background, all rings the same diameter, ring thickness about 15% of its diameter, decorations may stick out a little from the ring but never cover the empty center. Reading order left-to-right, top-to-bottom:
1 ring of pastel flowers, 2 red and white candy cane ring, 3 pink frosted donut ring with sprinkles, 4 ring of fluffy clouds,
5 ring of little golden stars, 6 ring of warm cartoon flames, 7 icy crystal ring with icicles, 8 crackling yellow lightning ring,
9 retro 8-bit pixel ring, 10 ring made of colorful socks tied together, 11 ring of cute little flies orbiting, 12 ring of pink hearts,
13 silver ring with colorful gems, 14 ring of tiny cacti with flowers, 15 deep purple galaxy ring with stars, 16 green dragon wrapped around in a circle biting its tail.
```

---

---

## `pestes-1.jpg` · Estilos de La Peste (16) · ya cortada

pirata, vampiro, fantasma, arcoíris / congelada, en llamas, 8 bits, robot / momia, navideña, calabaza,
galáctica / chicle, pantano, disco, cristal. La punta mira a la izquierda, como la Peste clásica.
