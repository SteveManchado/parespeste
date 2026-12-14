# Pack de reacciones (2 hojas · 32 reacciones nuevas)

Mismo formato que `reacciones.jpg`: imagen **cuadrada**, **4×4 celdas**, fondo verde chroma `#00FF00`,
cada reacción dentro de una **insignia redonda pastel con borde crema**. Guárdalas en `art-src/` como
`reacciones-2.jpg` y `reacciones-3.jpg` y avísame: las corto con `python art-src/slice.py`.

Pega **primero el bloque de estilo** y después el bloque de la hoja. El orden importa:
izquierda → derecha, arriba → abajo. Si una celda sale mal, regenera solo esa hoja.

## Bloque de estilo (va al inicio de las dos hojas)

```
Emoji reaction sticker sheet, perfectly square image, exactly 4 columns x 4 rows of equal square cells, no gaps, no grid lines, no text, no letters, no numbers, no watermark. Solid flat pure green background (#00FF00) filling the entire image outside the badges. Each cell contains exactly ONE round badge, centered, same size in every cell, about 80% of the cell, never touching cell edges. Each badge: a flat pastel circle (alternate lilac #b9a3ff, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, cream #fff6ea) with a thick cream-white ring border. Inside the badge, one expressive reaction drawn big and readable at 48 pixels: round butter-yellow emoji faces with soft blush cheeks, or cute objects and hands. Style: cozy kawaii game asset, soft rounded shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and a small white highlight, exaggerated cartoon expressions, consistent face shape, line weight and lighting in every cell. Hands are cute, rounded and peach colored with 4 fingers plus thumb clearly drawn. No green tones inside the badges, no cast shadows on the background.
```

---

### `reacciones-2.jpg` · Caras y burlas

```
Reading order left-to-right, top-to-bottom:
1 two big cartoon eyeballs glancing sideways with suspicious side-eye (👀),
2 yellow face doing a facepalm, one hand covering its forehead and eyes, exasperated (🤦),
3 yellow face with wide shocked eyes and one hand covering its mouth, gossip gasp (🫢),
4 yellow face laughing mockingly with eyes squeezed and tongue out, one hand pointing forward at the viewer, teasing (mocking point-and-laugh),
5 yellow face rolling its eyes upward, unimpressed (🙄),
6 yellow face thinking, hand on chin, one eyebrow raised (🤔),
7 yellow face asleep with a snot bubble and small "zzz" shapes drawn as curls, no letters (😴),
8 red angry face with steam puffs from the head (😡),
9 yellow face with party hat and party horn, confetti around (🥳),
10 yellow face with cool black sunglasses and a confident smirk (😎),
11 yellow face with finger over lips, shushing (🤫),
12 yellow face with tight teeth-showing awkward grimace (😬),
13 yellow face with huge shiny pleading puppy eyes (🥺),
14 yellow face with the top of the head exploding into a colorful cartoon puff, mind blown (🤯),
15 yellow face doing a military salute (🫡),
16 yellow clown face with red nose and rainbow hair tufts (🤡).
```

### `reacciones-3.jpg` · Gestos y cosas del juego

```
Reading order left-to-right, top-to-bottom:
1 cute hand giving a thumbs up with sparkles (👍),
2 cute hand giving a thumbs down (👎),
3 two hands pressed together begging please (🙏),
4 flexed cartoon bicep arm (💪),
5 hand waving goodbye with motion lines (👋),
6 hand with fingers crossed for luck (🤞),
7 hand pointing straight at the viewer, index finger in foreshortening, accusing "you!" (🫵),
8 striped popcorn bucket overflowing with popcorn, cute face (🍿),
9 cute fluffy white goat wearing a tiny gold crown (🐐),
10 salt shaker character pouting and spilling salt, salty mood (🧂),
11 red flashing police siren light with alarm rays (🚨),
12 dartboard target with a dart in the bullseye (🎯),
13 sneaky sock character wearing a black eye mask carrying a loot bag, thief (sock thief),
14 alarm clock character ringing and shaking, hurry up (⏰),
15 white surrender flag on a stick waving (🏳️),
16 party popper bursting confetti and streamers (🎉).
```

---

## Para cortarlas (lo agrego yo a `slice.py`)

| Hoja | Nombres de archivo en `public/art/reactions/` |
|------|-----------------------------------------------|
| `reacciones-2` | eyes facepalm gasp mock eyeroll think sleep angry party cool shush grimace plead boom salute clown |
| `reacciones-3` | thumbup thumbdn pray flex wave crossed you popcorn goat salt siren target thief hurry flag confetti |

Ojo: el servidor solo acepta las reacciones de `ALL_EMOTES` (`packages/engine/src/protocol.ts`), así que
activarlas en el juego pide tocar el motor y volver a desplegar el servidor, no solo la web.
