# QA general de ParesPeste (rama `rediseno`)

Revisión completa del 15/12/2026, después de las fases A–F y del arte nuevo de la fase E.

## Cómo se probó

- **Formatos:** computador 1440×900, tablet vertical 820×1180, celular vertical 390×844 y celular acostado 844×390.
- **Temas:** día y noche.
- **Partidas:**
  - 8 jugadores (7 bots) con el mazo completo (31 pares), radio apagada.
  - 2 jugadores con el mazo completo, radio encendida.
- **Fases de la partida:**
  - buscar pares
  - robar (yo, a otro jugador y a mí)
  - sacar de la lavadora
  - guardar par
  - terminar turno
  - resultados
- **Micrófono:** se probó con un micrófono simulado: mantener pulsado 🎙️, cuenta atrás roja de 10 s y soltar para enviar. Así no hace falta el permiso real del navegador.
- **Emojis:** se buscaron con un script en el texto visible de cada página y de cada menú de la sala, y también en el código.

Leyenda: ✅ corregido en esta revisión · ⚠️ pendiente (hace falta arte o una decisión) · ℹ️ se ve bien o es intencional.

---

## 1. Pantalla principal

| # | Qué | Estado |
|---|-----|--------|
| H1 | La lavadora con calcetines flotando se cambió por **un abanico de 5 cartas reales**: dos pares y La Peste en medio, con la mosca encima. Las cartas salen al azar en cada visita | ✅ |
| H2 | Los calcetines flotantes tapaban el subtítulo | ✅ (ya no existen) |
| H3 | «Salas públicas» se estiraba hasta la altura de «Cómo se juega» | ✅ |
| H4 | La flecha ▾ para bajar era texto; ahora es un icono | ✅ |
| H5 | En el celular acostado, la portada necesita desplazarse para ver «¿Primera vez?» | ℹ️ aceptable |
| H6 | El selector de idioma muestra banderas emoji. **En Windows salen como letras** («ES», «GB») | ✅ ver §8 |

## 2. Lobby

| # | Qué | Estado |
|---|-----|--------|
| L1 | Los nombres se cortaban («Calc…», «Bot D…»). Ahora usan hasta 2 líneas; en el celular acostado, las sillas son horizontales | ✅ |
| L2 | El botón ••• de la silla tapaba el nombre. Ahora va arriba a la izquierda | ✅ |
| L3 | Con 8 jugadores no hay sillas que se toquen en ningún formato (medido) | ℹ️ |
| L4 | Si un nombre es una sola palabra larga («Calcetín64QA»), se parte a la mitad en el celular vertical | ℹ️ preferible a cortarlo |
| L5 | Radio encendida: en el computador y en el celular acostado se ven 📻 y 🎙️ en la columna derecha. En el celular vertical quedan detrás del botón de reacciones (al tocarlo se despliegan) | ℹ️ intencional |
| L6 | El interruptor «Radio» se anunciaba como «📻 Radio» al lector de pantalla | ✅ |

## 3. Partida

| # | Qué | Estado |
|---|-----|--------|
| P1 | **Tendedero:** la caja era más alta que el dibujo. La etiqueta «Cajón de pares» quedaba lejos y los calcetines salían diminutos (tablet). Ahora tendedero y lavadora se miden con el hueco disponible y guardan la proporción del dibujo | ✅ |
| P2 | **Celular vertical:** la lavadora era el doble de grande que el tendedero. Ahora se equilibran | ✅ |
| P3 | **Celular acostado:** el texto «¡Todos buscan sus pares! Listos 6/8» quedaba encima de la cuerda. Ahora el estado va a la izquierda y el tendedero y la lavadora a la derecha. Al robar se usa todo el ancho como antes | ✅ |
| P4 | **Celular acostado:** las etiquetas «Roba» y «Le roban» tapaban el nombre en la lista de jugadores | ✅ |
| P5 | **Celular vertical con 7–8 jugadores:** cabían 4 letras del nombre. Ahora se ocultan «Bot » y «(tú)», así que se lee «Lava…», «Pelu…». Ahora el nombre va en su propia línea, a todo el ancho de la ficha y debajo del avatar y los contadores: con 8 jugadores se leen 7 de 8 nombres completos | ✅ |
| P6 | Los avisos («Bot X te robó: Unicornio») tapaban el código, el reloj y la pausa. Ahora salen debajo de la barra | ✅ |
| P7 | **Celular acostado:** el panel de reacciones se salía de la pantalla por la derecha (se perdía una columna). Ahora se abre a la izquierda del botón | ✅ |
| P8 | **Mazo completo con 2 jugadores:** tengo 17 calcetines y el cesto se desplaza en todos los formatos. Es la regla de la fase D («nunca se achican») | ℹ️ |
| P9 | El chat en el celular acostado deja el botón «Cerrar» pegado al borde inferior | ℹ️ menor |
| P10 | Robo en los 4 formatos (fila, montón, desorden y con 13 dorsos): se ve bien | ℹ️ |
| P11 | Me roban (celular vertical y acostado): estado y etiquetas correctos | ℹ️ |
| P12 | Micrófono: «Mantén pulsado» → botón rojo con cuenta atrás → al soltar vuelve a reposo. Sin errores en consola | ℹ️ |
| P13 | Cada carta tiene un tono de fondo propio (`art-src/tints.py`) para distinguir calcetines del mismo color; por ejemplo, calabaza y cactus se diferencian por el fondo | ℹ️ intencional |

## 4. Resultados

| # | Qué | Estado |
|---|-----|--------|
| R1 | En el computador, el botón «Tienda» quedaba cortado; en el celular acostado, la mosca ocupaba media pantalla. El dibujo y el título ahora se encogen según la altura de la pantalla | ✅ |
| R2 | En el celular acostado, la ventana sigue desplazándose para ver las 6–8 filas | ℹ️ aceptable |

## 5. Tienda

| # | Qué | Estado |
|---|-----|--------|
| T1 | Las categorías y los filtros eran tiras que se deslizaban y cortaban textos. Ahora usan cuadrícula (4 + 3) y 2 columnas | ✅ |
| T2 | Los iconos de las categorías eran emojis del sistema (🐱 🂠 ⭕ 🖼️ 😂, y 🧺 🪰 sin convertir). Ahora usan arte del juego (avatar gato, dorso cesto, marco, fondo, reacción risa) | ✅ |
| T3 | Los emblemas de los packs eran emojis (🦨 🕹️ 🎉 ✨ 🌙). Ahora 🦨 usa el avatar zorrillo y 🎉 ✨ 🌙 su icono. **🕹️ (Pack Arcade Neón) no tiene dibujo** | ✅ ver §8 |

## 6. Perfil, ajustes y demás páginas

| # | Qué | Estado |
|---|-----|--------|
| A1 | En «Tu perfil», las cifras (☁️ 🥇 🪰) eran emojis del sistema; ahora son iconos. Las 5 cifras caben en una fila en el computador (antes quedaban 4 + 1) | ✅ |
| A2 | En «Ajustes», el tema mostraba ☀️ y 🌙 del sistema. Ahora todos los selectores convierten sus emojis en iconos | ✅ |
| A3 | Error de hidratación en «Amigos» al cargar | ✅ (revisión anterior) |
| A4 | `/perfil` da 404. La navegación usa `/cuenta`, así que nadie llega a `/perfil`, pero quien escriba la dirección a mano ve el 404 | ✅ `/perfil` lleva a `/cuenta` |
| A5 | «Contacto» decía que pronto habría un correo. Ahora muestra info@v3d1.com (`CONTACT_EMAIL` en `lib/config.ts`) | ✅ |
| A6 | «Privacidad» dice «Última actualización: 2026», sin día ni mes | ✅ «15 de diciembre de 2026», con el formato de cada idioma (`LEGAL_UPDATED` en `Legal.tsx`) |
| A7 | El botón «Girar pantalla» de la barra (icono `rotate`) se ve como una mancha morada a 24 px | ✅ icono nuevo (§8) |
| A8 | 404, reglas, términos y reembolsos: bien en los 4 formatos | ℹ️ |

## 7. Tutorial

| # | Qué | Estado |
|---|-----|--------|
| U1 | **Celular acostado:** el botón «¡Empezar!» queda por debajo del borde (hay que desplazarse). Al avanzar, el texto de la instrucción queda detrás de la barra de navegación. Ahora la explicación va a la izquierda y la mesa a la derecha, y todos los pasos caben sin desplazarse | ✅ |
| U2 | El tutorial usa la mesa antigua (cajón de madera y cartas sin marco) y no el tendedero, el cesto ni las placas nuevas | ✅ Ahora usa el tendedero con los pares colgados, la lavadora nueva y el cesto de mimbre |
| U3 | Las cartas pequeñas cortan el nombre («Fresi…», «La P…») | ℹ️ menor |
| U4 | El botón para detener la voz era el emoji ⏹️; ahora es un icono | ✅ |

---

## 8. Emojis del sistema (generados el 15/12/2026)

Ya están hechos con `art-src/iconos_faltan.py` a partir de `art-src/fase-e/iconos-faltan.jpg` (el prompt está en `PROMPTS-iconos.md`):

| Icono | Dónde se usa |
|-------|--------------|
| 6 banderas (`flag-es/en/pt/fr/it/de`) | En el selector de idioma de la barra van como fondo, porque un `<option>` no admite imágenes. En «Ajustes → Idioma» se ven junto a cada idioma |
| `arcade` | Emblema del «Pack Arcade Neón» |
| `stop` | Botón «Detener la voz» del tutorial |
| `point` | Demo «Cómo se juega» de la portada (👉) |
| `rotate` | Botón «Girar pantalla» (sustituye al anterior, que no se entendía) |
| `frame` / `picture` | Categorías «Marcos» y «Fondos de perfil» de la tienda |

Ya no queda ningún emoji del sistema a la vista. En la lista desplegable del idioma solo se ve el código («ES», «EN»…); la bandera se ve en el botón.

## 9. Fuera de la vista (no son errores)

- El botón «N» abajo a la izquierda es el indicador de Next en desarrollo; no sale en la versión publicada.
- El recuadro rayado «Espacio publicitario» solo se ve en desarrollo.
