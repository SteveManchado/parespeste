# Arte nuevo para la tienda (8 hojas, 128 cosméticos)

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

## Avatares (4 hojas · 64 avatares)

Todas las hojas de avatares empiezan con esta línea (después del bloque de estilo):

```
Each cell is a character HEAD portrait, front facing, cute and friendly, inside a soft pastel circle badge of the same size in every cell, same head size in every cell.
```

### `avatares-3.png` · Animales

```
Reading order left-to-right, top-to-bottom:
1 lion with fluffy mane, 2 tiger, 3 cow with a little bell, 4 fluffy sheep,
5 giraffe, 6 hippo, 7 otter holding a pebble, 8 seal,
9 red crab, 10 colorful parrot, 11 tiny bat, 12 ring-tailed lemur,
13 llama with a knitted scarf, 14 grey mouse, 15 yellow duck, 16 deer with small antlers.
```

### `avatares-4.png` · Comida

```
Each character is a food item with a cute face. Reading order left-to-right, top-to-bottom:
1 avocado half, 2 cupcake with frosting, 3 salmon sushi, 4 taco,
5 pizza slice, 6 pink donut with sprinkles, 7 onigiri rice ball with nori, 8 boba milk tea cup,
9 toast slice with butter, 10 strawberry, 11 red mushroom with white dots, 12 fried egg,
13 ice cream cone, 14 chocolate chip cookie, 15 pickle, 16 popcorn bucket.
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

## Dorsos de carta (2 hojas · 32 dorsos)

Las dos hojas de dorsos empiezan con esta línea:

```
Each cell is a playing-card BACK: a portrait rounded rectangle (aspect 5:7) filling 85% of the cell height, flat front view, exactly the same size and corner radius in every cell, a decorative border and a small centered sock emblem, the pattern fills the whole card.
```

### `dorsos-1.png` · Texturas y naturaleza

```
Reading order left-to-right, top-to-bottom:
1 blue denim with orange stitching and a pocket, 2 cozy cable-knit sweater in cream, 3 red and green tartan plaid, 4 pastel flower meadow,
5 watermelon slices pattern, 6 blue sky with fluffy clouds, 7 ocean waves with little fish, 8 green forest leaves,
9 orange autumn leaves, 10 snowflakes on light blue, 11 pink cherry blossoms, 12 warm cartoon flames,
13 green circuit board with glowing lines, 14 lined notebook paper with doodles, 15 blue and white ceramic tiles, 16 folded origami paper cranes.
```

### `dorsos-2.png` · Fiestas y especiales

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

## `pestes-1.png` · Estilos de La Peste (16)

```
Each cell is a cartoon SOCK with EXACTLY the same silhouette, size and pose in every cell (cuff on top, toe pointing left), this sock is "The Pest": a smelly cursed sock that always carries a small cute fly badge on it. Reading order left-to-right, top-to-bottom:
1 pirate pest: striped, eye patch, tiny skull flag, 2 vampire pest: dark red and black with fangs and cape collar, 3 ghost pest: translucent white-lilac with a spooky face, 4 rainbow pest: pastel rainbow stripes with stink clouds,
5 frozen pest: inside an ice block with frost, 6 burning pest: orange with cartoon flames, 7 8-bit pest: made of big pixels, 8 robot pest: metal plates, bolts and a glowing eye,
9 mummy pest: wrapped in bandages, 10 christmas pest: red and white with a holly leaf and bell, 11 pumpkin pest: orange pumpkin texture with carved face, 12 galaxy pest: deep purple with stars,
13 bubblegum pest: pink sticky slime dripping, 14 swamp pest: brown mud with a tiny frog on top, 15 disco pest: silver mirror-ball glitter, 16 crystal pest: clear diamond with rainbow reflections.
```
