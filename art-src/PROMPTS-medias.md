# Medias nuevas: épicas, legendarias y versiones especiales

Las medias actuales (`apps/web/public/art/socks/*.webp`, unos 217×340 px) son calcetines de perfil,
puño arriba, talón y punta abajo **a la izquierda**, con contorno ciruela grueso, colores planos pastel,
un motivo grande en el centro y motivos pequeños repartidos. Todo lo nuevo debe verse igual para
convivir en la misma mano.

> **Hecho:** las 4 hojas ya están cortadas y en el juego (`python art-src/slice.py socks-especial socks-epic socks-legend`).

Cuando me pases las hojas, las corto, quito el verde, las guardo en `webp` y las conecto a la
Calcepedia (nombre, rareza y descripción) y a los retos.

---

## Bloque de estilo (pégalo siempre primero)

```
Cozy kawaii laundry-room card game art. A single tube sock seen from the side: ribbed cuff at the top, leg going down, heel and toe pointing to the LEFT at the bottom, same proportions as a classic crew sock. Thick clean dark-plum outline (#3b2f4a), flat pastel colors with gentle cel shading and one small white highlight, soft contrasting color on cuff, heel and toe. One big cute sticker-like motif in the middle of the leg with a thin white sticker border, and small matching motifs scattered around it. Sticker-like readability at small sizes. No text, no letters, no numbers, no watermark.
```

## Hoja 3×3 (pégala al final de cada prompt)

```
Sprite sheet, perfectly square image, exactly 3 columns x 3 rows of equal square cells, no gaps, no grid lines. Solid flat pure green background (#00FF00) outside the socks; no green inside the socks. Each cell holds ONE sock, all socks the same size and the same pose (heel and toe to the LEFT), centered, never touching the cell edges. Reading order left-to-right, top-to-bottom:
```

---

## Hoja 1: épicas (salen en el mazo, más raras)

Rareza **épica**. Más detalle que las comunes: un segundo color de acento, un borde de puño
decorado y algún brillo suave, pero el mismo contorno.

```
[bloque de estilo]
These are EPIC rarity socks: a bit more ornate than common ones, a decorated cuff band and a soft inner glow around the main motif.
[hoja 3×3]
1 DRAGON: mint-green sock with small scales pattern, cute baby dragon motif breathing a tiny flame, little flames scattered.
2 ASTRONAUT: white and silver sock with a NASA-free space helmet motif with a cute face inside, tiny planets and stars.
3 MERMAID: teal-to-lilac gradient sock with fish-scale pattern, mermaid tail motif, bubbles and shells.
4 ROBOT: light steel-blue sock with bolts on the cuff, round friendly robot head motif with antenna, small gears.
5 NINJA: dark navy sock with a red cuff, cute ninja mask eyes motif, tiny shuriken stars.
6 VOLCANO: charcoal sock with orange lava drips from the cuff, smiling little volcano motif, embers.
7 GALAXY: deep purple sock with swirling galaxy pattern, ringed planet motif, many tiny stars.
8 PIRATE: cream and red striped sock, cute pirate skull with a bow (not scary) motif, tiny anchors and coins.
9 WIZARD: indigo sock with a crescent-moon cuff, pointy wizard hat motif with stars, tiny sparkles and potions.
```

| Celda | id | Nombre | Descripción sugerida |
|:-:|---|---|---|
| 1 | `dragon` | Dragoncito | Calienta el cajón cuando estornuda |
| 2 | `astronauta` | Astronauta | Flota en el cesto sin gravedad |
| 3 | `sirena` | Sirena | Solo se lava con agua salada |
| 4 | `robot` | Robot | Se dobla solo, pero hace ruido |
| 5 | `ninja` | Ninja | Desaparece antes de que lo busques |
| 6 | `volcan` | Volcán | Sale de la secadora echando humo |
| 7 | `galaxia` | Galaxia | Hay un universo entero en el talón |
| 8 | `pirata` | Pirata | Esconde un tesoro en la punta |
| 9 | `mago` | Mago | Hace aparecer a su pareja… a veces |

---

## Hoja 2: legendarias (premio de retos y de colección)

Rareza **legendaria**. **No salen en el mazo** hasta que las ganas: cada una es el premio de un reto o
de completar una parte de la Calcepedia, y desde ahí puede salir en tus partidas.

```
[bloque de estilo]
These are LEGENDARY rarity socks: luxurious, with gold thread embroidery on the cuff, heel and toe, a radiant halo of light behind the main motif, small golden sparkles. Still cute and readable, never realistic.
[hoja 3×3]
1 ROYAL CROWN: deep red velvet sock with ermine-white cuff, golden crown motif with gems.
2 GOLD MEDAL: navy sock with a ribbon-striped cuff, shiny gold first-place medal motif, confetti.
3 PHOENIX: orange-to-gold sock with feather pattern, cute phoenix bird with flame wings motif.
4 HOURGLASS: sand-beige sock with a calendar-dots pattern, glowing golden hourglass motif, tiny suns and moons.
5 BOOK OF SOCKS: cream sock with a library pattern, an open magic book motif with tiny socks flying out of its pages.
6 GOLDEN FLY: lime-green sock with stink-wave pattern, cute golden fly with a tiny crown motif.
7 DIAMOND: icy pale-blue sock with crystal facets pattern, big sparkling diamond motif.
8 COSMIC RAINBOW: dark sky sock with a rainbow arching across, shooting stars, glowing outline.
9 THE LOST SOCK: a ghostly half-transparent pastel sock with a question-mark-shaped sparkle motif, tiny washing-machine bubbles, it looks like it is slowly fading.
```

| Celda | id | Nombre | Cómo se gana |
|:-:|---|---|---|
| 1 | `corona` | Corona real | Reto «Al podio» final (salir primero 25 veces) |
| 2 | `medalla` | Medalla de oro | Reto «Al podio» II (salir primero 5 veces) |
| 3 | `fenix` | Fénix | Reto «Cliente frecuente» II (50 partidas) |
| 4 | `reloj` | Reloj de arena | Reto «Racha» (7 días seguidos) |
| 5 | `libro` | Libro de calcetines | Reto «Coleccionista» II (20 calcetines registrados) |
| 6 | `mosca-dorada` | Mosca dorada | Ahora es un estilo de La Peste (art/peste): reto «Imán de pestes» IV (50 veces con La Peste) |
| 7 | `diamante` | Diamante | Reto «Juntapares» final (500 pares) |
| 8 | `arcoiris-cosmico` | Arcoíris cósmico | Reto «Medias especiales» II (5 especiales) |
| 9 | `perdido` | El calcetín perdido | Reto «Coleccionista» III (los 40 del mazo) |

---

## Hojas 3 y 4: versión especial de las 31 medias (4×4)

Hoy la media especial **usa el mismo dibujo** que la normal y solo cambia la carta: fondo
dorado-arcoíris, borde dorado, un barrido de brillo que se mueve y un ✨ en la esquina. Con estas dos
hojas cada media especial tendría **dibujo propio**.

Sube como referencia la hoja de medias normales correspondiente (las dos de 4×4 que ya tienes) y
pega el bloque de estilo, la parte común de abajo y la lista de la hoja.

### Parte común

```
Reference image attached: a 4x4 sheet of the NORMAL versions of these socks. Redraw EVERY sock as its SPECIAL deluxe version, keeping the same cell and the same order: exactly the same sock shape, colors, pattern and main motif, but the main motif is now embroidered with shiny gold thread, the cuff has a golden band with a tiny star, the fabric has a subtle holographic pastel sheen, and 3 to 5 small four-pointed golden sparkles float around the sock. Keep each one clearly recognizable as the same sock.
Sprite sheet, perfectly square image, exactly 4 columns x 4 rows of equal square cells, no gaps, no grid lines. Solid flat pure green background (#00FF00) outside the socks; no green inside the socks. All socks the same size and the same pose: cuff at the top, heel and toe pointing to the LEFT. Each sock centered in its cell, never touching the cell edges. Reading order left-to-right, top-to-bottom:
```

### Hoja 3 (referencia: la hoja que empieza con La Peste)

```
1 EMPTY CELL: leave it plain green, no sock.
2 Strawberry sock (cream with strawberries, coral cuff).
3 Avocado sock (mint with avocado halves).
4 Kitten sock (cream with a cat face and paw prints, yellow cuff).
5 Pizza sock (yellow with pizza slices).
6 Starry night sock (navy with moons and stars).
7 Rainbow stripes sock (pastel rainbow stripes with a rainbow motif).
8 Grandpa argyle sock (cream with lilac and yellow diamonds).
9 Football sock (white with soccer balls).
10 Christmas sweater sock (red with a Christmas tree and snowflakes).
11 Pumpkin sock (orange with a smiling pumpkin).
12 Dino sock (mint with a cute green dinosaur and footprints).
13 Hearts sock (cream with coral hearts).
14 Rocket sock (blue with rockets and stars).
15 Penguin sock (pale lilac with a penguin and snowflakes).
16 Monday sock (worn-out gray sock with a tired sad face): make it a "golden comeback" version, a little less saggy, still sleepy.
```

### Hoja 4 (referencia: la hoja que empieza con la rana)

```
1 Frog sock (cream with frog faces, yellow cuff).
2 Pineapple sock (yellow lattice with pineapples).
3 Ghost sock (lilac with cute ghosts).
4 Octopus sock (coral with an octopus and bubbles).
5 Mushroom sock (red with spotted mushrooms).
6 Taco sock (yellow with smiling tacos).
7 Gamer sock (lilac with a pixel game controller and pixel hearts).
8 Unicorn sock (lilac with a unicorn head and rainbows).
9 Bee sock (yellow stripes with bees).
10 Watermelon sock (red with seeds and a watermelon slice).
11 Panda sock (cream with pandas and bamboo, black cuff and toe).
12 Rocker sock (dark plum with lightning bolts, red cuff).
13 Donut sock (pink with sprinkled donuts).
14 Cloud sock (lilac with a smiling cloud and raindrops).
15 Turtle sock (beige honeycomb with a turtle).
16 Cactus sock (cream with potted cacti).
```

| Hoja | Celdas → id del juego |
|---|---|
| 3 | (vacía), fresita, aguacate, gatito, pizza, estrellado, arcoiris, abuelo, futbolero, navideno, calabaza, dino, corazones, cohete, pinguino, lunes |
| 4 | rana, pina, fantasma, pulpo, hongo, taco, gamer, unicornio, abeja, sandia, panda, rock, donut, nube, tortuga, cactus |

Se guardan en `apps/web/public/art/socks-especial/<id>.webp`. Las cartas especiales mantienen el
fondo dorado y el ✨ además del dibujo nuevo.

> Si la IA dibuja alguna media hacia la derecha, no hace falta repetirla: al recortarlas la giro.

---

## Variante: hoja de temporada (opcional)

Para sacar medias por evento (Navidad, Halloween, Día de la Madre…), usa el mismo bloque de estilo y
la hoja 3×3 con 9 motivos del tema. Esas medias pueden ser **épicas de temporada**: solo salen en el
mazo durante el evento y después quedan registradas en la Calcepedia de quien las juntó.
