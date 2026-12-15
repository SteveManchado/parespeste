# Fondos de sala (vista desde arriba · día y noche)

El anfitrión elige el fondo de la sala (o «Al azar»). Todos ven el **mismo** fondo y cada uno lo ve en
la versión que toca con su tema: **día** con el tema claro y **noche** con el oscuro.

## La idea: el suelo de un lugar, visto desde arriba

Nada de escenas en perspectiva (cuartos con ventana, paisajes): esas solo se ven bien en horizontal y
en el celular en vertical se pierde casi todo. Cada fondo es **una superficie vista desde arriba**: el
suelo, la manta o la mesa de un lugar, como las mesas de antes (nieve, pijamada, slime). La decoración
va pegada a los **bordes**, como un marco, y el **centro queda despejado**, porque encima va el juego.

Así funciona en cualquier pantalla. La imagen se ajusta para llenar la pantalla y se recorta lo que sobra:
- **Horizontal (computador o celular acostado):** se ve casi entera.
- **Vertical (celular):** solo se ve una **franja central** de más o menos un tercio del ancho. Se
  pierden los costados, pero se ven el **borde de arriba y el de abajo**.

Por eso los objetos no van solo en las esquinas: también tiene que haber cosas en **el centro del
borde de arriba y del de abajo** (y en el centro de cada costado), para que el marco se note también
en vertical.

## Cómo generarlos

1. Genera la versión de **día** con el bloque de estilo + el bloque «Día» del fondo.
2. Para la de **noche**, usa la imagen de día **como referencia** (editar o imagen a imagen) con el
   bloque de estilo + el bloque «Noche». Tiene que ser **la misma composición**: mismos objetos en el
   mismo sitio, solo cambia la luz. Así no salta nada al cambiar de tema.
3. Guárdalas en `art-src/` como `fondo-<clave>-dia.jpg` y `fondo-<clave>-noche.jpg`
   (por ejemplo `fondo-picnic-dia.jpg`).
4. Avísame: las optimizo con `python art-src/fondos.py` y aparecen solas en el selector de la sala.

**Formato:** horizontal **16:9** (2400×1350 o 2000×1125). Sin texto ni marca de agua.

## Bloque de estilo (va al inicio de TODOS)

```
Seamless TOP-DOWN view (camera looking straight down, flat, no perspective, no horizon, no walls, no sky) of a surface that fills the whole 16:9 image edge to edge, like a game table mat. Decorations form a soft FRAME hugging all four edges: objects in the four corners AND near the middle of the top edge, the bottom edge, the left edge and the right edge, all touching or slightly cut by the image border. The CENTER 60% of the image is calm and empty (only the surface texture, very subtle), because game cards and UI go on top; nothing important in the center. Every object is seen from directly above, lying flat on the surface. Style: cozy kawaii illustration, soft rounded shapes, gentle cel shading, thin soft outlines, low contrast, no pure white and no pure black, no harsh shadows, no busy tiny patterns in the center. No characters standing, no people, no text, no letters, no logos, no watermark.
```

---

## 1 · `lavanderia` · Mesa de doblar de la lavandería

**Día**
```
Day version. The surface is a big folding table of a cozy laundromat: soft mint-and-cream checkered oilcloth with a faint fabric texture. Around the edges, seen from above: neat stacks of folded towels in pastel colors, a wicker laundry basket with colorful socks peeking out, a detergent bottle and a box of soap powder, clothespins scattered, a small sewing kit with a spool of thread, a few floating soap bubbles, a single lost sock near the middle of the bottom edge, a small potted plant near the middle of the top edge. Bright and airy palette: cream #fff6ea, mint #bfeee0, butter yellow #ffd36e, coral #ff8a7a, lilac #b9a3ff.
```

**Noche**
```
Night version of the SAME image, same composition, every object in the same place. The laundromat is closed and lit only by a warm desk lamp glow near one corner and the soft blue glow of a washing machine light spilling onto the table. The oilcloth turns deep plum and teal #2a2346, #2f5a5e; towels and socks in muted pastel tones; soap bubbles catch tiny highlights. Dark but not black, calm and cozy.
```

## 2 · `picnic` · Manta de picnic en el césped

**Día**
```
Day version. The surface is a large picnic blanket with a soft gingham pattern (coral and cream) laid on fresh green grass; the grass shows only along the outer edges. Around the edges, seen from above: a wicker picnic basket, a thermos and two cups, a plate of sandwiches cut in triangles, strawberries and a watermelon slice, a folded pair of striped socks drying in the sun, a few daisies and clover on the grass, a ladybug, a small kite lying on the grass near the middle of the top edge, a frisbee near the middle of the bottom edge. Sunny palette: grass #b9e3a6, coral #ff8a7a, cream #fff6ea, butter #ffd36e, mint #4fc4a6.
```

**Noche**
```
Night version of the SAME image, same composition, every object in the same place. A summer night picnic: a glowing camping lantern near one corner casting a warm circle of light, tiny fireflies floating over the grass, the blanket and grass in deep blue-green shadows #1f2f3a, #23403a, fruit and basket in muted tones, a few stars reflected as tiny sparkles. Dark but not black, peaceful.
```

## 3 · `azotea` · Azotea con baldosas de barro

**Día**
```
Day version. The surface is a sunny rooftop floor of warm terracotta tiles with soft grout lines. Around the edges, seen from above: potted plants (succulents, a small lemon tree, herbs), a metal watering can, a laundry basket full of folded clothes, a drying rack with socks and a shirt seen from above, a coiled garden hose, a sleeping cat curled up near the middle of the right edge, the soft shadow of a clothesline with hanging socks crossing the top edge. Warm palette: terracotta #f0b89a, cream #fff1dc, leafy greens #9fd39a, sky-blue accents #cfe9ff, coral #ff8a7a.
```

**Noche**
```
Night version of the SAME image, same composition, every object in the same place. Warm string lights zigzag along the edges casting little pools of golden light, moonlight gives a cool blue tint to the tiles #2a2c4a, #3a3350, plants in dark teal, the cat still sleeping. Dark but not black, peaceful and dreamy.
```

## 4 · `cabana` · Suelo de la cabaña en la nieve

**Día**
```
Day version. The surface is the warm wooden plank floor of a mountain cabin with a big round braided cream rug covering most of the center (the rug is the calm area). Around the edges, seen from above: a plaid red wool blanket folded, knitted wool socks and mittens, a mug of hot cocoa with marshmallows, a stack of firewood logs, a pine branch with little cones, a few snowflakes and melting snow from boots near the middle of the bottom edge, a basket of yarn balls with knitting needles near the middle of the top edge. Cozy palette: warm wood #d8b48a, cream #fff6ea, plaid red #e2604f, pine green #7fb38a, icy blue accents #dff1ff.
```

**Noche**
```
Night version of the SAME image, same composition, every object in the same place. The floor is lit only by the warm orange glow of an unseen fireplace coming from one side and a small candle near a corner, long soft shadows, wood in deep brown #4a3226, the rug in muted warm grey, a faint cool moonlight from a window on the opposite side. Dark but not black, snug.
```

## 5 · `playa` · Toalla en la arena

**Día**
```
Day version. The surface is soft golden sand with a large striped beach towel (mint and cream stripes) laid across the center (the towel is the calm area). Around the edges, seen from above: a closed beach umbrella, flip-flops, a pair of colorful socks stuffed in a sneaker, a bucket and spade, seashells and a starfish, a sun hat, a cold drink with a straw, gentle foamy waves touching the sand along the top edge. Summer palette: sand #f6dca8, mint #bfeee0, cream #fff6ea, coral #ff8a7a, sea blue #8fd3e8.
```

**Noche**
```
Night version of the SAME image, same composition, every object in the same place. Moonlit beach: cool silver-blue light on the sand #2b3350, the waves along the top edge glowing softly with bioluminescent cyan sparkles, a small lantern near one corner with a warm glow, seashells catching tiny highlights. Dark but not black, calm.
```

---

## Mesas viejas que pasan a ser fondos

Las mesas que ya tenían este estilo sirven tal cual de **día**; solo les falta la versión de **noche**,
que se genera igual (la imagen de día como referencia + un bloque «Noche»). **Pijamada** y **slime** ya
están listas y salen en el selector.

| Clave | Día (ya existe) | Noche |
|---|---|---|
| `pijamada` | `art-src/mesa-pijamada.jpg` | ✓ lista |
| `slime` | `art-src/mesa-slime.jpg` | ✓ lista |
| `nieve` | `art-src/mesa-nieve.jpg` | falta (o se usa `cabana`, que es el mismo ambiente) |
| `noche` | `art-src/mesa-noche.jpg` | falta (ya es oscura: sirve de noche y su día sería una versión clara) |
| `neon` | `art-src/mesa-neon.jpg` | falta (igual que la anterior) |
