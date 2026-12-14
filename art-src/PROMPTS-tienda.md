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

---

# Lanzamiento · Pack Pijamada (premium, US$ 4.99) · pendiente de dibujar

18 cosméticos: 8 avatares, 3 dorsos, 3 marcos, 2 Pestes (en **una** hoja mixta), una mesa (imagen aparte) y
un fondo de perfil animado (ya está hecho en CSS, no necesita dibujo). El paquete **no aparece en la tienda**
hasta que existan los dibujos de todo lo que trae: así nadie paga por algo invisible.

Pasos:
1. Genera `art-src/pijamada-1.jpg` (bloque de estilo + bloque de abajo) y `art-src/mesa-pijamada.jpg`.
2. Optimiza y corta, en este orden (desde la raíz del repo): `python art-src/mesas.py` y luego `python art-src/slice.py`
   (slice.py escribe la lista de arte, que incluye las mesas). Si mesas.py retoca otras mesas, descártalas con `git checkout`.
3. En Paddle crea el producto «Pack Pijamada» con un precio de US$ 4.99 y añade su ID a
   `NEXT_PUBLIC_PADDLE_PRICES` en Vercel: `{"…": "…", "pijamada": "pri_…"}`. Redeploy.

## `pijamada-1.jpg` · hoja mixta (16)

Bloque de estilo de siempre y después:

```
Theme: cozy pajama party at night, soft flannel textures, tiny stars, crescent moons, warm lamp glow; palette lilac #b9a3ff, night blue #4a3a86, butter #ffd36e, coral #ff8a7a, cream #fff6ea.
Cells have DIFFERENT object types; follow the type rule of each cell exactly.
- AVATAR cells: a cute character HEAD portrait, front facing, inside a soft pastel circle badge; every avatar badge the same size.
- CARD BACK cells: a playing-card back, portrait rounded rectangle (aspect 5:7) filling 85% of the cell height, flat front view, decorative border and a small centered sock emblem, pattern fills the whole card; all card backs the same size and corner radius.
- FRAME cells: a round avatar frame, a circular ring seen from the front, the inside of the ring left EMPTY showing the green background, ring thickness about 15% of its diameter, decorations may stick out a little but never cover the empty center; all rings the same diameter.
- PESTE cells: a single stinky cartoon SOCK character (the villain "La Peste"), side view with the toe pointing LEFT, a few small wavy stink lines, same size as a card.
Reading order left-to-right, top-to-bottom:
1 AVATAR sleepy fluffy white sheep wearing a striped nightcap, eyes half closed,
2 AVATAR soft brown teddy bear plush with visible stitches and a patched ear,
3 AVATAR fluffy white pillow character with a sleepy smile and a feather sticking out,
4 AVATAR cat wearing a lilac pajama hood with moon prints, yawning,
5 AVATAR pink bunny slipper character with floppy ears and a tough little frown,
6 AVATAR mug of hot cocoa character with marshmallows on top and rosy cheeks,
7 AVATAR glowing lava lamp character with floating blobs, purple and coral,
8 AVATAR raccoon wearing a sleeping eye mask pushed up on its forehead, mischievous grin,
9 CARD BACK night-blue flannel pajama stripes with little yellow crescent moons,
10 CARD BACK pillow fight: soft lilac background full of floating white feathers and two tiny pillows,
11 CARD BACK patchwork quilt of pastel squares with stitched stars and hearts,
12 FRAME ring made of small plump pastel pillows,
13 FRAME ring of warm glowing fairy string lights on a thin wire,
14 FRAME ring of tiny fluffy sheep jumping one after another in a circle,
15 PESTE the stinky green-gray sock wearing a striped nightcap and a tiny pajama collar, sleepy grumpy face,
16 PESTE the stinky green-gray sock sleeping with a sleeping eye mask and a big "zzz" bubble, snoring.
```

> Si la Peste o algo sale muy parecido al verde del fondo, usa magenta `#FF00FF` en el bloque de estilo.

## `mesa-pijamada.jpg` · mesa «Fuerte de sábanas»

Imagen **horizontal 16:9** (2000×1125 o similar), sin fondo chroma: es el tapete completo de la mesa.

```
Top-down view of a cozy blanket fort floor, a big soft quilted blanket in warm cream and peach with subtle flannel texture filling the whole image. The CENTER 70% must stay calm and almost empty (soft fabric only) because game cards are placed there. Decorations ONLY along the edges and corners: plump pastel pillows, a glowing warm string of fairy lights, an open storybook, a small flashlight with a soft light cone, a plate of cookies, a mug of hot cocoa, a plush sheep, scattered tiny stars and moons embroidered on the fabric, a lilac blanket edge with stitched border. Style: cozy kawaii illustration, soft rounded shapes, gentle cel shading, warm pastel palette (cream #fff6ea, peach #f3c99a, lilac #b9a3ff, butter #ffd36e, coral #ff8a7a). No characters in the center, no text, no watermark, no harsh shadows.
```
