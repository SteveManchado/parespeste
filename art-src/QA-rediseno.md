# QA del rediseño y plan de arreglo

Revisión del 15-12-2026 sobre la rama `rediseno`, en una sala con 6 jugadores (5 bots), de día y de noche:

| Formato | Tamaño probado |
|---|---|
| Celular vertical | 390×844 |
| Celular horizontal | 844×390 |
| Tablet vertical | 820×1180 |
| Tablet horizontal | 1180×820 |
| Portátil | 1366×768 y 1440×900 |
| Ultrawide | 2560×1080 |

Pantallas revisadas: portada, lobby, partida (buscar pares, robo, elegir vecino), tienda y ajustes. No revisé la pantalla de resultados.

---

## 1 · Causas de fondo

Casi todo lo que se ve mal sale de cinco problemas. Arreglar estos cinco arregla la mayoría de los síntomas.

### 1.1 Las piezas de arte se estiran

Barra, placas de jugador, cesto y estante se pintan con `border-image ... stretch`: el centro y los bordes se estiran a lo que mida la caja. Además, las esquinas se reducen distinto a lo ancho que a lo alto, así que los adornos salen aplastados. Lo medí en la página:

| Pieza | Archivo (px) | Caja en pantalla | Deformación del centro | Deformación de esquinas |
|---|---|---|---|---|
| Barra superior | `barra` 1600×276 | 354×52 a 1500×58 | **1,2× a 5,2× más ancha** (el acolchado se vuelve rombos alargados) | 0,84× |
| Placa de jugador | `plate` 439×240 | 60×106 (cel. vertical) | **0,21×**: 5 veces más alta | 1,0–1,2× |
| | | 173×46 (cel. horizontal) | 2,2× más ancha | |
| Cesto (mano) | `mano` 1600×355 | 288×291 (cel. vertical) | **0,13×**: el mimbre se estira 8 veces a lo alto | 0,75× |
| | | 1280×324 (ultrawide) | 0,65× | |
| Estante (botones) | `dock` 1600×278 | 288×54 a 1280×54 | 0,7× a 4× | 1,38× |

**Por qué pasa:** las piezas se dibujaron como una ilustración entera (un cesto, una barra) y se usan como marcos elásticos. Un marco elástico solo se ve bien si sus bordes son lisos o repetibles y el centro es liso.

### 1.2 Los estados de la lavadora tienen lienzos distintos

| Estado | Archivo | Tamaño (px) |
|---|---|---|
| Normal | `washer` | 186×240 |
| Girando | `washer-spin` | 243×240 |
| Abierta | `washer-open` | 249×240 |

La caja mantiene la proporción 186/240, así que la lavadora encoge y cambia de sitio cada vez que cambia de estado. Además son archivos de poca resolución (240 px de alto) que se muestran hasta a 260 px.

### 1.3 Los calcetines cambian de tamaño

- **En la mano:** las cartas se encogen para caber en el cesto (`Hand.fit` y los factores many/lots), así que cambian de tamaño cuando juntas pares o te roban. Miden desde 30×40 px (cel. horizontal) hasta 100×130 px.
- **En el tendedero:** los calcetines colgados miden entre 16 y 34 px, sin relación con los de la mano.
- **Los dibujos no son iguales de anchos:** van de 225×340 a 269×340, así que a la misma altura unos se ven más gordos que otros.
- **En el robo, en celular horizontal:** los dorsos del abanico quedan de unos 20 px, casi imposibles de tocar.

### 1.4 Las placas de jugador no tienen un formato por pantalla

Se usa la misma placa vertical para todo y se estira a lo que quepa:

- **Celular vertical:** 6 placas de 60 px en fila con scroll lateral. Los nombres quedan en 3 letras ("Bot L…") y los contadores "9 🧦 · 0✓" casi no se leen.
- **Celular horizontal:** la columna izquierda no cabe y el sexto jugador sale cortado abajo.
- **Escritorio y tablet:** nombres cortados ("Bot Sr. Pelot…", "Calcetín64 (t…").
- **En todos los formatos:** el marco del avatar (cosmético) se come la mitad de la placa.

### 1.5 Hay franjas que se deslizan donde debería haber un menú

| Dónde | Qué pasa |
|---|---|
| Estante de acciones | Fila con scroll lateral. En celular vertical solo se ven "¡Listo!" y "Cómo me ven"; Barajar, Auto, Tapar, Avisos y Guarda pares quedan escondidos detrás de una flecha › |
| Selector "Cómo mostrarás tus calcetines cuando te roben" | Fila de 7 botones (Fila, Abanico, Escalera, Círculo, Montón, Desorden, Libre) debajo del estante: una línea más de interfaz en tablet y escritorio |
| Placas de jugador en celular vertical | Scroll lateral |
| Flechas ‹ › de scroll | Quedan flotando en sitios raros: encima del tendedero (cel. horizontal), encima de una placa (tablet) y debajo de ¡Listo! (tablet horizontal) |
| Ajustes del lobby en celular | Filas de opciones que se salen por la derecha (el "31" de Pares en el mazo queda cortado) dentro de una caja con scroll propio |

---

## 2 · Problemas por pantalla y formato

### Partida

| Formato | Problema |
|---|---|
| Todos | Barra superior: el acolchado se estira (ver 1.1). Lleva demasiados botones: código, invitar, ronda, tiempo, pausa, idioma, tema, reacciones, reglas y salir. El selector de idioma no pinta nada en una partida |
| Todos | Las etiquetas "Lavadora" y "Cajón de pares" se montan sobre el dibujo o quedan sueltas debajo |
| Todos | Al robar, la lavadora y el tendedero siguen debajo, atenuados, y compiten con los dorsos |
| Todos | 4 botones flotantes a la derecha (radio, micrófono, reacciones, chat): en vertical tapan el cesto y los ajustes |
| Cel. vertical | La pastilla de pausa sale cortada ("2:0…") |
| Cel. vertical | El cesto es un cuadrado con el mimbre estirado 8 veces |
| Cel. horizontal | La columna de jugadores no cabe; el centro (lavadora y tendedero) queda en una franja de ~110 px y la lavadora se corta arriba |
| Cel. horizontal | Al robar, los dorsos se ven diminutos |
| Tablet vertical | La pastilla "Ronda 1" se parte en dos líneas |
| Tablet vertical | El cesto ocupa medio alto con 2 filas de cartas enormes y el centro queda vacío |
| Escritorio y ultrawide | Todo muy pequeño en el centro de un fondo enorme: el texto de ayuda del robo ("Bot Tufito los puso así…") queda en ~10 px |
| Noche | Las piezas siguen siendo de día (barra, placas, cesto, lavadora claras sobre fondo oscuro) y los botones de la barra salen como círculos oscuros sobre el acolchado claro |

### Lobby

| Formato | Problema |
|---|---|
| Cel. vertical | Las sillas de la izquierda y la derecha se tocan entre sí; los nombres quedan en "Bot …" |
| Cel. vertical | Los botones de cada silla (◀ ▶ ✕) miden unos 16 px, muy por debajo de los 44 px mínimos para el dedo |
| Cel. vertical | "Añadir bot" está escondido (solo queda tocar una silla libre) |
| Cel. vertical | Los ajustes de la sala son una caja pequeña con scroll propio, tapada por los botones flotantes |
| Cel. horizontal | Los ajustes se llevan el 40 % del ancho; la mesa y las sillas quedan diminutas |
| Todos | El estante de madera de abajo se aplasta alrededor del botón Empezar (esquinas 1,38×) |
| Todos | La mesa redonda es una elipse lisa de CSS; no tiene dibujo propio |

### Portada

| Formato | Problema |
|---|---|
| Cel. horizontal y escritorio | El menú de arriba son enlaces de texto (Jugar, Amigos, Tienda…): sigue pareciendo una web |
| Cel. horizontal | La línea de iniciar sesión y la flecha ▾ quedan escondidas o sueltas |

### Tienda, ajustes, amigos, perfil y reglas

Todavía no tienen rediseño. Son páginas web con buscador, desplegables nativos cortados ("Todas las col…"), pestañas tipo píldora y scroll de página. Quedan fuera de este QA; el plan las deja para el final (fase F).

### Emojis

Encontré un fallo que explica buena parte de los emojis que veías: la función que cambia emojis por iconos se saltaba el primer emoji de cada texto, que casi siempre es el icono del botón. Por eso Invitar, Cómo me ven, Barajar, Sacar de la lavadora y otros salían con el emoji del sistema aunque el dibujo existía. **Ya está arreglado** en `lib/icons.tsx` (sin commit).

Los emojis que quedan, y qué hacer con cada uno:

| Emoji | Dónde | Qué hacer |
|---|---|---|
| ✓ ✅ | Listo, amigos, tienda (21 usos) | Usar el icono `check`, que ya existe |
| ✕ | Cerrar, expulsar (15) | Usar `close`, que ya existe |
| 👀 | Mirando, destapar | Usar `spectate`, que ya existe |
| 🤢 | Te quedaste con La Peste | Usar `stink`, que ya existe |
| ☕ | Espera tu turno | Usar `waiting`, que ya existe |
| 🗣 🤐 | Voz en la sala | Usar `mic` / `muted`, que ya existen |
| 🛠 | Admin de la tienda | Usar `settings`, que ya existe |
| ↺ | Repetir tutorial | Usar `rematch`, que ya existe |
| 💫 | Efectos | Usar `sparkles`, que ya existe |
| 🪰 | La Peste, pestes del perfil y ranking (19 usos) | **Icono nuevo `fly`** |
| 🍿 | Espectadores | **Nuevo `popcorn`** |
| 😬 | Le roban | **Nuevo `victim`** |
| 🎉 | Saliste, ganaste | **Nuevo `party`** |
| 🫧 | Sacar de la lavadora | **Nuevo `bubbles`** |
| 🙈 | Tapar | **Nuevo `hide`** |
| 😄 | Botón de reacciones | **Nuevo `react`** |
| 👋 | Solicitudes de amistad | **Nuevo `wave`** |
| 💚 | Mensajes de agradecimiento | **Nuevo `heart`** |
| ▶ ◀ | Mover silla, empezar | **Nuevos `arrow-left` y `arrow-right`** |
| ▾ ← | Más abajo, volver | **Nuevos `chevron-down` y `back`** |
| ⋯ | Menú de opciones (nuevo) | **Nuevo `more`** |
| ▭ 🪭 🗂 🌀 ⭕ | Selector de colocación al robar | **7 iconos nuevos**, uno por forma: `lay-fila`, `lay-abanico`, `lay-escalera`, `lay-circulo`, `lay-monton`, `lay-desorden`, `lay-libre` |
| 🐶 😂 🔥 … | `lib/cosmetics.ts` | Nada: son claves de reacciones y avatares que ya tienen dibujo |
| 🇪🇸 … | Idioma | Nada: Windows ya los pinta como letras (ES, GB…), que se ve bien |

Además, los iconos actuales tienen lienzos de distinto ancho (de 130×160 a 196×160), así que dentro de los botones no quedan alineados. Todos deberían ser cuadrados.

---

## 3 · Cómo debe funcionar (reglas para el arreglo)

1. **Nada se estira.** Cada pieza es de uno de dos tipos:
   - **Marco:** esquinas con adornos, bordes lisos o repetibles, centro liso. Se puede alargar sin que se note.
   - **Ilustración:** lavadora, tendedero, asas del cesto, mesa del lobby. Solo se escala entero, manteniendo su proporción.
2. **Las esquinas siempre se reducen igual a lo ancho que a lo alto**, con un tamaño fijo por formato: 16 px en celular, 20 px en tablet, 24 px en escritorio.
3. **Las cartas tienen 4 tamaños fijos** y nunca se encogen. Si no caben, el cesto se desliza hacia abajo en lugar de reducirlas (en el celular acostado, el estante pasa a una columna para que quepan dos filas):

   | Tamaño | Medida (px) | Dónde |
   |---|---|---|
   | S | 48×67 | Celular horizontal |
   | M | 62×87 | Celular vertical (3 filas de 4) |
   | L | 96×128 | Tablet y portátil |
   | XL | 116×154 | Escritorio grande y ultrawide |

   El ajuste "Cartas grandes" sube un tamaño. El calcetín va centrado en una caja fija dentro de la carta, así no importa que el dibujo sea más ancho o más estrecho.
4. **Sin franjas que se deslizan en la partida.** El estante solo tiene 2 botones:
   - la **acción principal** (¡Listo!, Sacar, Robar), grande y siempre visible
   - **Opciones**, que abre un menú: una hoja desde abajo en celular y un desplegable encima del botón en tablet y escritorio

   El menú Opciones lleva:
   - Barajar
   - Cómo me ven
   - Auto (interruptor)
   - Tapar (interruptor)
   - Avisos (contador)
   - "Cómo mostrar mis calcetines cuando me roben": una cuadrícula de 7 casillas con dibujo, que reemplaza a la fila de botones

   Estoy de acuerdo contigo: el desplegable es lo mejor. Ordena la pantalla y funciona igual en todos los formatos.
5. **Barra superior con huecos fijos:** [salir] [código · ronda] … [tiempo] [pausa] [⋯]. Idioma, tema, reglas e invitar van dentro de ⋯.
6. **Social en un solo botón** en vertical: radio, micrófono, reacciones y chat se abren desde un botón que despliega los otros. En horizontal se mantiene la columna derecha, con su hueco reservado.
7. **Placas de jugador con dos formatos fijos**, nunca estirados:

   | Formato | Medida (px) | Contenido | Dónde |
   |---|---|---|---|
   | Ficha horizontal | 118×44 | Avatar de 32, nombre en una línea, contadores | Celular vertical: cuadrícula de 3×2 (4×2 con 7–8 jugadores), sin scroll |
   | | 160×36 | Igual | Celular horizontal: columna izquierda, caben 8 |
   | Tarjeta vertical | 120×112 | Avatar de 56, nombre en hasta 2 líneas, contadores | Tablet y escritorio, en fila |

   El marco de avatar se muestra solo en la tarjeta vertical. En la ficha se ve el avatar limpio, con un aro de color en el turno. Mínimos de texto: nombre 12 px, contadores 11 px.
8. **Lobby:**
   - Las herramientas de cada silla se abren al tocarla (mover, hacer anfitrión, expulsar), con botones de 44 px.
   - Los ajustes de la sala en celular son un botón "Ajustes" con resumen ("6 jugadores · 60 s · Auto") que abre una hoja.
   - Las filas de opciones pasan a selectores − valor + que siempre caben.

---

## 4 · Arte para generar o regenerar

Todo de día y de noche (la noche con los mismos nombres en su carpeta del set), en `.png` sobre fondo verde (#00FF00). Yo quito el verde y los recorto a `.webp`. Los prompts listos para pegar están en `PROMPTS-fase-E.md`.

### 4.1 Marcos (bordes lisos, adornos solo en las esquinas)

Frase para todos los marcos:

> *Frame for a game UI 9-slice: ornaments only inside the four corner squares, straight plain edges between them (no patterns that change along the edge), flat plain center, transparent background outside the frame*

| Archivo | Lienzo (px) | Esquina (px) | Para qué | Nota |
|---|---|---|---|---|
| `barra` | 768×192 | 96 | Barra superior | Borde de tela cosida; centro liso color crema |
| `tela-acolchada` | 256×256 | — | Relleno de la barra (repetido) | **Textura repetible** sin costuras: *seamless tileable quilted fabric texture* |
| `dock` | 768×192 | 96 | Estante de acción | Madera con esquinas talladas; centro liso |
| `plate` | 384×384 | 96 | Placa de jugador (ficha y tarjeta) | Papel; centro liso |
| `plate-turn` | 384×384 | 96 | Placa con turno | Misma forma que `plate`, borde dorado |
| `plate-off` | 384×384 | 96 | Placa de jugador que ya salió | Misma forma, gris |
| `panel` | 768×768 | 160 | Ajustes, menú Opciones, ventanas | |
| `hoja` | 768×512 | 128 | Hoja desde abajo (celular) | Solo esquinas de arriba redondeadas, con asa; borde inferior recto |
| `toast` | 768×192 | 96 | Línea de ayuda y avisos | |
| `pill` | 256×128 | 64 | Pastillas (ronda, tiempo, contadores) | |
| `btn-primary` / `btn-secondary` / `btn-danger` | 384×192 | 64 | Botones | Centro liso para que el texto se lea |

### 4.2 El cesto

El cesto se compone de tres piezas para que nunca se estire:

| Archivo | Lienzo (px) | Esquina (px) | Nota |
|---|---|---|---|
| `cesto-borde` | 1024×512 | 128 | Marco del borde de mimbre; **el tramo entre esquinas debe ser repetible** (se repite, no se estira); centro transparente |
| `cesto-forro` | 256×256 | — | Tela lisa clara del interior, **repetible**, para que las cartas se lean |
| `cesto-asa` | 192×256 | — | Una asa (la otra se hace en espejo); solo se ve en horizontal |

### 4.3 Ilustraciones (se escalan enteras)

| Archivo | Lienzo (px) | Proporción | Nota |
|---|---|---|---|
| `washer`, `washer-spin`, `washer-open` | **512×640 los tres** | 4:5 | **Mismo lienzo, misma posición y mismo tamaño de lavadora**: solo cambia la puerta, el tambor y el movimiento. Más grande que hoy, que es de 240 de alto |
| `tendedero-ancho` | 1600×400 | 4:1 | Horizontal y escritorio. Postes en los extremos y **8 pinzas a la misma distancia** (yo cuelgo los calcetines en esas posiciones) |
| `tendedero-corto` | 1200×480 | 5:2 | Celular y tablet vertical, 5 pinzas |
| `mesa-lobby` | 1600×1000 | 8:5 | Mesa redonda vista desde arriba, en óvalo, con hueco claro en el centro para la lavadora |

### 4.4 Iconos

Hoja con el mismo estilo que `iconos-1…4`, cada icono en **lienzo cuadrado de 160×160** con el dibujo centrado y 12 px de margen. Si se puede, regenerar también los 64 actuales en lienzo cuadrado, para que queden alineados.

22 nuevos:

| Grupo | Iconos |
|---|---|
| Partida | `fly` (mosca de La Peste), `popcorn`, `victim` (cara de susto), `party`, `bubbles`, `hide` (manos tapando) |
| Social | `react` (carita), `wave` (mano saludando), `heart` |
| Navegación | `arrow-left`, `arrow-right`, `chevron-down`, `back`, `more` (tres puntos) |
| Colocación de calcetines al robar | `lay-fila`, `lay-abanico`, `lay-escalera`, `lay-circulo`, `lay-monton`, `lay-desorden`, `lay-libre` (7 dorsos de carta pequeños en cada forma) |

**En total:** 15 piezas de marco y cesto, 7 ilustraciones y 22 iconos, cada uno de día y de noche.

---

## 5 · Orden de trabajo

| Fase | Qué | Necesita arte nuevo |
|---|---|---|
| A | Iconos que ya existen en lugar de los emojis de la tabla (✓ ✕ 👀 🤢 ☕ …) y fallo de `ico()` (hecho) | No |
| B | Estante con acción principal y menú Opciones; selector de colocación dentro del menú; barra superior con huecos fijos y menú ⋯; botón social único en vertical | No (usa los iconos actuales y luego los nuevos) |
| C | Cartas de tamaño fijo; placas de jugador en ficha o tarjeta; tendedero con posiciones fijas | No para la estructura; el tendedero nuevo lo mejora |
| D | Esquinas con escala uniforme y bordes en `round`. Con el arte actual las esquinas dejan de aplastarse ya; el centro solo se arregla del todo con el arte nuevo | Mejor con el arte nuevo |
| E | Montar las piezas nuevas (marcos, cesto, lavadora, tendedero, mesa) de día y de noche | **Sí** |
| F | Lobby (herramientas de silla, hoja de ajustes) y, después, tienda, ajustes, amigos y perfil con los mismos marcos | Usa los marcos de E |

Las fases A a D se pueden hacer mientras generas el arte. Cada fase se prueba en los 6 formatos antes de pasar a la siguiente.
