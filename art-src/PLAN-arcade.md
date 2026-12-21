# Modo arcade: suavizantes, 1v1 y equipos (plan)

Estado: **solo diseño** (2026-12-21). No hay código todavía. El arte que hace falta está en `PROMPTS-arcade.md`.
La partida clásica y «Jugar rápido» no cambian: todo esto vive detrás de un ajuste de modo en la sala.

## Lo que el motor ya fija (y condiciona el diseño)

- **Los calcetines son una carga.** Gana quien se queda sin ellos. Robarle a alguien le *alivia*: un efecto
  que le quita cartas a otros también los ayuda.
- **El robo siempre es al vecino.** El que acaba de jugar es el robado del turno siguiente (`advance()`), así que
  cada jugador queda expuesto una vez justo después de su turno.
- **La lavadora está oculta.** Revolverla no cambia nada por sí solo: para que las cartas «vuelvan cambiadas»
  tienen que venir de otro sitio.
- **Invariante que no se puede romper:** cada calcetín aparece un número par de veces (salvo La Peste) y hay una
  sola Peste. Si no, aparece una «segunda Peste» y la ronda no tiene final. Por esa misma paridad, si tienes un
  calcetín su pareja existe siempre en algún cesto o en la lavadora.
- **En 1v1 la lavadora casi no existe** (2 cartas con 2 jugadores, `DECK_TABLE`): el modo arcade necesita su
  propio reparto.

## Suavizante (reglas cerradas)

- Una sola ranura por jugador, **fuera del cesto**. Todos ven que lo tienes; solo tú ves cuál es.
- **Aparición:** al sacar de la lavadora hay una probabilidad (inicial 20 %, se ajusta simulando) de que la carta
  traiga un suavizante. Si ya tienes uno, el nuevo se pierde.
- **Usarlo gasta el turno completo:** no robas calcetín ni sacas de la lavadora; solo guardas los pares que el
  propio efecto te dé. No se puede usar el mismo turno en que lo consigues.
- **Se puede robar** (ranura aparte): quien roba elige llevarse el suavizante en lugar de un calcetín. Eso es su
  turno completo, y necesita tener la ranura vacía.
- **«Recién lavado» (propuesta):** el suavizante que consigues, de la lavadora o robado, no se puede robar hasta que
  sea tu turno otra vez. Sin esto, el suavizante pasaría de mano en mano sin que nadie lo use (el vecino siempre es
  el siguiente robado) y la partida podría no terminar. Con esto, robar solo funciona contra quien lo acapara.
- Tipo oculto: el servidor manda el tipo solo a su dueño (`PublicPlayer` lleva `tieneSuavizante`; la vista propia, el tipo).

## Catálogo inicial

| Efecto | Qué hace | Cuidado |
|---|---|---|
| **Genio** (muy raro) | Pide al menos 3 calcetines tuyos que no sean La Peste. Eliges 3 y el genio trae sus parejas desde otros cestos o la lavadora; los 3 pares se guardan. Con exactamente 3 y sin Peste, te saca de la ronda (puedes ganar) | Los dueños de las parejas pierden un calcetín (les ayuda): mostrar en pantalla qué se llevó cada uno |
| **Centrifugado** | Cada jugador mete 1 calcetín al azar en la lavadora y esta devuelve los mismos, mezclados | Conserva las parejas. No se pueden meter ni sacar Pestes del juego |
| **Gancho** | Eliges a la víctima, ves su cesto boca arriba y te llevas el calcetín que hace pareja con uno tuyo | Es un par garantizado: vale un turno |
| *Reservados* | Remojo (meter una media tuya en la lavadora, nunca La Peste), Candado (el próximo robo contra ti falla), Radar (ver una mano), Trueque (cambiar un calcetín tuyo por uno al azar de otro, sin Peste) | Con «turno completo» los de poco efecto no valen: o suben de potencia o pasan a un nivel de «uso rápido» que no gasta turno |

Pesos para empezar (se afinan con simulación): Gancho 6, Centrifugado 4, Genio 1.
Evitar un «comodín» que empareje con todo: deja una media huérfana que nunca se puede guardar.

## 1v1

- Mejor de 3 rondas, con puntos para premiar a quien termina mejor.
- Reparto propio con más cartas en la lavadora para que salgan suavizantes.

## Equipos (2v2, 3v3, 2v2v2) · después del 1v1

- Asientos alternados (A-B-A-B): el vecino siempre es rival.
- Un equipo sale cuando todos sus miembros se quedan sin calcetines; el último equipo con calcetines pierde.
- Ideas para después: pasar un calcetín a un compañero; el compañero que ya salió ayuda con un suavizante.

## Fases

1. **Reglas por escrito** con los casos límite: ranura llena, lavadora vacía, jugador que sale con el suavizante en la
   ranura, suavizante robado a quien ya salió, lavadora vacía con Genio, etc.
2. **Motor** (`packages/engine`): ajuste de modo, ranura de ítem, evento de uso, protección «recién lavado», robo del
   suavizante y vista con el tipo solo para el dueño. Pruebas con una **simulación de miles de partidas aleatorias**:
   el juego siempre termina, una sola Peste, las parejas se conservan.
3. **Primer corte jugable:** Genio, Centrifugado y Gancho; solo 1v1 y mesas sueltas.
4. **Bots y cliente:** los bots deciden si usar, guardar o robar un suavizante; interfaz de la ranura, avisos y
   narrador; 5 traducciones; arte (`PROMPTS-arcade.md`); el tutorial puede quedarse sin tocar (es solo clásico).
5. **Resto del catálogo y equipos.**
6. **Publicación:** motor, servidor y web a la vez; las salas clásicas no cambian y las partidas arcade no cuentan para
   retos ni ranking hasta que estén equilibradas.

## Riesgos

- Cada `hand.length` del motor (hoy unas 23) asume que todo lo del cesto son calcetines: con la ranura aparte no
  hace falta tocarlos, pero hay que decidir que un jugador sin calcetines y con suavizante **sale** (el suavizante se pierde).
- Protocolo: una sala arcade no debe aceptar clientes viejos; una versión mínima de protocolo en `Settings`.
- Sin equilibrar, el Genio puede decidir la partida: por eso es el más raro y se juega en 3+ calcetines.

## Preguntas abiertas

- Probabilidad de aparición (20 % para empezar) y si sube cuando alguien lleva rato sin sacar uno.
- Puntuación del 1v1 y de los equipos.
- Si el modo arcade acorta los turnos (por defecto 30 s) o la ronda entera tiene un límite.
