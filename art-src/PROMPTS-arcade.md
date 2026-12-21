# Arte del modo arcade · 3 hojas + 4 tarjetas de modo (+ noche)

Para Gemini (Nano Banana), igual que `PROMPTS-fase-E.md`: todo en **un mismo chat**, **un mensaje por imagen**.
Pega **primero el bloque de estilo** y, en el mismo mensaje, el de la hoja. Cuando una imagen salga bien,
**descárgala antes de seguir** y guárdala en `art-src/` con el nombre indicado. Si una celda sale mal,
regenera solo esa hoja. Yo quito el verde, recorto y escalo (`python art-src/slice.py`, que ampliaré con estas hojas).

Las hojas no llevan texto: los nombres, números y avisos los pone el juego.
El nombre del objeto central es provisional: «suavizante» (frasco de suavizante de ropa).

---

## Bloque de estilo (va al inicio de las tres hojas)

```
Game UI asset sheet, perfectly square image, exactly 4 columns x 4 rows of equal square cells, no gaps, no grid lines, no text, no letters, no numbers, no watermark. Solid flat pure green background (#00FF00) filling the entire image. Each cell contains exactly ONE item, centered, about 70% of the cell, never touching cell edges. Same camera angle (straight front view), same scale, same lighting and same line weight in every cell. Style: cozy kawaii laundry-room game, soft rounded chunky shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and one small white highlight, warm pastel palette (cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b9a3ff). Objects feel like soft toys or stickers, readable at 24 pixels: simple silhouettes, few details, no tiny lines. No faces unless asked. All colors fully opaque: no transparency, no glass, no see-through parts. No green tones inside the items, no cast shadows on the background.
```

---

## 1 · `arcade-1.png` · El suavizante y sus efectos

El frasco es **siempre el mismo objeto** (lila, tapa crema) para que se reconozca en cualquier estado.

```
Reading order left-to-right, top-to-bottom:
1 a sealed fabric-softener bottle, round chubby shape, lilac liquid, round cream cap, a blank label with one small sparkle emblem (the mystery bottle everyone sees),
2 the same bottle hanging by its neck from a wooden clothespin, with a few water drops falling (freshly washed, protected),
3 the same bottle with the cap popped off, tiny sparkles and bubbles rising (ready to use),
4 the same bottle tipped on its side, empty, one last drop (used up),
5 a golden magic lamp with a curly wish smoke rising and ending in three tiny sock silhouettes (wish effect),
6 a washing machine drum seen from the front with a strong spiral vortex inside and flying bubbles (spin effect),
7 a metal laundry hook pulling a striped sock out of a basket, small sparkling eye above it (pick a victim),
8 a striped sock dropping into a bucket of soapy water with a big splash (soak),
9 a wooden clothespin shaped like a closed padlock (shield),
10 a magnifying glass over a small basket of socks, sparkles (radar),
11 two different socks swapping places with two curved arrows (trade),
12 a lilac card back with a small softener bottle sticker on its corner (a card that came with a softener),
13 an empty slot: a dashed rounded square outline with a very faint bottle silhouette inside,
14 a filled slot: a cream rounded square frame with a soft lilac glow and the bottle inside,
15 a small round cream badge with a plum outline and a tiny bottle in the middle (seat marker),
16 a cute round hand snatching a bottle out of a basket (steal the softener).
```

---

## 2 · `arcade-2.png` · Efectos y lavadora

Piezas para animar los efectos. Los humos, remolinos y escudos se piden como **anillos u hojas opacas**
(sin transparencia) con el centro liso.

```
Reading order left-to-right, top-to-bottom:
1 a front-loading washing machine with its soap drawer on top slid open and a lilac bottle popping out, sparkles,
2 the same washing machine in a frenzy: shaking, blurred swirl in the porthole, stars and bubbles, motion lines,
3 the same washing machine with the door open and socks flying out in a circular arc,
4 the same washing machine with the door open and a swirl pulling socks in,
5 a fluffy lilac and gold genie smoke puff, wide swirl, no face,
6 one striped sock flying with a sparkling comet trail (a wish pair on its way),
7 three pairs of socks fanned out of a small smoke cloud (three wishes granted),
8 a round spiral whirlpool, lilac and mint swirl, flat plain center,
9 a water splash crown with droplets, seen from the front (soak),
10 a big metal hook on a rope swinging in, with a motion arc,
11 a magnifying lens with a cone of light scanning (radar),
12 a round bubble shield drawn as a thick cream ring with small white highlights and sparkles, plain flat center (freshly washed),
13 a round pop burst ring of lilac sparkles (softener obtained),
14 a chunky yellow lightning bolt (arcade speed),
15 a sleepy sock with curly zzz shapes, no letters (turn spent),
16 two socks colliding in a starburst (trade impact).
```

---

## 3 · `arcade-3.png` · 1v1, equipos y marcador

```
Reading order left-to-right, top-to-bottom:
1 a small pennant flag, coral, with a sock emblem (team 1),
2 a small pennant flag, mint, with a sock emblem (team 2),
3 a small pennant flag, lilac, with a sock emblem (team 3),
4 a small pennant flag, butter yellow, with a sock emblem (team 4),
5 two striped socks crossed like swords with a small spark between them (duel, 1 vs 1),
6 an empty round pip, cream, thick plum outline (round not played),
7 a mint round pip with a bold checkmark (round won),
8 a coral round pip with a bold X (round lost),
9 a gold trophy cup held up by two cartoon hands, one from each side (team wins),
10 a dull grey-green pennant flag with a tiny housefly and stink wisps (team that lost with the Pest),
11 a cartoon hand passing a sock to another hand with a curved arrow (pass to an ally),
12 a friendly little sock ghost with a tiny halo (ally who already finished),
13 a retro arcade joystick with a striped sock as its ball top (arcade mode badge),
14 empty,
15 empty,
16 empty.
```

---

## 4 · Tarjetas de modo (4 imágenes, 4:3)

Para elegir modo al crear la sala. Son escenas completas (sin fondo verde), sin texto ni marco:
el juego las recorta con esquinas redondeadas.

```
Cozy kawaii laundry-room game illustration, 4:3 image, full-bleed scene, no border, no frame, no text, no letters, no numbers. Thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and small white highlights, warm pastel palette (cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b9a3ff). One clear focal point in the center, simple shapes, readable as a small thumbnail. Scene: {SCENE}
```

| Archivo | `{SCENE}` |
|---|---|
| `modo-clasico.png` | `a round felt table with a washing machine in the middle and four sleepy friends around it, a clothesline of pairs above, calm and cozy.` |
| `modo-arcade.png` | `the same round table with a washing machine that shoots lilac softener bottles, sparkles and a genie smoke swirl rising, playful and energetic, retro arcade colors.` |
| `modo-duelo.png` | `two cartoon sock characters facing each other over a small table with a washing machine between them, a spark crossing their gaze, friendly duel.` |
| `modo-equipos.png` | `two teams of sock characters, one with coral pennants and one with mint pennants, cheering on opposite sides of a round table with a washing machine.` |

---

## Noche

Las hojas del arte actual son claras (en la partida de noche se ven con tinta oscura). Si más adelante quieres
versión de noche, igual que en `PROMPTS-fase-E.md`, pídela **una por hoja** en el mismo chat, justo después de
descargar cada una:

```
Same image, same layout and shapes, but in dark night colors: deep plum (#15121e, #2a2340) with muted pastel accents and soft glow. Keep the green background.
```

Guárdalas como `arcade-1-noche.png`, `arcade-2-noche.png` y `arcade-3-noche.png`. Las tarjetas de modo no la necesitan.

**Total: 7 generaciones** (3 hojas + 4 tarjetas). Nombres de celda para `slice.py`, en orden de lectura:

- `arcade-1`: `bottle bottle-dry bottle-open bottle-empty genio centrifugado gancho remojo candado radar trueque card-bottle slot-empty slot-full seat-badge snatch`
- `arcade-2`: `washer-drawer washer-frenzy washer-out washer-in smoke twin-sock pairs-fan whirl splash hook lens shield pop bolt zzz clash`
- `arcade-3`: `flag-1 flag-2 flag-3 flag-4 duel pip pip-win pip-loss trophy flag-lost pass ghost badge`

---

## Duende y Cambio de ciclo · 2 stickers sueltos

Mientras no existan, el juego usa `remojo.webp` (Duende) y `whirl.webp` (Cambio de ciclo): ver `ART_ALIAS` en
`apps/web/components/Arcade.tsx`. Igual que las hojas: un mensaje por imagen en el mismo chat, primero el bloque
de estilo de abajo y luego el del objeto.

```
Single game UI sticker, perfectly square image, ONE item centered, about 70% of the image, never touching the edges, no text, no letters, no numbers, no watermark. Solid flat pure green background (#00FF00) filling the entire image. Straight front view. Style: cozy kawaii laundry-room game, soft rounded chunky shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and one small white highlight, warm pastel palette (cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b9a3ff). Looks like a soft toy or sticker, readable at 24 pixels: simple silhouette, few details, no tiny lines. All colors fully opaque: no transparency, no glass. No green tones inside the item, no cast shadow on the background.
```

`duende.png`:

```
Item: a tiny mischievous laundry goblin (the only item with a face: big curious eyes, cheeky grin, pointy ears, a little lilac pointed hat), tiptoeing sideways while hugging a striped coral sock almost as big as itself, one finger on its lips (shh), two small sparkles.
```

`ciclo.png`:

```
Item: a round washing-machine program dial knob seen from the front, cream with a mint rim, with one thick butter-yellow arrow looping around it and doing a U-turn back the other way (a reversing arrow), small motion lines and two sparkles.
```

Quítales el verde, recórtalas y guárdalas como `apps/web/public/art/arcade/duende.webp` y `ciclo.webp` (200 px);
luego quita sus alias de `ART_ALIAS`.
