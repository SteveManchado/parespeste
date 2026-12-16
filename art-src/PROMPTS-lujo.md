# Colección de lujo · dorsos y marcos (2 hojas, 32 cosméticos) · pendiente de dibujar

Cosméticos caros de la tienda (miles de pelusas o nivel alto) y premios de los retos más difíciles.
**Ya están registrados en el juego**: no aparecen en la tienda ni en los retos hasta que exista su dibujo,
así que basta con generar las hojas, guardarlas en `art-src/` con el nombre exacto y cortarlas:

```
python art-src/slice.py
```

Igual que las demás hojas: imagen **cuadrada** (2048×2048 o 1024×1024), **4×4 celdas**, orden izquierda → derecha,
arriba → abajo. Prompts en inglés. Pega **primero el bloque de estilo** y después el bloque de la hoja.

Estas dos hojas usan fondo **magenta** `#FF00FF` (no verde): llevan esmeraldas, jade y brillos verdes que se
confundirían con el verde chroma.

## Bloque de estilo (lujo)

```
Sprite sheet, perfectly square image, exactly 4 columns x 4 rows of equal square cells, no gaps, no borders, no grid lines, no text, no numbers, no letters, no watermark. Solid flat pure magenta background (#FF00FF) filling the entire image. Each cell contains exactly ONE object, centered, fully inside its cell with generous margin, never touching or crossing cell edges. Same camera angle, same scale and same lighting in every cell. Style: premium kawaii game asset, luxurious and shiny but still cute, soft rounded shapes, thick clean dark-plum outline (#3b2f4a), rich jewel colors with polished metal highlights, crisp sparkles and small white specular highlights, gentle cel shading. No cast shadows on the background, no magenta or pink-magenta tones inside the objects.
```

---

## `dorsos-lujo.jpg` · Dorsos de lujo (16)

```
Each cell is a playing-card BACK: a portrait rounded rectangle (aspect 5:7) filling 85% of the cell height, flat front view, exactly the same size and corner radius in every cell, an ornate decorative border and a small centered sock emblem, the pattern fills the whole card.
Reading order left-to-right, top-to-bottom:
1 glossy black obsidian with fine gold filigree and a gold sock emblem,
2 white marble with thin gold veins and a gold border,
3 royal purple velvet with gold embroidery and tiny pearls,
4 deep sapphire blue with silver art deco lines and small stars,
5 emerald green lacquer with gold art deco fans,
6 ruby red lacquer with gold scrollwork,
7 iridescent mother-of-pearl with soft rainbow shimmer,
8 clear crystal glass card that splits light into rainbow refractions,
9 golden clockwork: interlocking brass gears and a tiny clock face,
10 blue-and-white porcelain with delicate flower patterns and a gold rim,
11 holographic foil that shifts from pink to cyan to gold,
12 golden dragon scales with a small jade dragon eye emblem,
13 crimson royal card with a jeweled crown and gold laurel,
14 midnight blue star map with gold constellation lines,
15 phoenix feathers in gold, orange and red with glowing embers,
16 black and gold legendary card with a laurel wreath around a golden sock trophy.
```

| Celda | Clave | Nombre | Cómo se consigue |
|---|---|---|---|
| 1 | `obsidiana` | Obsidiana | 6000 pelusas |
| 2 | `marmol` | Mármol y oro | 4500 pelusas |
| 3 | `terciopelo` | Terciopelo real | 5000 pelusas |
| 4 | `zafiro` | Zafiro | 5500 pelusas |
| 5 | `esmeralda` | Esmeralda | 5500 pelusas |
| 6 | `rubi` | Rubí | 5500 pelusas |
| 7 | `perla` | Nácar | 7000 pelusas |
| 8 | `prisma` | Cristal prisma | nivel 35 |
| 9 | `engranajes` | Relojería | nivel 40 |
| 10 | `porcelana` | Porcelana | 4000 pelusas |
| 11 | `holografico` | Holográfico | 8000 pelusas |
| 12 | `dragon-oro` | Escamas de dragón | reto: guardar 2000 pares |
| 13 | `corona-real` | Corona real | reto: salir primero 500 veces |
| 14 | `constelacion` | Constelaciones | reto: registrarte 100 días |
| 15 | `fenix` | Plumas de fénix | reto: jugar 100 días seguidos |
| 16 | `leyenda` | Leyenda | reto: jugar 1000 partidas |

---

## `marcos-lujo.jpg` · Marcos de lujo (16)

Los marcos marcados con ⟳ **giran** en el juego, así que deben verse **iguales todo alrededor** (sin parte de
arriba ni de abajo, sin cintas ni piezas sueltas). Los demás no giran y pueden tener una pieza arriba.

```
Each cell is a ROUND AVATAR FRAME: a circular ring seen from the front, the inside of the ring left EMPTY showing the magenta background, all rings the same diameter (about 80% of the cell), ring thickness about 15% of its diameter, decorations may stick out a little from the ring but never cover the empty center. Unless a cell says otherwise, the ring is RADIALLY SYMMETRIC: the same motif repeated evenly all the way around, no top or bottom, no ribbons, no single big ornament.
Reading order left-to-right, top-to-bottom:
1 thick polished gold ring engraved with a repeating laurel pattern,
2 ring of sparkling cut diamonds set in platinum, evenly spaced,
3 double strand of shiny white pearls,
4 silver ring set with sapphires alternating with tiny silver stars,
5 gold ring set with rubies alternating with small gold beads,
6 gold ring set with emeralds alternating with small gold beads,
7 radiant golden sun ring with short pointed rays evenly all around,
8 ornate stained-glass mandala ring in jewel colors,
9 golden planetary ring with tiny planets and moons evenly spaced along it,
10 ring of delicate crystal snowflakes evenly spaced,
11 swirling purple and teal cosmic vortex portal ring with sparkles,
12 black and gold ring with small gold crown motifs repeated evenly all around,
13 NOT symmetric: golden laurel wreath open at the top, tied with a small red ribbon at the bottom,
14 NOT symmetric: gold ring with a jeweled royal crown sitting on top,
15 NOT symmetric: phoenix with spread fiery wings wrapping around the ring, head at the top,
16 NOT symmetric: antique gold clock face ring with roman numerals and two small hands at the top.
```

| Celda | Clave | Nombre | Gira | Cómo se consigue |
|---|---|---|---|---|
| 1 | `aro-oro` | Aro de oro | ⟳ | 4000 pelusas |
| 2 | `diamantes` | Diamantes | ⟳ | 8000 pelusas |
| 3 | `perlas` | Collar de perlas | ⟳ | 5000 pelusas |
| 4 | `zafiros` | Zafiros | ⟳ | 5500 pelusas |
| 5 | `rubies` | Rubíes | ⟳ | 5500 pelusas |
| 6 | `esmeraldas` | Esmeraldas | ⟳ | 5500 pelusas |
| 7 | `sol` | Sol dorado | ⟳ | 6000 pelusas |
| 8 | `mandala` | Mandala | ⟳ | 4500 pelusas |
| 9 | `planetas` | Sistema solar | ⟳ | nivel 35 |
| 10 | `copos` | Copos de cristal | ⟳ | 3500 pelusas |
| 11 | `vortice` | Vórtice | ⟳ | reto: conseguir 15 medias especiales |
| 12 | `leyenda` | Leyenda | ⟳ | reto: jugar 1000 partidas |
| 13 | `laurel` | Laurel de campeón | — | reto: salir primero 250 veces |
| 14 | `corona-real` | Corona real | — | reto: salir primero 1000 veces |
| 15 | `fenix` | Fénix | — | reto: jugar 100 días seguidos |
| 16 | `reloj` | Reloj antiguo | — | nivel 40 |

> Si algún objeto sale con tonos rosa-magenta parecidos al fondo, regenera solo esa hoja con fondo verde
> `#00FF00` y avísame: hay que cambiar el color de recorte de esa hoja en `slice.py`.
