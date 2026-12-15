# Rediseño de interfaz: iconos, piezas de partida y plantillas de pantalla

Tres bloques: **iconos** para reemplazar los emojis del sistema, **piezas de partida** (lavadora, tendedero,
contadores, zona de mano…) y **maquetas por relación de aspecto**, que sirven de plantilla visual para
el sistema de contenedores. Todo pertenece al set **Standard** (el que viene por defecto). Los sets de
temporada parten de aquí (ver `PROMPTS-sets.md`).

Orden de uso: pega **primero el bloque de estilo** y luego el de la hoja. Las celdas se leen de
izquierda a derecha y de arriba abajo. Guarda cada hoja en `art-src/` con el nombre indicado y avísame.

---

## Bloque de estilo (para iconos y piezas)

```
Game UI asset sheet, perfectly square image, exactly 4 columns x 4 rows of equal square cells, no gaps, no grid lines, no text, no letters, no numbers, no watermark. Solid flat pure green background (#00FF00) filling the entire image. Each cell contains exactly ONE item, centered, about 70% of the cell, never touching cell edges. Same camera angle (straight front view), same scale, same lighting and same line weight in every cell. Style: cozy kawaii laundry-room game, soft rounded chunky shapes, thick clean dark-plum outline (#3b2f4a), flat colors with gentle cel shading and one small white highlight, warm pastel palette (cream #fff6ea, mint #4fc4a6, coral #ff8a7a, butter yellow #ffd36e, lilac #b9a3ff). Objects feel like soft toys or stickers, readable at 24 pixels: simple silhouettes, few details, no tiny lines. No faces unless asked. No green tones inside the items, no cast shadows on the background.
```

---

## 1 · Iconos (4 hojas · 64 iconos)

Reemplazan los emojis de la app (🎮 👥 🛍️ ⚙️ 🚪 🎣 ✋ ☁️ 💎…). Añade esta línea tras el bloque de estilo:

```
These are interface ICONS: bold, symmetric when possible, centered silhouette, no background badge, no circle behind them.
```

### `iconos-1.png` · Menú y navegación

```
Reading order left-to-right, top-to-bottom:
1 game controller (play), 2 two friends heads side by side (friends), 3 shopping bag with a sock tag (shop), 4 ID card with a sock portrait (profile),
5 gear (settings), 6 open book (rules), 7 graduation cap (tutorial), 8 smiling sun (day theme),
9 sleepy crescent moon (night theme), 10 round globe (language), 11 bold X made of two rounded bars (close), 12 bold rounded checkmark (done),
13 bold rounded plus (add), 14 magnifying glass (search), 15 two chain links (link), 16 clipboard (copy).
```

### `iconos-2.png` · Monedas y premios

```
Reading order left-to-right, top-to-bottom:
1 fluffy lint ball coin, cream and lilac (soft currency "pelusas"), 2 faceted lilac gem (premium), 3 chubby star, 4 three sparkles,
5 gold medal with ribbon, 6 silver medal with ribbon, 7 bronze medal with ribbon, 8 gold trophy cup,
9 gold crown, 10 gift box with bow, 11 closed padlock, 12 open padlock with key,
13 level badge shield with a sock emblem, 14 t-shirt on a hanger (try on), 15 hand mirror (preview), 16 cookie (cookie consent).
```

### `iconos-3.png` · Sala y social

```
Reading order left-to-right, top-to-bottom:
1 door half open with an arrow out (leave room), 2 small wooden chair (seat), 3 friendly round robot head (bot player), 4 big open eye (spectate),
5 speech bubble (chat), 6 envelope with a heart seal (invite), 7 bell (notifications), 8 speaker with an X (muted),
9 speaker with sound waves (sound on), 10 microphone (voice), 11 vintage radio (narrator), 12 video camera (stream mode),
13 signal bars (connection), 14 cute ladybug (report bug), 15 rounded warning triangle with exclamation shape (warning), 16 pencil (edit).
```

### `iconos-4.png` · Acciones de partida

```
Reading order left-to-right, top-to-bottom:
1 fishing rod with a sock on the hook (steal a card), 2 open hand reaching (take), 3 hand palm down dropping a card (discard), 4 dice (random),
5 two crossing arrows (shuffle), 6 two circular arrows (rematch), 7 hourglass (waiting), 8 stopwatch (timer),
9 pause symbol as two rounded bars (pause), 10 ringing alarm clock (hurry), 11 dartboard (target player), 12 handshake (fair play),
13 phone rotating with a curved arrow (rotate device), 14 green stink cloud with wavy lines (La Peste smell), 15 single striped sock, 16 laundry basket full of socks.
```

---

## 2 · Piezas de partida (contenedores)

Son las «cajas» donde vive cada cosa de la mesa. Se piden **vacías y sin texto**: los números, nombres
y cartas los pone el juego encima. Las piezas anchas deben tener **el centro liso y uniforme** para
poder estirarlas sin deformar los bordes (técnica 9-slice).

### `partida-1.png` · Piezas cuadradas (4×4)

```
Reading order left-to-right, top-to-bottom:
1 front-loading washing machine seen straight on, round porthole EMPTY and dark inside, small blank display panel on top (draw pile),
2 same washing machine while spinning, porthole with swirling bubbles, little motion lines,
3 same washing machine, door open, glowing inside (deck empty / reshuffle),
4 wooden drawer slightly open, empty inside (completed pairs storage),
5 round blank counter badge, cream with plum outline, flat empty center (number goes here),
6 pill-shaped blank counter, cream, small sock silhouette on the left side, empty right side (pairs counter),
7 pill-shaped blank counter, cream, small card silhouette on the left side, empty right side (cards in hand counter),
8 circular timer ring, thick mint track, empty center,
9 blank player nameplate: soft fabric tag with a stitched border, empty, wide rectangle,
10 same nameplate glowing with butter-yellow light and sparkles (active turn),
11 same nameplate greyed out and slightly faded (disconnected player),
12 big rounded primary button, mint, empty, soft 3D bottom edge,
13 big rounded secondary button, cream, empty, soft 3D bottom edge,
14 big rounded danger button, coral, empty, soft 3D bottom edge,
15 small round notification badge, coral, empty center,
16 speech-bubble shaped toast panel, cream, empty.
```

### Piezas anchas (una imagen cada una, formato 16:9)

Añade esta línea al bloque de estilo, sustituyendo la parte de «4 columns x 4 rows»:

```
Single wide UI piece, 16:9 image, ONE object centered horizontally, filling about 90% of the width, on solid flat pure green background (#00FF00). The middle part of the object is plain, uniform and repeatable so it can be stretched horizontally; all decoration is at the two ends. No text.
```

| Archivo | Pieza (pega tras la línea anterior) |
|---|---|
| `partida-mano.png` | `A long laundry basket tray seen from the front, woven wicker rim, empty flat interior where playing cards will sit, handles at both ends (player hand zone).` |
| `partida-tendedero.png` | `A clothesline rope stretched between two little wooden posts, with evenly spaced empty wooden clothespins, nothing hanging (pairs zone).` |
| `partida-barra.png` | `A top bar made of soft quilted fabric, cream with mint piping, empty, rounded ends (top HUD bar).` |
| `partida-dock.png` | `A bottom dock made of a wooden shelf with soft rounded ends, empty, mint felt surface (action buttons dock).` |
| `partida-panel.png` | `A large modal window panel shaped like a pinned laundry note on cream paper, stitched border, wooden clothespin at the top center, empty (dialogs).` |

---

## 3 · Plantillas de pantalla por relación de aspecto

No son assets: son **maquetas** para decidir dónde vive cada contenedor en cada pantalla. Con ellas
defino las rejillas fijas (nada se mueve ni cambia de tamaño entre turnos). Genera una por formato.

```
Game screen layout MOCKUP for a cozy kawaii multiplayer card game about matching sock pairs, shown full-bleed in {RATIO} {ORIENTATION}, no device frame, no browser bars, no text. Flat wireframe-like illustration using the game style (cream, mint, coral, butter yellow, lilac, dark-plum outlines). The screen is fully used edge to edge and divided into clear fixed zones: a top HUD bar (room info, pause, settings); opponents' seats with avatar and nameplate around the table ({SEATS}); in the center a round felt table with the washing machine draw pile and the clothesline pairs zone; at the bottom the player's own seat with a long laundry basket hand zone holding a fan of cards; a small action dock with 2–3 big buttons; reactions and chat buttons in a corner. Each zone is a soft rounded container with consistent margins, aligned to an invisible grid, nothing overlapping. Readable hierarchy: the player's hand and the active turn are the most prominent.
```

| Archivo | `{RATIO}` | `{ORIENTATION}` | `{SEATS}` |
|---|---|---|---|
| `layout-movil-v.png` | 9:19.5 | portrait phone | opponents stacked across the top in one row of small avatars |
| `layout-movil-h.png` | 19.5:9 | landscape phone | opponents along the top and both sides |
| `layout-tablet-v.png` | 3:4 | portrait tablet | opponents in an arc across the top half |
| `layout-tablet-h.png` | 4:3 | landscape tablet | opponents around the table in a circle |
| `layout-pc.png` | 16:10 | laptop screen | opponents around the table, chat panel docked on the right |
| `layout-pc-ancho.png` | 16:9 | desktop monitor | opponents around the table, chat panel docked on the right |
| `layout-ultra.png` | 21:9 | ultrawide monitor | opponents around the table, side panels for chat and player list |

> Nota de la primera tanda: el generador inventó barras de estrella, moneda y corazón en el HUD, que el
> juego no tiene. Si repites alguna maqueta, añade al final: `Top HUD contains ONLY: leave button, room
> code pill, pause, settings. No XP, coin or heart bars.`

### Lobby (sala de espera)

Mismo uso que la de partida: cambia `{RATIO}` y `{ORIENTATION}` según la tabla y guarda como
`layout-lobby-<formato>.png` (por ejemplo `layout-lobby-movil-v.png`).

```
Game screen layout MOCKUP for a cozy kawaii multiplayer card game about matching sock pairs: the WAITING ROOM before a match, shown full-bleed in {RATIO} {ORIENTATION}, no device frame, no browser bars, no text. Flat wireframe-like illustration using the game style (cream, mint, coral, butter yellow, lilac, dark-plum outlines). Fixed zones, all soft rounded containers aligned to an invisible grid, nothing overlapping: a top bar with a leave-door button, a big room-code pill with a copy button and a share button; the main area is a laundry room with 8 seats arranged around a round table, some seats filled with cute animal avatars on nameplates and a ready checkmark, empty seats shown as dashed outlines with a plus; a host settings card (round options as toggles and small segmented pickers); a chat panel with message bubbles and an input field (docked on the side on wide screens, as a collapsible bottom sheet on narrow ones); at the bottom a big primary "start" button and a secondary "invite friends" button.
```

### Menú principal

Guárdalo como `layout-menu-<formato>.png`.

```
Game screen layout MOCKUP for a cozy kawaii multiplayer card game about matching sock pairs: the MAIN MENU, shown full-bleed in {RATIO} {ORIENTATION}, no device frame, no browser bars, no text. Flat wireframe-like illustration using the game style (cream, mint, coral, butter yellow, lilac, dark-plum outlines). It must feel like a mobile game home screen, not a website: no long scrolling page, everything fits in one screen. Fixed zones: a top bar with the player's avatar, level badge, soft currency (lint ball) and premium gem counters and a settings gear; a hero area with the game logo and a washing machine mascot surrounded by flying socks; a stack of three big chunky buttons (quick play, create private room, join with code field); a bottom navigation dock with 5 illustrated tabs (play, friends, shop, profile, rules), the active one raised; a small daily reward gift bubble in a corner.
```
