'use client';

// Tutorial: una partida de verdad contra dos bots, con el reparto siempre igual y explicada paso a paso.
// Cada paso es corto y pide una sola cosa. Los bots no juegan solos: esperan a que pulses el botón
// del cuadro de ayuda y se toman su tiempo (dudan antes de robar). Al final, las últimas rondas las
// juegas tú libremente (se puede ganar o perder). No hay tiempo de turno.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PESTE_ID, findPair, type Card, type ClientMsg, type Game, type PublicView, type Result } from '@pp/engine';
import { GameView, VoiceToggle } from '@/components/RoomClient';
import { askConfirm } from '@/components/Confirm';
import { Avatar } from '@/components/bits';
import { Rich, trServer, useT } from '@/lib/i18n';
import { Icon, ico } from '@/lib/icons';
import { avatarEmoji, equippedKey, getProfile } from '@/lib/profile';
import { getSettings, setSettings, useSettings } from '@/lib/settings';
import { resolveScene, sceneProps } from '@/lib/scenes';
import { sfx } from '@/lib/sound';
import { hush, say, voiceSupported } from '@/lib/voice';
import { confetti } from '@/lib/fx';
import { ARCADE_HILO_TAKES, ARCADE_LANA_TAKES, FIRST_STEAL, HILO, LANA, ME, calm, createArcadeTutorialGame, createTutorialGame } from '@/lib/tutorialGame';
import { ArcadeArt, ITEM_NAME, ITEM_TEXT } from '@/components/Arcade';
import type { StreamCtl } from '@/lib/streamHand';

interface Ctx {
  g: Game;
  refresh: () => void;
  wait: (ms: number) => Promise<void>;
}

/** Lo que hiciste en el paso actual (para los pasos que piden tocar un botón). */
interface Did {
  /** jugadas y gestos de este paso: 'shuffle', 'layout', 'basket-open', 'basket-close'… */
  did: Set<string>;
  /** «Esconder» encendido */
  cover: boolean;
}

type Where = 'top' | 'mid' | 'bottom';

interface Step {
  title: string;
  text: string;
  /** Zonas de la mesa que se resaltan (separadas por espacios). */
  focus?: string;
  /** Dónde va el cuadro de ayuda para no tapar lo que se explica. */
  at: Where;
  /** Botón para seguir. Sin él, el paso se completa haciendo lo que pide. */
  next?: string;
  /** Lo que hacen los bots al pulsar el botón. */
  act?: (c: Ctx) => Promise<void>;
  /** Lo que pasa al llegar al paso. */
  enter?: (c: Ctx) => Promise<void>;
  /** El paso se completa solo en cuanto pasa esto. */
  done?: (g: Game, d: Did) => boolean;
  /** Qué jugadas se pueden hacer en este paso (mover o barajar tu cesto se puede siempre). */
  allow?: ClientMsg['t'][];
  /** Botones que se enseñan en este paso: hasta llegar aquí están apagados. */
  unlock?: Lock[];
  /** Dibujo del modo arcade que acompaña al texto. */
  art?: string;
}

/** Botones que el tutorial apaga hasta que los enseña (así no aparece nada que no se haya explicado). */
const LOCKS = {
  hide: '.tool-hide',
  auto: '.tool-auto',
  peek: '.tool-peek',
  basket: '.fold-basket',
  show: '.tool-show',
  shuffle: '.tool-shuffle',
  offer: '.tool-offer',
  shapes: '.mano-shapes button',
  place: '.mano-place',
  item: '.tool-item',
  use: '.item-use',
  grab: '.item-grab',
} as const;
type Lock = keyof typeof LOCKS;
/** Lo que sigue apagado en el paso `step` (Auto y Mostrar no se usan en la parte guiada). */
function lockedAt(steps: Step[], step: number): Lock[] {
  const open = new Set(steps.slice(0, step + 1).flatMap((s) => s.unlock ?? []));
  return (Object.keys(LOCKS) as Lock[]).filter((k) => !open.has(k));
}
/** Lo del modo clásico: en el tutorial arcade ya lo sabes. */
const CLASSIC_LOCKS: Lock[] = ['hide', 'auto', 'peek', 'basket', 'show', 'shuffle', 'offer', 'shapes', 'place'];

/** Ordenar, barajar o cambiar la forma de tu cesto: siempre se puede. */
const FREE_MOVES: ClientMsg['t'][] = ['reorder', 'shuffle', 'layout', 'arrange'];

const mine = (g: Game) => g.player(ME)!;

/** Calcetines distintos al elegido, al azar: a los que el bot apunta mientras se decide. */
function decoys(n: number, pick: number, many: number): number[] {
  const rest = Array.from({ length: n }, (_, i) => i).filter((i) => i !== pick);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return rest.slice(0, many);
}

/** El bot duda: apunta a uno, cambia de idea, apunta a otro… y roba. */
async function botSteal(c: Ctx, id: string, pick?: (hand: Card[], offer: string | null) => number, doubts = 2) {
  const { g } = c;
  const v = g.player(g.s.victimId);
  if (!v || g.s.phase !== 'turn' || g.s.robberId !== id || g.s.step !== 'steal') return;
  // tras un suavizante el robo espera a que termine su escena
  for (let k = 0; k < 40 && g.waitingSteal(); k++) await c.wait(300);
  let i = pick ? pick(v.hand, v.offer) : -1;
  if (i < 0 || i >= v.hand.length) i = Math.floor(Math.random() * v.hand.length);
  await c.wait(700);
  for (const d of decoys(v.hand.length, i, doubts)) {
    g.aimAt(id, d);
    c.refresh();
    await c.wait(1000);
  }
  g.aimAt(id, i);
  c.refresh();
  await c.wait(1300);
  g.steal(id, i);
  c.refresh();
  await c.wait(1300);
}

/** Termina el turno del bot, sin prisa: guarda pares, saca de la lavadora si toca y pasa. */
async function botFinish(c: Ctx, id: string) {
  const { g } = c;
  for (let k = 0; k < 20 && g.s.phase === 'turn' && g.s.robberId === id && g.s.step === 'act'; k++) {
    if (!g.autoStep(id)) break;
    c.refresh();
    await c.wait(1400);
  }
}

/** Los bots buscan sus pares y quedan listos. */
async function botsPrep(c: Ctx) {
  for (const id of [HILO, LANA]) {
    for (let k = 0; k < 10; k++) {
      const p = c.g.player(id);
      if (!p || p.ready || c.g.s.phase !== 'prep') break;
      c.g.autoStep(id);
      c.refresh();
      await c.wait(700);
    }
  }
}

const CLASSIC_STEPS: Step[] = [
  {
    title: '👋 ¡Hola! Pasa a la lavandería',
    text: 'Aquí nadie quiere los calcetines apestosos. Vas a jugar contra **Lana** y **Hilo**, dos bots con mucha paciencia: nada pasa hasta que pulses el botón',
    at: 'mid',
    next: '¡Vamos!',
  },
  {
    title: '🎯 La meta',
    text: 'Quédate sin calcetines: **el último que tenga calcetines pierde**. Ojo con las **2 Pestes** 🪰: nunca hacen par, así que suelen ser las que te dejan atrapado (y huelen fatal)',
    at: 'mid',
    next: 'Siguiente',
  },
  {
    title: '👥 Tus rivales',
    text: 'Ves **cuántos** calcetines tiene cada uno, pero no cuáles. Nada de espiar',
    focus: 'seats',
    at: 'bottom',
    next: 'Siguiente',
  },
  {
    title: '🫧 Lavadora y tendedero',
    text: 'La **lavadora** tiene calcetines de sobra. En el **tendedero** se cuelgan los pares que juntas',
    focus: 'washer drawer',
    at: 'bottom',
    next: 'Siguiente',
  },
  {
    title: '🧦 Junta un par',
    text: 'Toca dos calcetines **iguales** de tu cesto',
    focus: 'hand',
    at: 'top',
    allow: ['pair'],
    done: (g) => mine(g).pairs >= 1,
  },
  {
    title: '🧦 ¡Eso! Otro más',
    text: 'Hay otro par escondido en tu cesto. ¿Lo ves?',
    focus: 'hand',
    at: 'top',
    allow: ['pair'],
    done: (g) => mine(g).pairs >= 2,
  },
  {
    title: '🪰 La Peste',
    text: 'Esta no se cuelga nunca. Tu plan secreto: que **te la roben** 😈',
    focus: 'peste',
    at: 'top',
    next: 'Siguiente',
  },
  {
    title: '🙈 Esconder',
    text: '¿Alguien mira tu pantalla? Pulsa **Esconder** y tus calcetines se tapan',
    focus: 'hide',
    at: 'top',
    unlock: ['hide'],
    done: (_g, d) => d.cover,
  },
  {
    title: '🙈 Esconder',
    text: 'Púlsalo otra vez para volver a verlos',
    focus: 'hide',
    at: 'top',
    done: (_g, d) => !d.cover,
  },
  {
    title: '🧺 Auto',
    text: 'Cuelga tus pares solo. Hoy lo dejamos apagado para que practiques',
    focus: 'auto',
    at: 'top',
    next: 'Siguiente',
  },
  {
    title: '✓ ¡Listo!',
    text: 'No te quedan pares: pulsa **¡Listo!**',
    focus: 'act',
    at: 'top',
    allow: ['ready'],
    enter: botsPrep,
    done: (g) => g.s.phase === 'turn',
  },
  {
    title: '🔄 Turnos',
    text: 'Empieza quien tiene **menos** calcetines: Hilo. Cada uno le roba a un vecino y después **le roban a él**',
    focus: 'seats status',
    at: 'bottom',
    next: 'Siguiente',
  },
  {
    title: '🧺 Tu cesto',
    text: 'Mientras alguien roba, tu cesto se pliega en este botón. Ábrelo: ahí puedes **esconder** tus calcetines y **ordenarlos** arrastrándolos. Luego ciérralo para seguir',
    focus: 'basket',
    at: 'top',
    unlock: ['basket'],
    done: (_g, d) => d.did.has('basket-close'),
  },
  {
    title: '👀 Turno de Hilo',
    text: 'Le roba a Lana. Mira cómo duda antes de elegir',
    focus: 'steal',
    at: 'bottom',
    next: 'Ver qué hace Hilo ▶',
    act: async (c) => {
      await botSteal(c, HILO, (hand) => hand.findIndex((x) => x.kind === FIRST_STEAL));
      // hizo par: lo guarda
      c.g.autoStep(HILO);
      c.refresh();
      await c.wait(900);
    },
  },
  {
    title: '✨ Hilo hizo par',
    text: 'Lo que robó tenía pareja: lo cuelga y no necesita la lavadora',
    focus: 'drawer',
    at: 'bottom',
    next: 'Que termine su turno ▶',
    act: (c) => botFinish(c, HILO),
  },
  {
    title: '🫳 Tu turno',
    text: 'Róbale un calcetín a **Hilo**. En el celular: toca para apuntar y otra vez para robar',
    focus: 'steal',
    at: 'bottom',
    allow: ['aim', 'steal'],
    done: (g) => g.s.robberId === ME && g.s.step === 'act',
  },
  {
    title: '🫧 Sin pareja',
    text: 'Mala suerte, no te sirvió. Saca uno de la **lavadora**',
    focus: 'washer act',
    at: 'top',
    allow: ['draw'],
    done: (g) => g.s.drew,
  },
  {
    title: '🎉 ¡Pareja!',
    text: '¡La lavadora te quiere! Cuélgala tocando los dos',
    focus: 'hand',
    at: 'top',
    allow: ['pair'],
    done: (g) => !findPair(mine(g).hand),
  },
  {
    title: '✓ ¡Listo!',
    text: 'Ya no te queda nada por hacer: robaste, colgaste tus pares y sacaste de la lavadora. Pulsa **¡Listo!** y prepárate: ahora **te roban a ti**',
    focus: 'act',
    at: 'top',
    allow: ['end'],
    done: (g) => g.s.robberId !== ME,
  },
  {
    title: '🖐️ Tu mano',
    text: 'Ahora Lana te va a robar. Antes de cada robo acomodas tu **mano**: elige una forma y arrastra los calcetines para cambiarlos de lugar (en **Libre** también los giras). No salen a la mesa hasta que lo digas',
    focus: 'mano',
    at: 'top',
    unlock: ['peek'],
    next: 'Siguiente',
  },
  {
    title: '✋ Libre',
    text: 'Toca **Libre** y arrastra un calcetín a donde quieras. Al tocar uno aparece un botón redondo debajo: arrástralo para girarlo',
    focus: 'libre',
    at: 'top',
    unlock: ['shapes'],
    done: (_g, d) => d.did.has('free-move'),
  },
  {
    title: '📐 Formas',
    text: 'Ahora toca otra forma, por ejemplo **Abanico**: tus calcetines se acomodan solos',
    focus: 'shapes',
    at: 'top',
    done: (g) => mine(g).layout !== 'libre',
  },
  {
    title: '↔️ Cambiar de lugar',
    text: 'En una forma, arrastra un calcetín encima de otro para cambiarlos de lugar',
    focus: 'mano',
    at: 'top',
    done: (_g, d) => d.did.has('reorder'),
  },
  {
    title: '🔀 Barajar',
    text: 'Pulsa **Barajar**: los calcetines se mezclan entre los lugares de la forma y Lana ya no sabe cuál es cuál',
    focus: 'shuffle',
    at: 'top',
    unlock: ['shuffle'],
    done: (_g, d) => d.did.has('shuffle'),
  },
  {
    title: '🎣 Ofrecer',
    text: 'Pulsa **Ofrecer** y toca **La Peste**: Lana la verá marcada. ¿Caerá?',
    focus: 'offer peste',
    at: 'top',
    unlock: ['offer'],
    allow: ['offer'],
    done: (g) => mine(g).hand.find((c) => c.id === mine(g).offer)?.kind === PESTE_ID,
  },
  {
    title: '🧺 A la mesa',
    text: 'Pulsa **Poner en la mesa**: tus calcetines salen boca abajo y Lana ya puede elegir',
    focus: 'place',
    at: 'top',
    unlock: ['place'],
    allow: ['arrangeReady'],
    done: (_g, d) => d.did.has('arrangeReady'),
  },
  {
    title: '😬 Lana te roba',
    text: 'Solo ve los dorsos. ¿Se llevará La Peste? 🤞',
    focus: 'steal',
    at: 'top',
    next: 'Ver qué hace Lana ▶',
    act: (c) => botSteal(c, LANA, (hand, offer) => hand.findIndex((x) => x.id === offer), 3),
  },
  {
    title: '🥳 ¡Picó!',
    text: 'Lana se llevó La Peste. No le hace par, así que saca de la lavadora',
    focus: 'washer',
    at: 'bottom',
    next: 'Que termine su turno ▶',
    act: (c) => botFinish(c, LANA),
  },
  {
    title: '📖 Sigue la partida',
    text: 'Mira **quién roba a quién**: así sabes quién tiene La Peste. La otra sigue en la lavadora',
    focus: 'seats',
    at: 'bottom',
    next: 'Siguiente',
  },
  {
    title: '🏁 Ahora tú',
    text: 'Ahora sin ayuda, como en una partida normal: los bots juegan solos y puedes ganar o perder. ¡Suerte!',
    at: 'mid',
    next: '¡A jugar!',
  },
];

/** ¿Ya usaste tu suavizante? */
const usedItem = (g: Game) => g.s.events.some((e) => e.type === 'use' && e.by === ME);

/** Tutorial del modo arcade: ya sabes jugar; aquí solo se enseñan los suavizantes. */
const ARCADE_STEPS: Step[] = [
  {
    title: '🧴 Modo arcade',
    text: 'La partida de siempre con un extra: a veces el calcetín que sacas de la **lavadora** trae un **suavizante** con un poder',
    at: 'mid',
    next: '¡Vamos!',
    unlock: CLASSIC_LOCKS,
  },
  {
    title: '✓ ¡Listo!',
    text: 'Ya sabes buscar pares: cuelga el tuyo y pulsa **¡Listo!**',
    focus: 'hand act',
    at: 'top',
    allow: ['pair', 'ready'],
    enter: botsPrep,
    done: (g) => g.s.phase === 'turn',
  },
  {
    title: '🔎 ¿Quién tiene uno?',
    text: 'Mira el bote junto a la foto de **Hilo**: tiene un suavizante. Todos lo saben, pero solo él sabe cuál es',
    focus: 'seats badge',
    at: 'bottom',
    next: 'Siguiente',
  },
  {
    title: '🫳 Róbale el suavizante',
    text: 'En tu turno puedes robar un calcetín… o **su suavizante**, si tu ranura está vacía. Pulsa **Robar su suavizante**',
    focus: 'grab',
    at: 'top',
    unlock: ['grab'],
    allow: ['grab'],
    done: (g) => !!mine(g).item,
  },
  {
    title: '🧺 Tu ranura',
    text: '¡Es un **Gancho**! Va a tu **ranura**, abajo junto a Esconder y Auto. Está **recién lavado**: se seca hasta tu próximo turno y, mientras, nadie te lo puede robar. Robarlo gastó tu turno',
    art: 'bottle-dry',
    at: 'mid',
    unlock: ['item'],
    next: 'Siguiente',
  },
  {
    title: '🧺 A la mesa',
    text: 'Ahora Lana te roba. Pon tus calcetines en la mesa',
    focus: 'place',
    at: 'top',
    allow: ['arrangeReady'],
    done: (_g, d) => d.did.has('arrangeReady'),
  },
  {
    title: '😬 Lana te roba',
    text: 'Tu suavizante sigue secándose: Lana solo puede llevarse un calcetín',
    focus: 'steal',
    at: 'top',
    next: 'Ver qué hace Lana ▶',
    act: async (c) => {
      await botSteal(c, LANA, (hand) => hand.findIndex((x) => x.kind === ARCADE_LANA_TAKES));
      await botFinish(c, LANA);
    },
  },
  {
    title: '👀 Turno de Hilo',
    text: 'Ahora Hilo le roba a Lana. Ya no tiene suavizante: se lo quitaste tú',
    focus: 'steal',
    at: 'bottom',
    next: 'Ver qué hace Hilo ▶',
    act: async (c) => {
      await botSteal(c, HILO, (hand) => hand.findIndex((x) => x.kind === ARCADE_HILO_TAKES));
      await botFinish(c, HILO);
    },
  },
  {
    title: '🪝 Usa el Gancho',
    text: 'Tu Gancho ya se secó. Úsalo en lugar de robar: pulsa **Usar Gancho** y elige a **Lana**',
    focus: 'use',
    at: 'top',
    unlock: ['use'],
    allow: ['item'],
    done: (g) => g.s.step === 'hook' || usedItem(g),
  },
  {
    title: '🎯 Elige cuál llevarte',
    text: 'Arriba está el cesto de Lana **boca arriba** y abajo el tuyo. Busca la pareja de uno de los tuyos y pulsa **Llevarme este**. Si eliges mal, te lo quedas igual',
    at: 'top',
    allow: ['hookPick'],
    done: usedItem,
  },
  {
    title: '✨ ¡Pescado!',
    text: 'Te llevaste la pareja de uno de tus calcetines y se guardó sola. Usar un suavizante también gasta tu turno',
    focus: 'drawer',
    at: 'bottom',
    next: 'Siguiente',
  },
  {
    title: '🧴 Los suavizantes',
    text: 'Estos pueden salir de la lavadora. Si ya tienes uno, el nuevo se derrama: ¡úsalo a tiempo! En las **reglas** están explicados con calma',
    at: 'mid',
    next: 'Siguiente',
  },
  {
    title: '🏁 Ahora tú',
    text: 'Ahora sin ayuda: los bots también usan y roban suavizantes. ¡Suerte!',
    at: 'mid',
    next: '¡A jugar!',
  },
];

const NO_STREAM: StreamCtl = { allowed: false, on: false, alive: false, open() {}, exit() {}, close() {}, notice() {} };

export function Tutorial({ arcade = false }: { arcade?: boolean }) {
  const t = useT();
  const STEPS = arcade ? ARCADE_STEPS : CLASSIC_STEPS;
  const router = useRouter();
  const settings = useSettings();
  const gRef = useRef<Game | null>(null);
  const [view, setView] = useState<PublicView | null>(null);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [small, setSmall] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [fx, setFx] = useState<{ id: number; from: string; emote: string }[]>([]);
  const [toasts, setToasts] = useState<{ id: number; text: string; kind?: 'good' | 'warn' }[]>([]);
  /** lo que hiciste en este paso (y un contador para volver a comprobarlo) */
  const did = useRef<Set<string>>(new Set());
  const [didTick, setDidTick] = useState(0);
  const mark = useCallback((what: string) => {
    if (did.current.has(what)) return;
    did.current.add(what);
    setDidTick((n) => n + 1);
  }, []);
  const alive = useRef(true);
  const lastSeq = useRef(0);
  const toastSeq = useRef(0);

  const toast = useCallback((text: string, kind?: 'good' | 'warn', ms = 2800) => {
    const id = ++toastSeq.current;
    setToasts((x) => [...x.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((x) => x.filter((m) => m.id !== id)), ms);
  }, []);

  const refresh = useCallback(() => {
    const g = gRef.current;
    if (!g || !alive.current) return;
    calm(g);
    setView(g.viewFor(ME));
  }, []);

  const ctx = useCallback(
    (): Ctx => ({
      g: gRef.current!,
      refresh,
      wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    }),
    [refresh],
  );

  const reset = useCallback(() => {
    const p = getProfile();
    gRef.current = (arcade ? createArcadeTutorialGame : createTutorialGame)({
      name: p.name || t('Tú'),
      avatar: avatarEmoji(p),
      cosmetics: { back: equippedKey(p, 'back'), frame: equippedKey(p, 'frame'), peste: equippedKey(p, 'peste'), fondo: equippedKey(p, 'fondo'), efecto: equippedKey(p, 'efecto') },
    });
    lastSeq.current = 0;
    did.current = new Set();
    setFresh(new Set());
    setStep(0);
    setBusy(false);
    setSmall(false);
    setSettings({ cover: false, autoPairs: false });
    refresh();
  }, [refresh, t, arcade]);

  useEffect(() => {
    alive.current = true;
    // tus calcetines siempre a la vista y los pares a mano; al salir, «Esconder» vuelve a como lo tenías
    const hadCover = getSettings().cover;
    reset();
    return () => {
      alive.current = false;
      hush();
      setSettings({ cover: hadCover });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // sonidos, «¡Nuevo!» y avisos de lo que pasa en la mesa
  useEffect(() => {
    if (!view) return;
    const news = view.events.filter((e) => e.seq > lastSeq.current);
    if (!news.length) return;
    lastSeq.current = news[news.length - 1].seq;
    const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? '';
    for (const e of news) {
      switch (e.type) {
        case 'turn':
          setFresh(new Set());
          if (e.robber === ME) sfx.turn();
          break;
        case 'steal':
          if (e.robber === ME) {
            sfx.steal();
            setFresh(new Set([e.cardId]));
            if (e.kind === PESTE_ID) toast(t('¡Uy! Te llevaste La Peste 🪰'), 'warn');
          } else if (e.victim === ME) {
            sfx.stolen();
            toast(e.kind === PESTE_ID ? t('¡{name} se llevó La Peste! 🎉', { name: name(e.robber) }) : t('{name} te robó un calcetín', { name: name(e.robber) }), e.kind === PESTE_ID ? 'good' : undefined);
          }
          break;
        case 'pair': {
          if (e.by === ME) sfx.pair();
          const id = Math.random();
          setFx((f) => [...f, { id, from: e.by, emote: '✨' }]);
          setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 1600);
          break;
        }
        case 'draw':
          if (e.by === ME) {
            sfx.draw();
            setFresh((s) => new Set([...s, e.cardId]));
          }
          break;
        case 'out':
          if (e.id === ME) {
            sfx.out();
            confetti(60);
            toast(t('¡Saliste! Puesto #{n} 🎉', { n: e.place }), 'good', 4000);
          } else toast(t('{name} se quedó sin calcetines (#{n})', { name: name(e.id), n: e.place }));
          break;
        case 'over':
          if (e.loser === ME) sfx.lose();
          else {
            sfx.win();
            confetti(90);
          }
          break;
      }
    }
  }, [view, t, toast]);

  const free = step >= STEPS.length;
  const cur = free ? null : STEPS[step];
  // sin cuenta atrás, tu Mano se queda abierta hasta que pulsas «Poner en la mesa» (una vez por robo)
  const [placed, setPlaced] = useState(false);
  const turnKey = view?.phase === 'turn' ? `${view.robberId}-${view.step}` : '';
  useEffect(() => setPlaced(false), [turnKey]);
  const holdArrange = view?.phase === 'turn' && view.step === 'steal' && view.victimId === ME && !placed;

  const go = useCallback((n: number) => {
    did.current = new Set();
    setSmall(false);
    setStep(n);
  }, []);

  // al llegar a un paso: lo que hacen los bots solos (sin pulsar nada)
  useEffect(() => {
    const st = STEPS[step];
    if (!st?.enter || !gRef.current) return;
    setBusy(true);
    st.enter(ctx()).finally(() => alive.current && setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // «Tu cesto»: se nota cuando abres la ventana y cuando la cierras
  const watchBasket = !!cur?.focus?.includes('basket');
  useEffect(() => {
    if (!watchBasket) return;
    const id = setInterval(() => {
      const open = !!document.querySelector('.basket-modal-box');
      if (open) mark('basket-open');
      else if (did.current.has('basket-open')) mark('basket-close');
    }, 250);
    return () => clearInterval(id);
  }, [watchBasket, mark]);

  // botones que todavía no se han enseñado: apagados (y si los tocas, te lo dice)
  const locked = free ? [] : lockedAt(STEPS, step);
  const lockSel = locked.map((k) => LOCKS[k]).join(', ');
  const onLockedClick = (e: React.MouseEvent) => {
    if (!lockSel || !(e.target as HTMLElement).closest?.(lockSel)) return;
    e.preventDefault();
    e.stopPropagation();
    sfx.nope();
    toast(t('🔒 Eso lo verás más adelante'), 'warn');
  };

  // el paso se completa solo al hacer lo que pide
  useEffect(() => {
    const g = gRef.current;
    if (!g || !cur?.done || busy) return;
    if (cur.done(g, { did: did.current, cover: settings.cover })) {
      const id = setTimeout(() => go(step + 1), 600);
      return () => clearTimeout(id);
    }
  }, [view, cur, busy, step, go, settings.cover, didTick]);

  // narrador: lee cada paso
  useEffect(() => {
    if (!settings.voice || !cur) return;
    const id = setTimeout(() => say(`${t(cur.title)}. ${t(cur.text)}`.replace(/\*\*/g, '')), 300);
    return () => clearTimeout(id);
  }, [cur, settings.voice, t]);

  const send = useCallback(
    (m: ClientMsg) => {
      const g = gRef.current;
      if (!g) return;
      // (mientras los bots buscan sus pares ya puedes pulsar «¡Listo!»: la ronda empieza cuando todos lo estén)
      const allowed = FREE_MOVES.includes(m.t) || (free ? !busy : !!cur?.allow?.includes(m.t));
      // en el paso de ofrecer, solo La Peste
      const wrongOffer = !free && m.t === 'offer' && g.player(ME)!.hand.find((c) => c.id === m.card)?.kind !== PESTE_ID;
      if (!allowed || wrongOffer) {
        if (!busy) {
          sfx.nope();
          toast(t('👆 Primero haz lo que pide el cuadro de ayuda'), 'warn');
        }
        return;
      }
      // mover un calcetín en Libre (al pasar a Libre también se manda su sitio: eso no cuenta)
      const wasFree = g.player(ME)?.layout === 'libre';
      let r: Result | null = null;
      switch (m.t) {
        case 'pair':
          r = g.pair(ME, m.a, m.b);
          break;
        case 'ready':
          r = g.ready(ME);
          break;
        case 'aim':
          r = g.aimAt(ME, m.index);
          break;
        case 'steal':
          r = g.steal(ME, m.index);
          break;
        case 'draw':
          r = g.draw(ME);
          break;
        case 'end':
          r = g.endTurn(ME);
          break;
        case 'offer':
          r = g.offerCard(ME, m.index, m.card);
          break;
        case 'reorder':
          // el tutorial no tiene cuenta atrás: mientras tu Mano sigue abierta, tus calcetines aún no
          // están en la mesa y se pueden cambiar de lugar
          if (holdArrange) g.s.stealAt = Number.MAX_SAFE_INTEGER;
          r = g.reorder(ME, m.order);
          calm(g);
          break;
        case 'shuffle':
          r = g.shuffleHand(ME);
          break;
        case 'layout':
          r = g.setLayout(ME, m.layout);
          break;
        case 'arrange':
          r = g.arrange(ME, m.pos);
          break;
        case 'arrangeReady':
          // sin tiempo en el tutorial: «Poner en la mesa» solo cierra tu Mano
          r = g.arrangeReady(ME);
          setPlaced(true);
          break;
        case 'item':
          r = g.useItem(ME, { cards: m.cards, target: m.target });
          break;
        case 'grab':
          r = g.grabItem(ME);
          break;
        case 'hookPick':
          r = g.hookPick(ME, m.card);
          break;
        default:
          return;
      }
      if (r && !r.ok && r.error) {
        sfx.nope();
        toast(trServer(t, r.error), 'warn');
      } else {
        mark(m.t);
        if (m.t === 'arrange' && wasFree) mark('free-move');
      }
      refresh();
    },
    [busy, free, cur, refresh, t, toast, mark, holdArrange, STEPS],
  );

  const runAct = async (act?: (c: Ctx) => Promise<void>, then?: () => void) => {
    if (busy) return;
    if (act) {
      setBusy(true);
      try {
        await act(ctx());
      } finally {
        if (alive.current) setBusy(false);
      }
    }
    if (alive.current) then?.();
  };

  // en la parte libre los bots juegan solos, como en una partida normal
  const botTurn = useCallback(async (c: Ctx, id: string) => {
    // modo arcade: a veces usa su suavizante o te roba el tuyo (gasta su turno)
    await c.wait(600);
    if (c.g.botItemTurn(id)) {
      c.refresh();
      // con el Gancho, el bot mira el cesto un momento y elige
      if (c.g.s.step === 'hook') {
        await c.wait(2400);
        c.g.autoStep(id);
        c.refresh();
      }
      await c.wait(2600);
      return;
    }
    await botSteal(c, id, (hand, offer) => (offer && Math.random() < 0.5 ? hand.findIndex((x) => x.id === offer) : -1), 1);
    await botFinish(c, id);
  }, []);
  const g = gRef.current;
  const me = view?.players.find((p) => p.id === ME);
  const robber = view?.players.find((p) => p.id === view.robberId);
  const victim = view?.players.find((p) => p.id === view.victimId);
  const botPlays = free && view?.phase === 'turn' && !!robber?.bot;
  // si te roba a ti, espera a que pongas tus calcetines en la mesa
  const botWaits = botPlays && view?.step === 'steal' && holdArrange;
  useEffect(() => {
    if (!botPlays || botWaits || busy || !g) return;
    const id = setTimeout(() => runAct((c) => botTurn(c, robber!.id)), 1100);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [botPlays, botWaits, busy, view?.robberId, view?.step]);

  // si saltaste la explicación antes de los turnos, los bots también buscan sus pares
  const botsPending = free && view?.phase === 'prep' && view.players.some((p) => p.bot && !p.ready);
  useEffect(() => {
    if (botsPending && !busy) runAct(botsPrep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [botsPending]);

  const exit = async () => {
    const over = view?.phase === 'over';
    if (!over && !(await askConfirm(t('¿Salir del tutorial? Puedes volver cuando quieras'), { icon: '🚪', yes: t('Salir'), no: t('Seguir'), danger: true }))) return;
    router.push('/');
  };

  const scene = useMemo(() => sceneProps(resolveScene(view?.settings.scene, 'TUTO')), [view?.settings.scene]);

  if (!view || !me) {
    return (
      <div className="table no-scene">
        <div style={{ margin: 'auto', textAlign: 'center' }}>
          <span className="loader-sock" aria-hidden />
        </div>
      </div>
    );
  }

  const over = view.phase === 'over';
  const loser = view.players.find((p) => p.id === view.loserId);

  // ---------- cuadro de ayuda ----------
  let box: React.ReactNode;
  let at: Where = cur?.at ?? 'bottom';
  if (over) {
    at = 'mid';
    const lost = view.loserId === ME;
    box = (
      <>
        <h3>{ico(lost ? t('🪰 Te quedaste con La Peste') : me.place === 1 ? t('🏆 ¡Ganaste!') : t('🎉 ¡Te salvaste!'))}</h3>
        <p>
          <Rich text={lost ? t('Esta vez te tocó oler mal, pero ya sabes jugar') : t('**{name}** se quedó con La Peste. ¡Ya sabes jugar!', { name: loser?.name ?? '' })} />
        </p>
        <ol className="tuto-places">
          {[...view.players]
            .sort((a, b) => (a.place ?? 99) - (b.place ?? 99))
            .map((p) => (
              <li key={p.id} className={`${p.id === ME ? 'me' : ''} ${p.id === view.loserId ? 'peste' : ''}`}>
                <span className="em">{p.id === view.loserId ? '🪰' : p.place === 1 ? '🥇' : p.place === 2 ? '🥈' : '🥉'}</span>
                <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={30} />
                <b>{p.name}</b>
                <small className="muted">{p.id === view.loserId ? t('Perdió') : t('{n} pares', { n: p.pairs })}</small>
              </li>
            ))}
        </ol>
        {arcade ? (
          <p className="tuto-next">
            <Rich text={t('¿Quieres ver cada suavizante con calma? Están explicados en las **reglas**')} />{' '}
            <Link href="/reglas#arcade">{ico(t('📖 Ver las reglas del arcade'))}</Link>
          </p>
        ) : (
          <Link href="/tutorial/arcade" className="tuto-next arcade">
            <ArcadeArt name="card-bottle" className="tuto-next-art" />
            <span>
              <b>{t('Siguiente: el modo arcade')}</b>
              <small>{t('Aprende a usar los suavizantes que salen de la lavadora')}</small>
            </span>
          </Link>
        )}
        <div className="tuto-btns">
          <button type="button" className="btn ghost" onClick={reset}>
            {ico(t('🔁 Repetir tutorial'))}
          </button>
          <Link href="/" className="btn">
            {ico(t('🎮 Ir a jugar'))}
          </Link>
        </div>
      </>
    );
  } else if (free) {
    const myAct = view.robberId === ME && view.step === 'act';
    const mustDraw = myAct && !!view.stolen && !view.stolen.matched && !view.drew && view.pileCount > 0;
    if (botPlays && robber && victim) {
      const onMe = victim.id === ME;
      // si te roban a ti, el cuadro no tapa tu cesto (puedes ofrecer o cambiar la forma)
      at = onMe ? 'top' : 'bottom';
      box = (
        <>
          <h3>{ico(onMe ? t('😬 {a} te roba a ti', { a: robber.name }) : t('👀 {a} le roba a {b}', { a: robber.name, b: victim.name }))}</h3>
          {me.out && <p>{t('Ya saliste: mira cómo termina')}</p>}
        </>
      );
    } else if (myAct && !mustDraw && !findPair(view.hand)) {
      // tu turno ya resuelto: el recordatorio de la rutina
      at = 'top';
      box = <h3>{ico(t('💡 Baraja y ofrece antes de terminar'))}</h3>;
    } else box = null;
  } else if (cur) {
    box = (
      <>
        <span className="tuto-count">{t('Paso {n} de {total}', { n: step + 1, total: STEPS.length })}</span>
        <h3>{ico(t(cur.title))}</h3>
        {!small && (
          <p className={cur.art ? 'tuto-with-art' : undefined}>
            {cur.art && <ArcadeArt name={cur.art} className="tuto-art" />}
            <span>
              <Rich text={t(cur.text)} />
            </span>
          </p>
        )}
        {!small && arcade && cur.title === '🧴 Los suavizantes' && (
          <ul className="tuto-items">
            {(['gancho', 'duende', 'ciclo', 'centrifugado', 'genio'] as const).map((k) => (
              <li key={k}>
                <ArcadeArt name={k} />
                <span>
                  <b>{t(ITEM_NAME[k])}</b>
                  {k === 'genio' && <small className="muted"> · {t('muy raro')}</small>}
                  <br />
                  <small>{t(ITEM_TEXT[k])}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
        {cur.next && (
          <div className="tuto-btns">
            <button type="button" className="btn" disabled={busy} onClick={() => runAct(cur.act, () => go(step + 1))}>
              {ico(busy ? t('Jugando…') : t(cur.next))}
            </button>
          </div>
        )}
      </>
    );
  }

  // celular acostado: el cuadro va a un costado; a la derecha si lo que se explica son los jugadores (van a la izquierda)
  const focus = over || free ? '' : (cur?.focus ?? '');
  const side = over ? '' : /seats/.test(focus) && !/act|hide|peek|auto|shuffle|offer/.test(focus) ? 'side-right' : 'side-left';

  return (
    <div className={`table stage tuto-game ${free || over ? '' : 'guided'}`} data-focus={focus} data-lock={over ? '' : locked.join(' ')} onClickCapture={onLockedClick} {...scene}>
      <div className="toasts" aria-live="polite">
        {toasts.map((x) => (
          <div key={x.id} className={`toast ${x.kind ?? ''}`}>
            {ico(x.text)}
          </div>
        ))}
      </div>

      <div className="table-top">
        <button className="icon-btn leave-btn" title={t('Salir del tutorial')} aria-label={t('Salir del tutorial')} onClick={exit}>
          <Icon name="leave" />
        </button>
        <span className="code">{ico(arcade ? t('🎓 Tutorial arcade') : t('🎓 Tutorial'))}</span>
        <span className="spacer" />
        {voiceSupported() && <VoiceToggle />}
        {!free && !over && step > 0 && step < STEPS.length - 1 && (
          <button type="button" className="btn ghost small" onClick={() => go(STEPS.length - 1)} title={t('Saltar la explicación y jugar el resto de la partida')}>
            {t('Saltar explicación')}
          </button>
        )}
      </div>

      {view.phase === 'prep' || view.phase === 'turn' ? (
        <GameView view={view} send={send} fx={fx} fresh={fresh} bubbles={{}} settings={settings} stream={NO_STREAM} holdArrange={holdArrange} />
      ) : null}

      {box && (
        <div className={`tuto-coach at-${at} ${side} ${small ? 'small' : ''}`} role="dialog" aria-live="polite">
          {!over && cur && (
            <button type="button" className="tuto-min" aria-label={small ? t('Ver más') : t('Ver menos')} onClick={() => setSmall((s) => !s)}>
              {small ? '▾' : '▴'}
            </button>
          )}
          {box}
        </div>
      )}
    </div>
  );
}
