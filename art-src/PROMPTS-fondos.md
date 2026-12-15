# Fondos de sala (5 escenarios × día y noche)

El anfitrión elige el fondo de la sala (o «Al azar»). Todos los jugadores ven el **mismo** escenario y
cada uno lo ve en la versión que toca con su tema: **día** con el tema claro y **noche** con el oscuro.

## Cómo generarlos

1. Genera primero la versión de **día** (bloque de estilo + bloque «Día» del escenario).
2. Para la de **noche**, usa la imagen de día como **referencia** (imagen a imagen o «editar») y pega
   el bloque de estilo + el bloque «Noche». Así queda **la misma escena con la misma composición**: si
   los muebles se mueven entre día y noche, se nota al cambiar de tema.
3. Guarda en `art-src/` con estos nombres exactos (`.jpg` o `.png`):
   `fondo-<clave>-dia.jpg` y `fondo-<clave>-noche.jpg`, por ejemplo `fondo-azotea-dia.jpg`.
4. Avísame: los optimizo con `python art-src/fondos.py` y salen solos en el selector de la sala
   (un escenario aparece en cuanto tiene su versión de día; sin la de noche se oscurece con un filtro).

**Formato:** horizontal 16:9 (2400×1350 o 1920×1080), sin texto ni marca de agua.
**Ojo con el celular:** en vertical se recorta el **centro** de la imagen (más o menos un tercio del
ancho). Lo importante tiene que caber en esa franja central y verse bien recortado.
**Encima va la interfaz** (barra, placas de jugadores, cesto, lavadora…). Por eso el fondo es tranquilo:
poco detalle y poco contraste, sin manchas blancas ni negras puras, y el centro más despejado que los
bordes. Que sea un *ambiente*, no una ilustración protagonista.

## Bloque de estilo (va al inicio de TODOS)

```
Wide 16:9 background illustration for a cozy casual card game, seen from a slightly elevated front view, like a stage set. Soft painterly kawaii style, rounded shapes, gentle cel shading, very soft depth of field so the far background is a bit blurry. Calm and low-contrast: no pure white and no pure black areas, no harsh shadows, no busy small patterns. The CENTER of the image stays open and simple (floor, soft wall, empty space) because game UI is placed on top; details live along the left and right sides and near the top. The middle vertical third must still read as a complete, pleasant scene when cropped for a phone screen. No characters, no people, no text, no letters, no logos, no watermark.
```

---

## 1 · `lavanderia` · Lavandería del barrio

**Día**
```
Day version. A friendly neighborhood laundromat interior: a row of round-door washing machines along the left and right walls, a big window with soft morning sunlight, folded towels on wooden shelves, a hanging plant, a laundry basket with colorful socks, soap bubbles floating gently in the air. Warm light palette: cream walls #fff6ea, mint machines #9fe3cf, butter yellow accents #ffd36e, coral details #ff8a7a, light wooden floor. Bright, airy and cheerful, but soft.
```

**Noche**
```
Night version of the SAME laundromat, same composition, same furniture in the same places. The window shows a deep blue night sky with a crescent moon and a few stars. Lit only by a few warm hanging lamps and the soft glow of the washing machine doors. Dark cozy palette: deep plum and navy walls #2a2346, muted teal machines #3f6e74, warm amber lamp light #ffcf7a in small pools, floating bubbles catching the light. Dark but not black, calm and moody.
```

## 2 · `azotea` · Azotea con tendederos

**Día**
```
Day version. A sunny rooftop terrace with clotheslines strung from side to side, colorful socks, shirts and bedsheets hanging and gently waving, wooden clothespins, potted plants and a small watering can at the edges, a soft city skyline far behind under a pale blue sky with fluffy clouds. Palette: sky #cfe9ff, cream walls #fff1dc, terracotta floor tiles #f0b89a, mint and coral clothes, butter yellow sunlight.
```

**Noche**
```
Night version of the SAME rooftop, same composition, same clotheslines and clothes in the same places. Navy night sky #1f2347 with a big soft moon and stars, warm string lights zigzagging between the clotheslines, the far city skyline with tiny lit windows. Palette: deep navy and plum, warm string-light glow #ffd27a, clothes in muted pastel tones. Dark but not black, peaceful.
```

## 3 · `pijamada` · Cuarto de pijamada

**Día**
```
Day version. A kid's bedroom set up for a sleepover: a blanket fort made of sheets and chairs on one side, a bunk bed on the other, many plump pillows and plush toys, a rug in the middle, a window with soft afternoon light, paper stars hanging from the ceiling, socks scattered playfully on the floor near the edges. Palette: lilac walls #e7dcff, cream #fff6ea, peach #f3c99a, butter #ffd36e, coral #ff8a7a.
```

**Noche**
```
Night version of the SAME bedroom, same composition, same furniture in the same places. Lights off: a small flashlight cone glowing inside the blanket fort, a star projector casting soft dots of light on the walls and ceiling, fairy lights around the bunk bed, the window shows a starry sky. Palette: deep lavender #2b2450, indigo shadows, warm flashlight glow #ffd98a, tiny cyan and pink projected stars. Dark but not black, dreamy.
```

## 4 · `campamento` · Campamento en el bosque

**Día**
```
Day version. A cozy forest camping clearing: a canvas tent on one side, a rope clothesline between two trees with socks and a towel drying, a wooden log bench, a cold campfire circle of stones, a small wooden table with a laundry basin, pine trees and soft green hills behind, a pale blue sky. Palette: soft greens #b9e3c6, warm wood #d9a676, cream canvas #fff1dc, butter sunlight #ffd36e, coral accents.
```

**Noche**
```
Night version of the SAME campsite, same composition, same tent, trees and clothesline in the same places. The campfire is lit with a warm orange glow, fireflies floating, a big starry sky with a soft milky way above the pine trees, a lantern hanging on the tent. Palette: deep forest blue #1d2a3a, dark teal pines, warm fire glow #ffb46a in a soft circle, tiny yellow fireflies. Dark but not black, cozy.
```

## 5 · `nieve` · Cabaña en la nieve

**Día**
```
Day version. Inside a snowy mountain cabin: a stone fireplace with a gentle fire on one side, knitted stockings and wool socks hanging from the mantel, a big window showing snowy pine trees and soft falling snow, a cozy armchair with a plaid blanket, a mug of hot cocoa, warm wooden walls. Palette: soft icy blue outside #dff1ff, warm wood #d8b48a, cream #fff6ea, red plaid accents #e2604f, butter firelight.
```

**Noche**
```
Night version of the SAME cabin, same composition, same fireplace, window and armchair in the same places. Outside the window: a dark blue snowy night with a soft green and violet aurora in the sky. Inside lit only by the fireplace and a small candle, warm orange light on the wood, long soft shadows. Palette: deep night blue #1c2440 outside, dark warm wood #5a3c2c, firelight #ffb46a, aurora greens #7fe0c0 and violets #b9a3ff. Dark but not black, snug.
```
