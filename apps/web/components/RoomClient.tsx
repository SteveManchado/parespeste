'use client';

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  DICE_MS,
  REVEAL_MS,
  PAIR_OPTIONS,
  PAUSE_OPTIONS,
  SCENE_RANDOM,
  MAX_PAUSES,
  dealPlan,
  LAYOUTS,
  PESTE_ID,
  getSock,
  PREP_OPTIONS,
  TURN_OPTIONS,
  ARRANGE_OPTIONS,
  ITEM_RATE_OPTIONS,
  itemChance,
  type Card,
  type ChatMsg,
  type ClientMsg,
  type GameEvent,
  type PublicPlayer,
  type PublicView,
  type Clock,
  type Pause,
  type FreePos,
} from '@pp/engine';
import { hasRoomAvatar, useRoom, wasJoined } from '@/lib/useRoom';
import { useStreamHost, type StreamCtl } from '@/lib/streamHand';
import { setWhere } from '@/lib/social';
import { InviteFriendsButton } from './Social';
import { openProfile } from './ProfileCard';
import { BugReportButton } from './BugReport';
import { Wardrobe } from '@/components/Wardrobe';
import { addHistory, avatarEmoji, claimReward, equippedKey, favEmotes, getProfile, levelOf, myEmotes, recordPairs, rewardFor, useProfile, type Reward } from '@/lib/profile';
import { CHALLENGES, ROMAN, challengeState, claimChallenge, prizeItems, type Challenge, type Prize } from '@/lib/challenges';
import { ItemArt } from './PrizeArt';
import { specialAt } from '@/lib/calcepedia';
import { getItem, hasArt, randomBotCosmetics, rarityOf, type Item } from '@/lib/cosmetics';
import { askConfirm, confirmOpen } from '@/components/Confirm';
import { ArcadeBar, HookStage, ItemBurst, ItemModal, ItemSlot, ModePicker, SeatItem, arcadeOn, isItemEvent, itemEventText, itemLogText, itemRole } from '@/components/Arcade';
import { useAuth } from '@/lib/auth';
import { backKey, backStyle } from '@/lib/art';
import { setSettings, useSettings } from '@/lib/settings';
import { buzz, sfx } from '@/lib/sound';
import { availableScenes, resolveScene, saveScene, sceneProps } from '@/lib/scenes';
import { hush, say } from '@/lib/voice';
import { hushRadio, radioSupported, setRadioFilter, useAirBusy, useOnAir, useRadioRecorder, useRecording } from '@/lib/radio';
import { Rich, trServer, useT, type T } from '@/lib/i18n';
import { burst, confetti, flyPair, flySteal, notePick, pulse } from '@/lib/fx';
import { AdSlot, Avatar, AvatarInline, CardBack, CardFace, Emote, LangPicker, PopMenu, RotateButton, Seg, Switch, ThemeToggle } from './bits';
import { Hand } from './Hand';
import { CardField } from './CardField';
import { Mano } from './Mano';
import { spotsFor } from '@/lib/field';
import { BacksLayout, LAYOUT_INFO, freeDefault } from './BacksLayout';
import { JoinModal } from './JoinModal';
import { Art, Sock, sockName } from './Sock';

import { Icon, ico } from '@/lib/icons';
type Send = (m: ClientMsg) => void;
interface Toast {
  id: number;
  text: string;
  kind?: 'warn' | 'good';
}

function nextActive(players: PublicPlayer[], fromId: string, d: 1 | -1): PublicPlayer | null {
  const start = players.findIndex((p) => p.id === fromId);
  if (start < 0) return null;
  for (let k = 1; k < players.length; k++) {
    const p = players[(start + d * k + players.length * k) % players.length];
    if (p.count > 0 && !p.left) return p;
  }
  return null;
}

function hasPair(hand: Card[]) {
  const seen = new Set<string>();
  for (const c of hand) {
    if (c.kind === PESTE_ID) continue;
    if (seen.has(c.kind)) return true;
    seen.add(c.kind);
  }
  return false;
}

// ======================================================================

export function RoomClient({ code }: { code: string }) {
  const room = useRoom(code);
  const { view, send } = room;
  const router = useRouter();
  const profile = useProfile();
  const settings = useSettings();
  const t = useT();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dice, setDice] = useState<Extract<GameEvent, { type: 'dice' }>[]>([]);
  const [fx, setFx] = useState<{ id: number; from: string; emote: string }[]>([]);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [showResults, setShowResults] = useState(false);
  // cierre: antes de los resultados, cómo terminó la ronda
  const [closing, setClosing] = useState(false);
  const [reward, setReward] = useState<Reward | null>(null);
  const [editing, setEditing] = useState(false);
  // en la sala nada se selecciona como texto (salvo el chat): ver «SALA: NADA SE SELECCIONA» en globals.css
  useEffect(() => {
    document.documentElement.classList.add('in-room');
    return () => document.documentElement.classList.remove('in-room');
  }, []);
  // en el celular en vertical, radio y reacciones se guardan tras un solo botón (el chat queda a la vista)
  const [social, setSocial] = useState(false);
  const auth = useAuth();
  const [autoFailed, setAutoFailed] = useState(false);
  const autoTried = useRef(false);
  // tu ícono lo tiene alguien de la sala: eliges otro solo para esta sala (tu perfil no cambia)
  const [soloRoom, setSoloRoom] = useState(false);
  const [clash, setClash] = useState(false);
  useEffect(() => setSoloRoom(hasRoomAvatar(code)), [code]);
  /** Último mensaje de cada jugador (globito sobre su ficha). */
  const [bubbles, setBubbles] = useState<Record<string, { id: number; text: string }>>({});
  const lastChatId = useRef<number | null>(null);
  const lastSeq = useRef<number | null>(null);
  /** calcetines con los que guardaste par en esta ronda (para la Calcepedia) */
  const myKinds = useRef<string[]>([]);
  const toastSeq = useRef(0);
  const stream = useStreamHost(code, view, fresh, send, !!profile?.admin);
  const streamRef = useRef(stream);

  // tus amigos ven si estás en una sala de espera o jugando
  const phase = view?.phase ?? null;
  useEffect(() => {
    setWhere(!phase ? 'online' : phase === 'lobby' || phase === 'over' ? 'lobby' : 'playing');
  }, [phase]);
  useEffect(() => () => setWhere('online'), []);
  streamRef.current = stream;

  // Alt+M: abre (o trae al frente) la ventana de tu mano. Salir del modo es solo con el botón.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'm' && streamRef.current.allowed) {
        e.preventDefault();
        streamRef.current.open();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toast = (text: string, kind?: Toast['kind'], ms = 3000) => {
    const id = ++toastSeq.current;
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ms);
  };

  // Procesa los eventos nuevos del servidor (sonidos, avisos, dados…)
  useEffect(() => {
    if (!view) return;
    const me = view.you;
    const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? t('Alguien');
    const evs = view.events;
    if (lastSeq.current === null) {
      lastSeq.current = evs.length ? evs[evs.length - 1].seq : 0;
      if (view.phase === 'over') setShowResults(true);
      return;
    }
    const news = evs.filter((e) => e.seq > lastSeq.current!);
    if (!news.length) return;
    lastSeq.current = news[news.length - 1].seq;
    const newDice: typeof dice = [];
    for (const e of news) {
      switch (e.type) {
        case 'start':
          myKinds.current = [];
          setFresh(new Set());
          setShowResults(false);
          setClosing(false);
          setReward(null);
          sfx.turn();
          toast(t('¡Nueva ronda! Busca tus pares 🧦'), 'good');
          break;
        case 'dice':
          newDice.push(e);
          break;
        case 'turn':
          setFresh(new Set());
          if (e.robber === me) {
            sfx.turn();
            buzz([40, 40, 40]);
          }
          break;
        case 'steal':
          if (e.robber === me) {
            sfx.steal();
            setFresh(new Set([e.cardId]));
            flySteal(e.cardId);
            if (e.kind === PESTE_ID) {
              // en modo stream esto solo lo ve la ventana flotante
              if (streamRef.current.on) streamRef.current.notice(t('¡Uy! Te llevaste La Peste 🪰'), 'warn');
              else {
                say(t('¡Uy! Te llevaste La Peste. Disimula y que te la roben'), { urgent: true });
                toast(t('¡Uy! Te llevaste La Peste 🪰'), 'warn');
                burst('.hand', ['🪰', '💨', '🤢'], 10);
              }
            }
          } else if (e.victim === me) {
            sfx.stolen();
            buzz(60);
            const said = e.kind === PESTE_ID ? t('¡{name} se llevó La Peste! 🎉', { name: name(e.robber) }) : t('{name} te robó: {sock}', { name: name(e.robber), sock: t(sockName(e.kind ?? '')) });
            if (!streamRef.current.on && e.kind === PESTE_ID) say(said, { urgent: true });
            if (streamRef.current.on) {
              streamRef.current.notice(said, e.kind === PESTE_ID ? 'good' : undefined);
              toast(t('{name} te robó un calcetín', { name: name(e.robber) }));
            } else toast(said, e.kind === PESTE_ID ? 'good' : undefined);
          }
          break;
        case 'pair': {
          if (e.by === me) {
            myKinds.current.push(e.kind);
            sfx.pair();
            buzz(25);
          } else pulse('.drawer');
          const id = Math.random();
          setFx((f) => [...f, { id, from: e.by, emote: '✨' }]);
          setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 1600);
          break;
        }
        case 'draw':
          if (e.by === me) {
            sfx.draw();
            setFresh((s) => new Set([...s, e.cardId]));
          }
          break;
        case 'out':
          if (e.id === me) {
            sfx.out();
            confetti(60);
            toast(t('¡Saliste! Puesto #{n} 🎉', { n: e.place }), 'good', 4000);
          } else {
            toast(t('{name} se quedó sin calcetines (#{n})', { name: name(e.id), n: e.place }));
            say(t('{name} se quedó sin calcetines y sale en el puesto {n}', { name: name(e.id), n: e.place }));
          }
          break;
        case 'skip':
          toast(t('{name} pierde su turno de robar: su vecino ya salió', { name: name(e.id) }));
          say(t('{name} pierde su turno de robar: su vecino ya salió', { name: name(e.id) }));
          break;
        case 'timeout':
          if (e.id === me) {
            toast(t('Se acabó tu tiempo ⏰'), 'warn');
            say(t('Se acabó tu tiempo: se jugó solo por ti'));
          }
          break;
        case 'leave':
          toast(e.given ? t('{name} se fue: sus {n} calcetines se repartieron', { name: e.name, n: e.given }) : t('{name} se fue', { name: e.name }));
          break;
        case 'abort':
          myKinds.current = [];
          setShowResults(false);
          sfx.warn();
          toast(t('🛑 {name} terminó la partida', { name: name(e.by) }), 'warn', 4000);
          break;
        case 'pause':
          sfx.warn();
          if (e.by !== me) toast(t('⏸️ {name} pausó el juego', { name: name(e.by) }), 'warn');
          say(t('{name} pausó el juego', { name: name(e.by) }));
          break;
        case 'resume':
          sfx.turn();
          toast(e.auto ? t('▶️ Se acabó la pausa: ¡a jugar!') : t('▶️ Se reanuda el juego'), 'good');
          say(e.auto ? t('▶️ Se acabó la pausa: ¡a jugar!') : t('▶️ Se reanuda el juego'));
          break;
        case 'item':
        case 'grab':
        case 'use': {
          if (!isItemEvent(e)) break;
          const x = itemEventText(e, me, name, t);
          if (!x) break;
          if (x.me) buzz(40);
          if (e.type === 'grab' && e.victim === me) sfx.stolen();
          if (e.type === 'use' && e.item !== 'centrifugado' && e.item !== 'ciclo' && itemRole(e, me) === 'victim') sfx.stolen();
          // la animación del centro ya lo cuenta: el narrador lo lee
          say(x.sub ? `${x.title}. ${x.sub}` : x.title, { urgent: x.me });
          break;
        }
        case 'over':
          say(
            e.loser === me
              ? t('Fin de la ronda. Te quedaste con La Peste: ¡pierdes esta vez!')
              : e.loser
                ? t('Fin de la ronda. {name} se quedó con La Peste', { name: name(e.loser) })
                : t('Fin de la ronda'),
            { urgent: true },
          );
          if (e.loser === me) {
            sfx.lose();
            burst(null, ['🪰', '🤢', '🧦', '💨'], 24, 1.8);
          } else {
            sfx.win();
            confetti(90);
          }
          setTimeout(() => setClosing(true), 700);
          break;
      }
    }
    if (newDice.length) {
      setDice((d) => [...d, ...newDice]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view?.events]);

  // Recompensas al terminar
  useEffect(() => {
    if (!view || view.phase !== 'over' || view.spectator) return;
    const me = view.players.find((p) => p.id === view.you);
    if (!me) return;
    const loser = view.loserId === me.id;
    // ronda solo contra bots o del modo arcade (aún sin equilibrar): no cuenta para el ranking, los retos
    // ni las estadísticas. Las pelusas sí se ganan
    const arcade = arcadeOn(view);
    const counts = !arcade && view.players.some((p) => p.id !== me.id && !p.bot);
    const base = rewardFor(me.place, view.players.length, me.pairs, loser);
    const r = counts ? base : { ...base, xp: 0 };
    const before = getProfile();
    // la clave lleva la hora (del servidor) en que empezó la ronda: si la sala se vacía y alguien
    // reusa el código, la ronda vuelve a ser la 1 y con solo «código-ronda» el premio ya salía cobrado
    const key = `${view.code}-${view.round}${view.clock ? `-${view.clock.start}` : ''}`;
    if (claimReward(key, r, me.place === 1, loser, me.pairs, counts)) {
      // los pares de la ronda quedan en tu Calcepedia (las rondas solo contra bots no cuentan)
      const kinds = [...new Set(myKinds.current)];
      const { found, specials } = counts ? recordPairs(myKinds.current) : { found: [], specials: [] };
      myKinds.current = [];
      const after = getProfile();
      // en qué retos avanzaste (los ya cobrados no cuentan)
      const retos = counts
        ? CHALLENGES.filter((c) => !before.claimed?.includes(c.id))
            .map((c) => ({ id: c.id, from: Math.min(c.goal, c.progress(before)), to: Math.min(c.goal, c.progress(after)) }))
            .filter((x) => x.to > x.from)
        : [];
      // de cada familia, solo el primer reto sin terminar (si no, «Juega 10/50/100…» salen todos a la vez)
      const seen = new Set<string>();
      const shown = retos.filter((x) => {
        const fam = CHALLENGES.find((c) => c.id === x.id)!.family;
        if (seen.has(fam)) return false;
        seen.add(fam);
        return true;
      });
      setReward({
        ...r,
        botsOnly: !counts,
        arcade,
        found,
        kinds,
        specials,
        retos: shown,
        level: { from: levelOf(before.xp).level, to: levelOf(after.xp).level, xp: after.xp },
      });
      addHistory({
        at: Date.now(),
        code: view.code,
        place: me.place,
        pairs: me.pairs,
        peste: loser,
        bots: !arcade && !counts,
        arcade: arcade || undefined,
        ms: view.clock?.end ? playedMs(view.clock, null, view.clock.end) : undefined,
        table: [...view.players]
          .sort((a, b) => (a.place ?? 99) - (b.place ?? 99))
          .map((p) => ({
            name: p.name,
            avatar: p.avatar,
            place: p.place,
            pairs: p.pairs,
            peste: p.id === view.loserId || undefined,
            me: p.id === me.id || undefined,
            bot: p.bot || undefined,
          })),
      });
      for (const k of specials) toast(t('✨ ¡Desbloqueaste la media especial {sock}!', { sock: t(sockName(k)) }), 'good', 5000);
    }
  }, [view?.phase, view?.round]); // eslint-disable-line react-hooks/exhaustive-deps

  // quien mira entra con el narrador encendido (le cuenta la partida). Al pasar a jugar o salir de la
  // sala vuelve a como lo tenía, salvo que lo haya tocado a mano mientras miraba (VoiceToggle)
  // sin vista (un micro-corte al reconectar) no se toca: solo cuenta mirar o jugar
  const role = view ? (view.spectator ? 'spec' : 'player') : null;
  useEffect(() => {
    if (role === 'spec') {
      if (!settings.voice && sessionStorage.getItem(SPEC_VOICE) === null) {
        sessionStorage.setItem(SPEC_VOICE, 'auto');
        setSettings({ voice: true });
      }
    } else if (role === 'player') restoreSpecVoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);
  useEffect(() => () => restoreSpecVoice(), []);

  // Cada ronda empieza con «Auto» apagado (no se conserva el ajuste de la anterior)
  useEffect(() => {
    if (view?.round) setSettings({ autoPairs: false });
  }, [view?.round]);

  // Errores del servidor como avisos
  useEffect(() => {
    const last = room.errors[room.errors.length - 1];
    if (last) {
      sfx.nope();
      const msg = trServer(t, last.text);
      toast(msg, 'warn', 2600);
      stream.notice(msg, 'warn');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.errors.length]);

  // Con la cuenta iniciada se entra directo con tu ícono. Si alguien de la sala ya lo tiene,
  // antes de entrar se te avisa y eliges otro solo para esta sala.
  const autoJoin = auth.ready && !!auth.user && !autoFailed && !room.joinError && !clash && !room.elsewhere;
  // tu propia cuenta (desde otro dispositivo) no te «quita» el ícono: al entrar aquí, ocupas tú su lugar
  const myAccount = auth.user?.id;
  const othersTaken = (room.peek?.taken ?? []).filter((x) => !(myAccount && x.account === myAccount));
  useEffect(() => {
    if (view || !room.peek || room.pending || !profile || !auth.ready) return;
    if (!auth.user || autoTried.current) return;
    autoTried.current = true;
    if (wasJoined(code)) return; // vuelves solo, con el ícono que ya tenías en la sala
    if (othersTaken.some((x) => x.avatar === avatarEmoji(profile))) {
      setSoloRoom(true);
      setClash(true);
      return;
    }
    room.join();
  }, [view, room.peek, room.pending, auth.ready, auth.user, profile, room, code]);
  useEffect(() => {
    if (room.joinError) setAutoFailed(true);
  }, [room.joinError]);

  // Silencios: solo para ti y solo en esta sala (se recuerdan al recargar).
  const muteKey = `pp_mute_${code}`;
  const [muted, setMuted] = useState<string[]>([]);
  const [chatMuted, setChatMuted] = useState(false);
  useEffect(() => {
    try {
      const m = JSON.parse(sessionStorage.getItem(muteKey) ?? '{}') as { ids?: string[]; all?: boolean };
      setMuted(m.ids ?? []);
      setChatMuted(!!m.all);
    } catch {
      /* nada guardado */
    }
  }, [muteKey]);
  useEffect(() => {
    sessionStorage.setItem(muteKey, JSON.stringify({ ids: muted, all: chatMuted }));
  }, [muteKey, muted, chatMuted]);
  const chat = useMemo(
    () => room.chat.filter((m) => m.system || m.from === view?.you || (!chatMuted && !muted.includes(m.from))),
    [room.chat, muted, chatMuted, view?.you],
  );
  const prefs = useMemo<RoomPrefs>(
    () => ({
      muted,
      chatMuted,
      setChatMuted,
      toggleMute: (id) => setMuted((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id])),
      kick: (id) => send({ t: 'kick', id }),
      giveHost: (id) => send({ t: 'host', id }),
    }),
    [muted, chatMuted, send],
  );

  // Mensajes nuevos: globito sobre la ficha de quien escribe.
  useEffect(() => {
    if (!chat.length) return;
    const last = chat[chat.length - 1].id;
    if (lastChatId.current === null) {
      lastChatId.current = last;
      return;
    }
    const news = chat.filter((m) => m.id > lastChatId.current! && !m.system);
    lastChatId.current = last;
    for (const m of news) {
      setBubbles((b) => ({ ...b, [m.from]: { id: m.id, text: m.text } }));
      setTimeout(() => setBubbles((b) => (b[m.from]?.id === m.id ? Object.fromEntries(Object.entries(b).filter(([k]) => k !== m.from)) : b)), 6000);
    }
  }, [chat]);

  // atrás del navegador (o el gesto de volver del celular): primero pregunta si de verdad quieres salir
  const askLeaveRef = useRef<() => void>(() => {});
  const joined = !!view;
  useEffect(() => {
    if (!joined) return;
    window.history.pushState(window.history.state, '', window.location.href);
    const onPop = () => {
      window.history.pushState(window.history.state, '', window.location.href);
      askLeaveRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [joined]);

  // las reacciones de quien silenciaste tampoco se ven
  const allFx = [...room.emotes.filter((e) => !muted.includes(e.from)), ...fx];

  if (!view && room.kicked) {
    return (
      <div className="table no-scene">
        <div className="panel modal center" style={{ margin: 'auto', maxWidth: 420 }}>
          <div style={{ fontSize: '2.6rem' }}><Icon name="leave" /></div>
          <h2>{t('El anfitrión te sacó de la sala')}</h2>
          <p className="muted">{t('Ya no puedes volver a esta sala, pero puedes jugar en otra')}</p>
          <div className="actions" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={() => router.push('/')}>
              {ico(t('🎮 Ir a jugar'))}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!view && room.moved) {
    return (
      <div className="table no-scene">
        <div className="panel modal center" style={{ margin: 'auto', maxWidth: 420 }}>
          <div style={{ fontSize: '2.6rem' }}><Icon name="leave" /></div>
          <h2>{t('Entraste a otra sala')}</h2>
          <p className="muted">{t('Solo puedes estar en una sala a la vez, así que saliste de esta')}</p>
          <div className="actions" style={{ justifyContent: 'center' }}>
            <button className="btn ghost" onClick={() => router.push('/')}>
              {t('Volver')}
            </button>
            <button className="btn" onClick={() => router.push(`/sala/${room.moved}`)}>
              {t('Ir a la sala {code}', { code: room.moved })}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!view && room.elsewhere) {
    return (
      <div className="table no-scene">
        <div className="panel modal center" style={{ margin: 'auto', maxWidth: 440 }}>
          <div style={{ fontSize: '2.6rem' }}>{ico('🧺')}</div>
          <h2>{t('Ya estás en otra sala')}</h2>
          <p className="muted">{t('Solo puedes estar en una sala a la vez. Sigues dentro de la sala {code}', { code: room.elsewhere })}</p>
          <div className="actions" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => router.push(`/sala/${room.elsewhere}`)}>
              {t('Volver a la sala {code}', { code: room.elsewhere })}
            </button>
            <button className="btn ghost" onClick={() => room.moveHere()}>
              {t('Salir de esa y entrar aquí')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!view && room.replaced) {
    return (
      <div className="table no-scene">
        <div className="panel modal center" style={{ margin: 'auto', maxWidth: 420 }}>
          <div style={{ fontSize: '2.6rem' }}><Icon name="rotate" /></div>
          <h2>{t('Entraste desde otro dispositivo')}</h2>
          <p className="muted">{t('Tu cuenta solo puede ocupar un lugar en la sala, así que ahora juegas desde el otro dispositivo')}</p>
          <div className="actions" style={{ justifyContent: 'center' }}>
            <button className="btn ghost" onClick={() => router.push('/')}>
              {t('Volver')}
            </button>
            <button className="btn" onClick={() => room.join()}>
              {t('Jugar aquí')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!view && room.peek && !room.pending && !autoJoin && auth.ready) {
    const pk = room.peek;
    const watchLink = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('ver') === '1';
    const info =
      watchLink && pk.spectate !== false
        ? t('Entras de espectador: si luego quieres jugar, pulsa «Quiero jugar»')
        : pk.phase === 'lobby'
        ? t('{n}/{max} jugadores esperando', { n: pk.players, max: pk.max })
        : pk.phase === 'over'
          ? t('{n}/{max} jugadores · entre rondas', { n: pk.players, max: pk.max })
          : t('Partida en curso: entrarás mirando y juegas la siguiente ronda');
    return (
      <div className="table no-scene">
        <JoinModal
          code={code}
          taken={othersTaken}
          info={info}
          error={room.joinError}
          busy={room.pending}
          roomOnly={soloRoom}
          onJoin={(avatar) => {
            setClash(false);
            room.join(avatar);
          }}
          onCancel={() => router.push('/')}
        />
      </div>
    );
  }

  if (!view) {
    return (
      <div className="table no-scene">
        <div style={{ margin: 'auto', textAlign: 'center' }}>
          <span className="loader-sock" aria-hidden />
          <h2>{t('Entrando a la lavandería {code}…', { code })}</h2>
          <p className="muted">{room.connected ? t('Conectado, preparando la sala…') : t('Conectando con el servidor…')}</p>
          <Link href="/" className="btn ghost small">
            {t('Volver')}
          </Link>
        </div>
      </div>
    );
  }

  const leave = () => {
    stream.close();
    send({ t: 'leave' });
    router.push('/');
  };

  const inGame = view.phase === 'prep' || view.phase === 'turn';

  // la puerta 🚪 y el botón atrás preguntan antes de sacarte
  const askLeave = async () => {
    if (confirmOpen()) return;
    const ok = await askConfirm(
      inGame ? t('¿Seguro que quieres salir de la partida? Tus calcetines se repartirán entre los demás') : t('¿Seguro que quieres salir de la sala?'),
      { icon: '🚪', yes: t('Salir'), no: t('Quedarme'), danger: true },
    );
    if (ok) leave();
  };
  askLeaveRef.current = askLeave;

  return (
    <RoomPrefsCtx.Provider value={prefs}>
    <ServerNowCtx.Provider value={room.serverNow}>
    <div
      className={`table stage ${inGame ? '' : 'lobby'} ${social ? 'social-open' : ''} ${view.settings.radio ? '' : 'no-radio'}`}
      {...sceneProps(resolveScene(view.settings.scene, view.code))}
    >
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind ?? ''}`}>
            {ico(t.text)}
          </div>
        ))}
      </div>

      <TopBar
        view={view}
        onLeave={askLeave}
        connected={room.connected}
        serverNow={room.serverNow}
        send={send}
        onRotateFail={(msg) => toast(msg, undefined, 4500)}
      />

      {inGame ? (
        <GameView view={view} send={send} fx={allFx} fresh={fresh} bubbles={bubbles} settings={settings} stream={stream} />
      ) : (
        <LobbyView view={view} send={send} fx={allFx} bubbles={bubbles} onEditMe={() => setEditing(true)} />
      )}

      {settings.chatOn && <ChatDock chat={chat} send={send} view={view} paused={!!view.pause && inGame} />}
      <button
        type="button"
        className={`social-fab ${settings.chatOn && !(view.pause && inGame) ? '' : 'solo'}`}
        aria-expanded={social}
        aria-label={t('Reacciones')}
        onClick={() => setSocial((o) => !o)}
      >
        {social ? (
          <Icon name="close" />
        ) : (
          // reacciones y radio juntas: un micrófono con la carita encima
          <span className="social-ico">
            <Icon name="mic" />
            <Emote e="😂" />
          </span>
        )}
      </button>
      <ReactionDock send={send} withChat={settings.chatOn && !(view.pause && inGame)} />
      <RadioDock
        code={code}
        view={view}
        send={send}
        muted={muted}
        withChat={settings.chatOn && !(view.pause && inGame)}
        onDenied={() => toast(t('Sin permiso para el micrófono. Actívalo en el navegador para usar la radio'), undefined, 4500)}
        onBusy={() => toast(t('Espera a que termine la nota de voz'), 'warn', 2000)}
      />

      {view.startAt !== null && !inGame && <Countdown view={view} send={send} serverNow={room.serverNow} />}
      {view.pause && inGame && <PauseOverlay view={view} send={send} serverNow={room.serverNow} chat={settings.chatOn ? chat : null} />}

      {/* «Cambiar ícono y cosméticos» abre el Armario; al cerrarlo la sala recibe tu nuevo look
          (si el ícono que elegiste ya lo usa otro en esta sala, aquí sigues con el que tenías) */}
      {editing && (
        <Wardrobe
          onClose={() => {
            setEditing(false);
            const all = [...view.players, ...view.spectators];
            const now = all.find((p) => p.id === view.you)?.avatar;
            const want = avatarEmoji(getProfile());
            room.join(all.some((p) => p.id !== view.you && p.avatar === want) ? now : null);
          }}
        />
      )}

      {dice.length > 0 && <DiceOverlay ev={dice[0]} view={view} onDone={() => setDice((d) => d.slice(1))} />}

      {closing && view.phase === 'over' && dice.length === 0 && (
        <ClosingScene
          view={view}
          onDone={() => {
            setClosing(false);
            setShowResults(true);
          }}
        />
      )}

      {showResults && !closing && view.phase === 'over' && dice.length === 0 && (
        <Results view={view} reward={reward} send={send} onClose={() => setShowResults(false)} onLeave={askLeave} />
      )}
    </div>
    </ServerNowCtx.Provider>
    </RoomPrefsCtx.Provider>
  );
}

// ======================================================================

function TopBar({
  view,
  onLeave,
  connected,
  serverNow,
  send,
  onRotateFail,
}: {
  view: PublicView;
  onLeave: () => void;
  connected: boolean;
  send: Send;
  serverNow: () => number;
  onRotateFail: (msg: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const t = useT();
  const me = view.players.find((p) => p.id === view.you);
  const inGame = view.phase === 'prep' || view.phase === 'turn';
  // los que miran (conectados): en la partida, todos; en la sala de espera, los que no van a jugar
  const watchers = view.spectators.filter((x) => x.connected !== false && (inGame || x.watching));
  const share = async () => {
    const url = `${window.location.origin}/sala/${view.code}`;
    try {
      if (navigator.share) await navigator.share({ title: 'ParesPeste', text: t('¡Ven a jugar ParesPeste conmigo!'), url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }
    } catch {
      /* cancelado */
    }
  };
  return (
    <div className="table-top">
      {/* huecos fijos: salir · código y ronda · (invitar en la sala de espera) … reloj · pausa · menú */}
      <button className="icon-btn leave-btn" title={t('Salir de la sala')} aria-label={t('Salir de la sala')} onClick={onLeave}>
        <Icon name="leave" />
      </button>
      <span className="code">#{view.code}</span>
      {view.round > 0 && <span className="tag round-tag">{t('Ronda {n}', { n: view.round })}</span>}
      {!inGame && (
        <button className="btn ghost small invite-btn" onClick={share} aria-label={t('🔗 Invitar')}>
          {ico(copied ? '✓' : '🔗')}
          <span className="hide-sm">{copied ? ` ${t('¡Copiado!')}` : ` ${t('Invitar')}`}</span>
        </button>
      )}
      {/* en la sala de espera puedes ir a la tienda o al ranking: sigues en la sala y vuelves con «Volver a la sala» */}
      {!inGame && (
        <>
          <Link href="/tienda" className="btn ghost small lobby-link" title={t('Tienda')} aria-label={t('Tienda')}>
            <Icon name="shop" />
            <span className="hide-sm">{t('Tienda')}</span>
          </Link>
          <Link href="/ranking" className="btn ghost small lobby-link" title={t('Ranking')} aria-label={t('Ranking')}>
            <Icon name="trophy" />
            <span className="hide-sm">{t('Ranking')}</span>
          </Link>
        </>
      )}
      {inGame && view.clock && <GameClock clock={view.clock} pause={view.pause} serverNow={serverNow} />}
      {!connected && <span className="tag coral">{t('Reconectando…')}</span>}
      <span className="spacer" />
      {watchers.length > 0 && (
        <span
          className="tag spec-count"
          title={`${t('Espectadores: {n}', { n: watchers.length })} · ${watchers.map((x) => x.name).join(', ')}`}
          aria-label={t('Espectadores: {n}', { n: watchers.length })}
        >
          <Icon name="spectate" /> {watchers.length}
        </span>
      )}
      {inGame && (
        <Timer
          deadline={view.deadline}
          frozenAt={view.pause?.since ?? null}
          serverNow={serverNow}
          mine={view.robberId === view.you || view.phase === 'prep'}
          myTurn={view.phase === 'turn' && view.robberId === view.you}
        />
      )}
      {/* la pausa detiene el reloj de todos: va junto a él, no entre los botones de tu cesto */}
      {me && inGame && view.settings.pauseSeconds > 0 && !view.pause && <PauseButton me={me} send={send} />}
      <PopMenu label={t('Más')} icon={<Icon name="more" />} className="room-menu">
        {(close) => (
          <>
            {inGame && (
              <button type="button" className="pop-row" onClick={share}>
                {ico(copied ? '✓' : '🔗')}
                <span className="pop-lbl">{copied ? t('¡Copiado!') : t('Invitar')}</span>
              </button>
            )}
            <VoiceToggle row />
            <ThemeToggle row />
            <RotateButton row onFail={(m) => { close(); onRotateFail(m); }} />
            <label className="pop-row">
              <Icon name="language" />
              <span className="pop-lbl">{t('Idioma')}</span>
              <LangPicker />
            </label>
            <Link href="/reglas" target="_blank" className="pop-row" onClick={close}>
              <Icon name="rules" />
              <span className="pop-lbl">{t('Reglas')}</span>
            </Link>
            {inGame && view.hostId === view.you && (
              <button
                type="button"
                className="pop-row danger"
                onClick={async () => {
                  close();
                  const ok = await askConfirm(t('¿Terminar la partida? Nadie gana ni pierde y todos vuelven a la sala'), {
                    icon: '🛑',
                    yes: t('Terminar'),
                    no: t('Seguir jugando'),
                    danger: true,
                  });
                  if (ok) send({ t: 'abort' });
                }}
              >
                <Icon name="stop" />
                <span className="pop-lbl">{t('Terminar partida')}</span>
              </button>
            )}
          </>
        )}
      </PopMenu>
    </div>
  );
}

/** Encender o apagar el narrador sin salir de la partida (lo mismo que en Ajustes). */
export function VoiceToggle({ row = false }: { row?: boolean }) {
  const t = useT();
  const { voice } = useSettings();
  const label = voice ? t('Apagar el narrador') : t('Encender el narrador');
  return (
    <button
      className={row ? 'pop-row' : `icon-btn ${voice ? '' : 'off'}`}
      title={row ? undefined : label}
      aria-label={row ? undefined : label}
      aria-pressed={voice}
      onClick={() => {
        setSettings({ voice: !voice });
        // lo eligió a mano: no se vuelve a tocar solo al dejar de mirar
        if (sessionStorage.getItem(SPEC_VOICE) !== null) sessionStorage.setItem(SPEC_VOICE, 'manual');
        if (voice) hush();
        else say(t('Narrador encendido'), { force: true });
      }}
    >
      {ico(voice ? '🗣️' : '🤐')}
      {row && <span className="pop-lbl">{label}</span>}
    </button>
  );
}

const SPEC_VOICE = 'pp_spec_voice';
/** Al dejar de mirar: el narrador vuelve a apagarse si se encendió solo. */
function restoreSpecVoice() {
  if (sessionStorage.getItem(SPEC_VOICE) !== 'auto') return;
  sessionStorage.removeItem(SPEC_VOICE);
  setSettings({ voice: false });
  hush();
}

/** Tiempo jugado de la ronda: sin las pausas; parado mientras hay una pausa o al terminar. */
function playedMs(clock: Clock, pause: Pause | null, now: number) {
  const end = clock.end ?? (pause ? pause.since : now);
  return Math.max(0, end - clock.start - clock.paused);
}
function fmtClock(ms: number) {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
}

/** Reloj de partida: cuánto se lleva jugando esta ronda. */
function GameClock({ clock, pause, serverNow }: { clock: Clock; pause: Pause | null; serverNow: () => number }) {
  const t = useT();
  const [, setT] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setT((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, []);
  const time = fmtClock(playedMs(clock, pause, serverNow()));
  return (
    <span className="tag game-clock" title={t('Tiempo de partida')} aria-label={`${t('Tiempo de partida')}: ${time}`}>
      {/* cronómetro: tiempo de partida (el reloj de arena es lo que queda del turno) */}
      <Icon name="timer" /> {time}
    </span>
  );
}

function Timer({
  deadline,
  frozenAt,
  serverNow,
  mine,
  myTurn,
}: {
  deadline: number | null;
  frozenAt: number | null;
  serverNow: () => number;
  mine: boolean;
  /** Es tu turno: en los últimos 5 s pita y vibra cada segundo para que te apures. */
  myTurn: boolean;
}) {
  const [, setT] = useState(0);
  const lastSec = useRef(-1);
  useEffect(() => {
    const i = setInterval(() => setT((x) => x + 1), 250);
    return () => clearInterval(i);
  }, []);
  if (!deadline) return null;
  const left = Math.max(0, Math.ceil((deadline - (frozenAt ?? serverNow())) / 1000));
  if (frozenAt !== null) return <span className="timer paused"><Icon name="pause" /> {left}s</span>;
  if (mine && left <= 5 && left > 0 && left !== lastSec.current) {
    lastSec.current = left;
    if (myTurn) {
      sfx.hurry(left);
      buzz(left <= 2 ? [90, 60, 90] : 120);
    } else sfx.tick();
  }
  if (left > 5) lastSec.current = -1;
  // reloj de arena: lo que queda del turno (el cronómetro es el tiempo de partida)
  return (
    <span className={`timer ${left <= 5 ? 'low' : ''} ${myTurn && left <= 5 ? 'hurry' : ''}`}>
      <Icon name="waiting" /> {left}s
    </span>
  );
}

// ======================================================================
// Sala de espera (y pantalla entre rondas)

function LobbyView({
  view,
  send,
  fx,
  bubbles,
  onEditMe,
}: {
  view: PublicView;
  send: Send;
  fx: { id: number; from: string; emote: string }[];
  bubbles: Record<string, { id: number; text: string }>;
  onEditMe: () => void;
}) {
  const isHost = view.hostId === view.you;
  const showProfile = useShowProfile(view);
  const s = view.settings;
  const arrange = s.arrangeSeconds ?? (s.stealWait === false ? 0 : 15);
  // cuántos suavizantes salen de la lavadora (en %)
  const rate = Math.round(itemChance(s) * 100);
  const rateName = (v: number) => (v >= 100 ? t('Siempre') : v >= 50 ? t('Muchos') : t('Normal'));
  const n = view.players.length;
  const cfg = dealPlan(Math.max(2, n), s.pairs ?? 0, s.mode === 'arcade');
  const host = view.players.find((p) => p.id === view.hostId) ?? null;
  const t = useT();
  const meP = view.players.find((p) => p.id === view.you);
  const meReady = !!meP?.lobbyReady;
  // Faltan por marcar «Listo»: personas conectadas que no son el anfitrión (los que miran también).
  const waiting = view.players.filter((p) => !p.bot && !p.left && p.connected && p.id !== view.hostId && !p.lobbyReady);
  const seatsTaken = n + view.spectators.filter((x) => !x.watching).length;
  const watchers = view.spectators.filter((x) => x.watching);
  const queued = view.spectators.filter((x) => !x.watching);
  const iWatch = !!watchers.find((x) => x.id === view.you);
  const canStart = seatsTaken >= 2 && waiting.length === 0;
  const fmtPause = (v: number) => (v === 0 ? t('No') : v < 60 ? `${v}s` : `${v / 60} min`);
  // sillas alrededor de la mesa: ocupadas y libres, empezando arriba y en el sentido del reloj
  const total = Math.max(s.maxPlayers, n);
  const seatPos = (i: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / total;
    return { ['--x' as string]: (Math.cos(a) * 50).toFixed(2), ['--y' as string]: (Math.sin(a) * 50).toFixed(2) } as React.CSSProperties;
  };
  const note = waiting.length > 0
    ? t('Esperando a que marquen «Listo»: {names}', { names: waiting.map((w) => w.name).join(', ') })
    : isHost
      ? seatsTaken < 2
        ? ''
        : view.phase === 'over'
          ? t('¡Todos listos! Pulsa Otra ronda')
          : t('¡Todos listos! Pulsa Empezar')
      : t('Todos listos. {name} empieza la partida…', { name: host?.name ?? t('el anfitrión') });
  const settingsBody = (
    <>
            <h2>{ico(t('⚙️ Ajustes de la sala'))}</h2>
            {!isHost && <p className="muted" style={{ marginTop: 0 }}>{t('Solo el anfitrión puede cambiarlos')}</p>}
            <div className="setting-row mode-row">
              <label>
                {t('Modo de juego')}
              </label>
              <ModePicker value={s.mode ?? 'clasico'} disabled={!isHost} onChange={(m) => send({ t: 'settings', patch: { mode: m } })} />
            </div>
            {s.mode === 'arcade' && (
              <div className="setting-row">
                <label>
                  {t('Suavizantes')}
                  <small>
                    {rate >= 100
                      ? t('Cada calcetín que sacas de la lavadora trae uno')
                      : rate >= 50
                        ? t('Salen en 1 de cada 2 calcetines de la lavadora')
                        : t('Salen en 1 de cada 4 calcetines de la lavadora')}
                  </small>
                </label>
                <Seg options={ITEM_RATE_OPTIONS} value={rate} disabled={!isHost} format={rateName} onChange={(v) => send({ t: 'settings', patch: { itemRate: v } })} />
              </div>
            )}
            <div className="setting-row">
              <label>
                {t('Jugadores máximos')}<small>{t('De 2 a 8')}</small>
              </label>
              <Seg
                options={[2, 3, 4, 5, 6, 7, 8]}
                value={s.maxPlayers}
                disabled={!isHost}
                onChange={(v) => send({ t: 'settings', patch: { maxPlayers: v } })}
              />
            </div>
            <div className="setting-row">
              <label>
                {t('Pares en el mazo')}
                <small>{t('Más pares, partida más larga')}</small>
              </label>
              <Seg
                options={PAIR_OPTIONS}
                value={s.pairs ?? 0}
                disabled={!isHost}
                format={(v) => (v === 0 ? t('Auto') : String(v))}
                onChange={(v) => send({ t: 'settings', patch: { pairs: v } })}
              />
            </div>
            <div className="setting-row">
              <label>
                {t('Pares diferentes')}
                <small>
                  {s.distinct ? t('Cada calcetín sale una sola vez: partida más larga') : t('Cada calcetín trae 2 pares: partida más rápida')}
                  {!s.distinctSet && ` · ${t('Automático: activado con 4 jugadores o menos')}`}
                </small>
              </label>
              <Switch label={t('Pares diferentes')} on={!!s.distinct} onChange={(v) => isHost && send({ t: 'settings', patch: { distinct: v } })} />
            </div>
            <div className="setting-row">
              <label>
                {t('Tiempo por turno')}<small>{t('Si se acaba, se juega solo')}</small>
              </label>
              <Seg options={TURN_OPTIONS} value={s.turnSeconds} disabled={!isHost} format={(v) => `${v}s`} onChange={(v) => send({ t: 'settings', patch: { turnSeconds: v } })} />
            </div>
            <div className="setting-row">
              <label>
                {t('Tiempo para buscar pares')}<small>{t('Al inicio de la ronda')}</small>
              </label>
              <Seg options={PREP_OPTIONS} value={s.prepSeconds} disabled={!isHost} format={(v) => `${v}s`} onChange={(v) => send({ t: 'settings', patch: { prepSeconds: v } })} />
            </div>
            <div className="setting-row">
              <label>
                {t('Tiempo de pausa')}
                <small>{t('Por jugador y ronda, hasta {n} pausas', { n: MAX_PAUSES })}</small>
              </label>
              <Seg options={PAUSE_OPTIONS} value={s.pauseSeconds ?? 0} disabled={!isHost} format={fmtPause} onChange={(v) => send({ t: 'settings', patch: { pauseSeconds: v } })} />
            </div>
            <div className="setting-row scene-row">
              <label>
                {t('Fondo de la sala')}
                <small>{t('Todos ven el mismo, de día o de noche según su tema')}</small>
              </label>
              <ScenePicker value={s.scene ?? SCENE_RANDOM} disabled={!isHost} onChange={(v) => {
                  saveScene(v);
                  send({ t: 'settings', patch: { scene: v } });
                }} />
            </div>
            <div className="setting-row">
              <label>
                {t('Sala pública')}
                <small>{s.isPublic ? t('Aparece en la lista de la portada') : t('Solo entra quien tenga el código')}</small>
              </label>
              <Switch label={t('Sala pública')} on={s.isPublic} onChange={(v) => isHost && send({ t: 'settings', patch: { isPublic: v } })} />
            </div>
            <div className="setting-row">
              <label>
                {ico(t('📻 Radio'))}
                <small>{ico(s.radio ? t('Mantén pulsado 🎙️ para mandar un mensaje de voz') : t('Sin mensajes de voz'))}</small>
              </label>
              <Switch label={t('📻 Radio')} on={!!s.radio} onChange={(v) => isHost && send({ t: 'settings', patch: { radio: v } })} />
            </div>
            <div className="setting-row">
              <label>
                {t('Espectadores')}
                <small>
                  {s.spectate === false
                    ? t('Nadie puede entrar solo a mirar')
                    : s.isPublic
                      ? t('Cualquiera puede mirar la partida desde la portada')
                      : t('Quien tenga el código puede entrar a mirar')}
                </small>
              </label>
              <Switch label={t('Espectadores')} on={s.spectate !== false} onChange={(v) => isHost && send({ t: 'settings', patch: { spectate: v } })} />
            </div>
            <div className="setting-row">
              <label>
                {t('Asientos al azar')}
                <small>{s.randomSeats ? t('Se sortean en cada ronda') : t('El anfitrión decide quién va al lado de quién')}</small>
              </label>
              <Switch label={t('Asientos al azar')} on={!!s.randomSeats} onChange={(v) => isHost && send({ t: 'settings', patch: { randomSeats: v } })} />
            </div>
            <div className="setting-row">
              <label>
                {t('Tiempo para acomodar')}
                <small>{arrange ? t('Antes de que te roben tienes {n} s para acomodar tus calcetines', { n: arrange }) : t('Te roban en cuanto empieza el turno')}</small>
              </label>
              <Seg options={ARRANGE_OPTIONS} value={arrange} disabled={!isHost} format={(v) => (v ? `${v}s` : t('No'))} onChange={(v) => send({ t: 'settings', patch: { arrangeSeconds: v } })} />
            </div>
            <p className="muted" style={{ fontSize: '0.88rem', marginBottom: 0 }}>
              <Rich
                text={t(
                  s.distinct
                    ? 'Con {n} jugadores: **{hand}** calcetines para cada uno, **{pile}** en la lavadora y **{kinds}** pares distintos + La Peste 🪰'
                    : 'Con {n} jugadores: **{hand}** calcetines para cada uno, **{pile}** en la lavadora y **{kinds}** pares de **{designs}** calcetines distintos + La Peste 🪰',
                  {
                    n: Math.max(2, n),
                    hand: cfg.hand,
                    pile: cfg.pile,
                    kinds: cfg.kinds,
                    designs: Math.ceil(cfg.kinds / 2),
                  },
                )}
              />
            </p>
    </>
  );

  return (
    <div className="table-body lobby-body">
      {/* la mesa: sillas en círculo alrededor de la lavadora */}
      <section className="lobby-table" aria-label={t('🧺 Jugadores')}>
        <div className="lobby-head">
          <h2>{ico(t('🧺 Jugadores'))}</h2>
          <span className="tag mint">
            {n}/{s.maxPlayers}
          </span>
        </div>
        <div className="round-table" style={{ ['--n' as string]: total }}>
          <div className="rt-felt">
            {/* antes de repartir, la lavadora está llena */}
            <span className="art-washer" data-state="spin" aria-hidden />
            {s.mode === 'arcade' && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="rt-mode" src="/art/arcade/bottle.webp" alt={t('Arcade')} title={t('Modo arcade: de la lavadora salen suavizantes')} draggable={false} />
            )}
          </div>
          {view.players.map((p, i) => {
            const ready = p.bot || p.id === view.hostId || p.lobbyReady;
            const mine = p.id === view.you;
            return (
              <div
                className={`lobby-seat ${ready ? 'is-ready' : ''} ${mine ? 'me' : ''} ${!p.connected && !p.bot ? 'away' : ''}`}
                key={p.id}
                style={seatPos(i)}
                title={`${t('Ver perfil de {name}', { name: p.name })} · ${t('{n} jugadas', { n: p.games })} · ${t('{n} perdidas', { n: p.losses })}`}
                onClick={(e) => !(e.target as HTMLElement).closest('button, .pop-menu') && showProfile(p)}
              >
                {ready && (
                  <span className="ready-dot" aria-label={t('✓ Listo')}>
                    ✓
                  </span>
                )}
                <span className="av-wrap">
                  <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={56} />
                  <RecDot id={p.id} me={mine} />
                </span>
                <span className="seat-name">
                  {p.id === view.hostId && <Icon name="crown" label={t('👑 Anfitrión')} />}
                  {p.bot && <Icon name="bot" label={t('🤖 Bot')} />}
                  <span className="txt">{p.name}</span>
                </span>
                <span className="seat-sub">
                  {mine
                    ? t('(tú)')
                    : !p.connected && !p.bot
                      ? t('ausente')
                      : p.id !== view.hostId && !p.bot
                        ? p.lobbyReady
                          ? t('✓ Listo')
                          : ico(t('⏳ Esperando'))
                        : view.phase === 'over' && p.place
                          ? `#${p.place}`
                          : ''}
                </span>
                {(mine || isHost) && (
                  // herramientas de la silla en un menú: botones de 48 px en lugar de flechas diminutas
                  <PopMenu label={t('Opciones')} icon={<Icon name="more" />} sheet className="seat-menu">
                    {(close) => (
                      <>
                        {mine && (
                          <button type="button" className="pop-row" onClick={() => { close(); onEditMe(); }}>
                            <Icon name="edit" />
                            <span className="pop-lbl">{t('Cambiar ícono y cosméticos')}</span>
                          </button>
                        )}
                        <button type="button" className="pop-row" onClick={() => { close(); showProfile(p); }}>
                          <Icon name="profile" />
                          <span className="pop-lbl">{t('Ver perfil de {name}', { name: p.name })}</span>
                        </button>
                        {isHost && !s.randomSeats && view.players.length > 2 && (
                          <>
                            <button type="button" className="pop-row" disabled={i === 0} onClick={() => send({ t: 'seat', id: p.id, dir: -1 })}>
                              <span className="pop-glyph" aria-hidden>◀</span>
                              <span className="pop-lbl">{t('Subir una silla')}</span>
                            </button>
                            <button type="button" className="pop-row" disabled={i === view.players.length - 1} onClick={() => send({ t: 'seat', id: p.id, dir: 1 })}>
                              <span className="pop-glyph" aria-hidden>▶</span>
                              <span className="pop-lbl">{t('Bajar una silla')}</span>
                            </button>
                          </>
                        )}
                        {isHost && !mine && !p.bot && p.connected && (
                          <button
                            type="button"
                            className="pop-row"
                            onClick={() => {
                              close();
                              void askConfirm(t('¿Ceder el anfitrión a {name}? Ya no podrás cambiar los ajustes', { name: p.name }), { icon: '👑', yes: t('Ceder') }).then(
                                (ok) => ok && send({ t: 'host', id: p.id }),
                              );
                            }}
                          >
                            <Icon name="crown" />
                            <span className="pop-lbl">{t('Hacerlo anfitrión')}</span>
                          </button>
                        )}
                        {isHost && !mine && (
                          <button type="button" className="pop-row danger" onClick={() => { close(); send({ t: 'kick', id: p.id }); }}>
                            <Icon name="close" />
                            <span className="pop-lbl">{t('Sacar')}</span>
                          </button>
                        )}
                      </>
                    )}
                  </PopMenu>
                )}
                {bubbles[p.id] && (
                  <span key={bubbles[p.id].id} className="say-bubble">
                    {bubbles[p.id].text}
                  </span>
                )}
                {fx
                  .filter((f) => f.from === p.id)
                  .map((f) => (
                    <span key={f.id} className="emote-bubble">
                      <Emote e={f.emote} />
                    </span>
                  ))}
              </div>
            );
          })}
          {/* las sillas se llenan en orden: solo la siguiente libre añade un bot (así se sienta donde tocaste) */}
          {Array.from({ length: Math.max(0, total - n) }).map((_, i) =>
            isHost && i === 0 ? (
              <button
                key={`free-${i}`}
                type="button"
                className="lobby-seat free"
                style={seatPos(n + i)}
                onClick={() => send({ t: 'addBot', cosmetics: randomBotCosmetics() })}
                title={t('🤖 Añadir bot')}
                aria-label={t('🤖 Añadir bot')}
              >
                <Icon name="plus" />
                <span className="seat-sub">{t('Silla libre')}</span>
              </button>
            ) : (
              <div key={`free-${i}`} className="lobby-seat free" style={seatPos(n + i)}>
                <span className="seat-sub">{t('Silla libre')}</span>
              </div>
            ),
          )}
        </div>
        <div className="lobby-notes muted">
          {view.players.length > 2 && (
            <span>
              {ico(s.randomSeats
                ? t('🎲 Los asientos se sortean en cada ronda')
                : isHost
                  ? t('🪑 Así se sientan en la mesa: muévelos desde ••• en cada silla')
                  : t('🪑 Así se sientan en la mesa, uno al lado del otro'))}
            </span>
          )}
          {queued.length > 0 && <span>{ico(t('👀 Mirando: {names} (entran en la siguiente ronda)', { names: queued.map((x) => x.name).join(', ') }))}</span>}
          {watchers.length > 0 && <span>{ico(t('🍿 Espectadores: {names}', { names: watchers.map((x) => x.name).join(', ') }))}</span>}
          {view.phase === 'lobby' && n < 2 && (
            <span>
              <Rich text={t('Comparte el código **{code}** o añade bots para practicar', { code: view.code })} />
            </span>
          )}
        </div>
      </section>

          <aside className="panel lobby-settings">
{settingsBody}
          </aside>

          {/* en el celular los ajustes no caben al lado de la mesa: un botón con el resumen abre la hoja */}
          <PopMenu
            label={t('⚙️ Ajustes de la sala')}
            icon={
              <span className="ls-sum">
                <span className="ls-txt">
                  <b>{ico(t('⚙️ Ajustes de la sala'))}</b>
                  <small>
                    {s.mode === 'arcade' && (
                      <>
                        {t('Arcade')}
                        {rate > 25 && <> ({rateName(rate)})</>} ·{' '}
                      </>
                    )}
                    {s.maxPlayers} <Icon name="seat" /> · {s.turnSeconds}s <Icon name="waiting" /> · {s.pairs ? s.pairs : t('Auto')} <Icon name="sock" />
                  </small>
                </span>
              </span>
            }
            sheet
            className="lobby-settings-menu"
          >
            {() => <div className="ls-sheet">{settingsBody}</div>}
          </PopMenu>


      {/* estante de abajo: invitar y el botón grande */}
      <div className="lobby-actions">
        <div className="lobby-buttons">
          <InviteFriendsButton code={view.code} />
          {isHost ? (
            <>
              <button className="btn ghost shelf-bot" onClick={() => send({ t: 'addBot', cosmetics: randomBotCosmetics() })} disabled={n >= s.maxPlayers}>
                {ico(t('🤖 Añadir bot'))}
              </button>
              <button className={`btn big ${canStart ? 'pulse' : ''}`} onClick={() => send({ t: 'start' })} disabled={!canStart}>
                {ico(view.phase === 'over' ? t('🔁 Otra ronda') : t('▶ Empezar'))}
              </button>
            </>
          ) : iWatch ? (
            <>
              <span className="muted">{t('Estás de espectador')}</span>
              <button className="btn" onClick={() => send({ t: 'sit' })}>
                {ico(t('🎮 Quiero jugar'))}
              </button>
            </>
          ) : view.spectator ? (
            <span className="muted">{t('Entrarás a jugar en la siguiente ronda')}</span>
          ) : (
            <button className={`btn big ${meReady ? 'ghost' : 'pulse'}`} onClick={() => send({ t: 'lobbyReady', on: !meReady })}>
              {ico(meReady ? t('✋ Ya no estoy listo') : t('✓ ¡Estoy listo!'))}
            </button>
          )}
        </div>
        {note && <p className="lobby-note muted">{note}</p>}
      </div>
    </div>
  );
}

// ======================================================================
/** Silencios (solo para ti) y acciones del anfitrión, compartidos por toda la sala. */
interface RoomPrefs {
  muted: string[];
  chatMuted: boolean;
  setChatMuted: (on: boolean) => void;
  toggleMute: (id: string) => void;
  kick: (id: string) => void;
  giveHost: (id: string) => void;
}
const RoomPrefsCtx = createContext<RoomPrefs | null>(null);
/** Hora del servidor (corrige el desfase del reloj del dispositivo). */
const ServerNowCtx = createContext<() => number>(() => Date.now());

/** Segundos que faltan para poder robar (cuenta atrás al empezar cada turno); 0 = ya se puede. */
/** Celular en vertical: sobra alto y falta ancho (los calcetines para robar se agrandan). */
function useTallPhone() {
  const [tall, setTall] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-aspect-ratio: 3/4) and (max-width: 600px)');
    const on = () => setTall(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return tall;
}

function useStealWait(view: PublicView) {
  const serverNow = useContext(ServerNowCtx);
  const [, setT] = useState(0);
  const at = view.phase === 'turn' && view.step === 'steal' ? view.stealAt : null;
  const left = at ? Math.max(0, Math.ceil((at - (view.pause?.since ?? serverNow())) / 1000)) : 0;
  const waiting = left > 0 && !view.pause;
  useEffect(() => {
    if (!waiting) return;
    const i = setInterval(() => setT((x) => x + 1), 100);
    return () => clearInterval(i);
  }, [waiting, at]);
  return left;
}

/** Elegir el fondo de la sala: «Al azar» o uno de los que ya tienen dibujo. */
function ScenePicker({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (v: string) => void }) {
  const t = useT();
  const opts = [{ key: SCENE_RANDOM, name: 'Al azar' }, ...availableScenes()];
  return (
    <div className="scene-pick" role="radiogroup" aria-label={t('Fondo de la sala')}>
      {opts.map((o) => {
        const random = o.key === SCENE_RANDOM;
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={value === o.key}
            className={`scene-opt ${value === o.key ? 'on' : ''}`}
            disabled={disabled}
            onClick={() => onChange(o.key)}
          >
            {random ? (
              <span className="scene-thumb random" aria-hidden>
                <Icon name="dice" />
              </span>
            ) : (
              <span className="scene-thumb" {...sceneProps(o.key)} aria-hidden />
            )}
            <small>{t(o.name)}</small>
          </button>
        );
      })}
    </div>
  );
}

/** El «3, 2, 1» sobre los calcetines del robado. */
/** Mientras el robado acomoda su mano: en la mesa todavía no hay nada que robar. */
function StealWait({ victim, left, mine }: { victim: PublicPlayer; left: number; mine: boolean }) {
  const t = useT();
  useEffect(() => {
    if (!mine || left > 3) return;
    sfx.tick();
    buzz(20);
  }, [left, mine]);
  const parts = t('**{name}** está organizando sus calcetines', { name: victim.name }).split(/\*\*(.+?)\*\*/g);
  return (
    <div className="steal-wait" role="status">
      <span className="steal-wait-who">
        <Avatar emoji={victim.avatar} frame={victim.cosmetics.frame} size={64} />
        <span className="steal-wait-dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
      </span>
      <p>{parts.map((x, i) => (i % 2 ? <b key={i}>{x}</b> : <span key={i}>{x}</span>))}</p>
      <span className="steal-wait-time">
        <Icon name="timer" /> {left}s
      </span>
    </div>
  );
}

/** Abre la ficha de un jugador de la sala, con «Silenciar» y (si eres anfitrión) «Sacar de la sala». */
function useShowProfile(view: PublicView) {
  const prefs = useContext(RoomPrefsCtx);
  const t = useT();
  return (p: PublicPlayer) => {
    const mine = p.id === view.you;
    const actions: NonNullable<Parameters<typeof openProfile>[0]['roomActions']> = [];
    if (prefs && !mine && !p.bot) {
      const on = prefs.muted.includes(p.id);
      actions.push({ key: 'mute', label: on ? t('🔊 Quitar silencio') : t('🔇 Silenciar'), onClick: () => prefs.toggleMute(p.id) });
    }
    if (prefs && !mine && view.hostId === view.you && !p.left && !p.bot && p.connected) {
      actions.push({
        key: 'host',
        label: t('👑 Hacerlo anfitrión'),
        confirm: t('¿Ceder el anfitrión? Toca otra vez'),
        onClick: () => prefs.giveHost(p.id),
      });
    }
    if (prefs && !mine && view.hostId === view.you && !p.left) {
      const inGame = view.phase === 'prep' || view.phase === 'turn';
      actions.push({
        key: 'kick',
        label: t('🚪 Sacar de la sala'),
        // en plena partida sus calcetines se reparten: mejor confirmarlo
        confirm: inGame ? t('¿Seguro? Sus calcetines se reparten') : t('¿Seguro? Toca otra vez'),
        onClick: () => prefs.kick(p.id),
      });
    }
    openProfile({
      name: p.name,
      avatar: p.avatar,
      frame: p.cosmetics.frame,
      back: p.cosmetics.back,
      peste: p.cosmetics.peste,
      fondo: p.cosmetics.fondo,
      efecto: p.cosmetics.efecto,
      account: p.account,
      bot: p.bot,
      you: mine,
      roomActions: actions,
    });
  };
}

// La mesa de juego

export function GameView({
  view,
  send,
  fx,
  fresh,
  bubbles,
  settings,
  stream,
  holdArrange = false,
}: {
  view: PublicView;
  send: Send;
  fx: { id: number; from: string; emote: string }[];
  fresh: Set<string>;
  bubbles: Record<string, { id: number; text: string }>;
  settings: ReturnType<typeof useSettings>;
  stream: StreamCtl;
  /** Tutorial (sin tiempo): tu Mano sigue abierta hasta que pulsas «Poner en la mesa». */
  holdArrange?: boolean;
}) {
  const hookNow = useContext(ServerNowCtx);
  const t = useT();
  const byId = (id: string | null) => view.players.find((p) => p.id === id);
  const robber = byId(view.robberId);
  const victim = byId(view.victimId);
  const me = byId(view.you);
  const isRobber = view.robberId === view.you;
  const isVictim = view.victimId === view.you;
  const prep = view.phase === 'prep';
  const mustDraw = isRobber && view.step === 'act' && !!view.stolen && !view.stolen.matched && !view.drew && view.pileCount > 0 && !hasPair(view.hand);
  const stealLeft = useStealWait(view);
  const revealing = useReveal(view);
  // dados + revelación: todavía no se acomoda nada
  const holding = useHold(view);
  const tallPhone = useTallPhone();
  // el robado todavía acomoda su mano: sus calcetines no están en la mesa
  const arranging = view.phase === 'turn' && view.step === 'steal' && (stealLeft > 0 || holdArrange);
  // el robado, con sus calcetines ya en la mesa: «Mostrar» los voltea solo para él
  const [tableFaces, setTableFaces] = useState(false);
  useEffect(() => setTableFaces(false), [view.robberId]);
  // abierta: te toca sacar o alguien acaba de sacar (hasta que termina su turno)
  const washerOpen = view.phase === 'turn' && view.step === 'act' && (mustDraw || view.drew);
  const washerState = washerOpen ? 'open' : view.pileCount > 0 ? 'spin' : undefined;
  // modo arcade: ventana para usar tu suavizante (en lugar de robar)
  const arcade = arcadeOn(view);
  const [useItem, setUseItem] = useState(false);
  const canItem = arcade && isRobber && view.phase === 'turn' && view.step === 'steal' && !holding;
  useEffect(() => {
    if (!canItem) setUseItem(false);
  }, [canItem]);

  // seats: empezando por quien está a mi lado
  const seats = useMemo(() => {
    const i = view.players.findIndex((p) => p.id === view.you);
    if (i < 0) return view.players;
    return [...view.players.slice(i + 1), ...view.players.slice(0, i + 1)];
  }, [view.players, view.you]);

  return (
    // mientras robas, el cesto de tu vecino ocupa la mesa (en el celular acostado tapa el tuyo un momento);
    // mientras te roban, tus dorsos se ven grandes y tu cesto se achica un poco
    <div
      className={`table-body solo ${isRobber && view.phase === 'turn' && view.step === 'steal' ? 'robbing' : ''} ${isVictim && view.phase === 'turn' && view.step === 'steal' ? 'robbed' : ''} ${view.phase === 'turn' && view.step === 'steal' ? 'stealing' : ''} ${prep ? 'prep' : ''} ${revealing ? 'revealing' : ''}`}
    >
      <div className="table-main">
        {/* asientos */}
        <div className="seats" style={{ ['--n' as string]: seats.length }}>
          {seats.map((p, i) => (
            <Seat
              key={p.id}
              p={p}
              view={view}
              fx={fx.filter((f) => f.from === p.id)}
              bubble={bubbles[p.id]}
              arc={seats.length <= 2 ? 1 : Math.sin((Math.PI * (i + 0.5)) / seats.length)}
            />
          ))}
        </div>

        {/* centro */}
        <div className="center-zone">
          {prep ? (
            <div className="status-big">
              {ico(t('🔎 ¡Todos buscan sus pares!'))}
              <div className="muted" style={{ fontSize: '0.9rem', fontFamily: 'var(--font-body)' }}>
                {t('Listos: {a}/{b}', { a: view.players.filter((p) => p.ready).length, b: view.players.length })}
              </div>
            </div>
          ) : (
            <div className="status-big" key={`${view.robberId}-${view.step}-${arranging}`}>
              <StatusLine t={t} robber={isRobber ? null : (robber?.name ?? '')} victim={isVictim ? null : (victim?.name ?? '')} stealing={view.step === 'steal'} arranging={arranging && !holding} />
            </div>
          )}

          <div className="play-area">
          {view.phase === 'turn' && view.step === 'steal' && victim && arranging && !holding && (
            <div className="steal-layer">
              <StealWait victim={victim} left={stealLeft} mine={isRobber} />
              {canItem && <ArcadeBar view={view} send={send} arranging onUse={() => setUseItem(true)} />}
            </div>
          )}
          {view.phase === 'turn' && view.step === 'steal' && victim && !arranging && !holding && (
            <div className="steal-layer">
              <div className="backs-slot">
              <CardField
                count={victim.count}
                spots={spotsFor(victim.layout, victim.count, victim.layoutSeed, victim.free)}
                back={victim.cosmetics.back}
                fx={victim.cosmetics.efecto}
                faces={isVictim && tableFaces && !stream.on && view.hand.length === victim.count ? view.hand : null}
                offer={victim.offer}
                aim={view.aim}
                aimLabel={isRobber ? (window.matchMedia('(hover: hover)').matches ? t('🎯 Clic para robar') : t('🎯 Toca otra vez')) : t('🎯 {name} apunta', { name: robber?.name })}
                // quien ofrece ya ve su calcetín marcado: sin letrero (debajo de la carta quedaba tapado)
                offerLabel={isRobber ? t('🎣 {name} te lo ofrece', { name: victim.name }) : isVictim ? undefined : t('🎣 Ofrecido')}
                pickable={isRobber}
                onAim={(i) => isRobber && send({ t: 'aim', index: i })}
                onPick={(i, el) => {
                  if (view.aim === i || window.matchMedia('(hover: hover)').matches) {
                    notePick(el);
                    send({ t: 'steal', index: i });
                  } else send({ t: 'aim', index: i });
                }}
                // el robado toca uno para ofrecerlo (y otra vez para quitarlo)
                onTap={
                  isVictim
                    ? (i) => {
                        sfx.select();
                        buzz(8);
                        send({ t: 'offer', index: i, card: view.hand[i]?.id ?? null });
                      }
                    : undefined
                }
              />
              </div>
              {isVictim ? (
                <div className="hand-tools steal-tools" role="toolbar" aria-label={t('Tu mano')}>
                  <button
                    type="button"
                    className={`tool tool-show ${tableFaces && !stream.on ? 'on' : ''}`}
                    aria-pressed={tableFaces && !stream.on}
                    disabled={stream.on}
                    title={t('Voltear tus calcetines (solo para ti)')}
                    onClick={() => setTableFaces(!tableFaces)}
                  >
                    <Icon name={tableFaces && !stream.on ? 'spectate' : 'hide'} />
                    <span className="tool-lbl">{t('Mostrar')}</span>
                  </button>
                  <button
                    type="button"
                    className="tool tool-shuffle"
                    disabled={victim.count < 2}
                    title={t('Cambia qué calcetín está en cada lugar')}
                    onClick={() => {
                      sfx.select();
                      send({ t: 'shuffle' });
                    }}
                  >
                    <Icon name="shuffle" />
                    <span className="tool-lbl">{t('Barajar')}</span>
                  </button>
                  <span className="steal-tools-hint">{ico(victim.offer === null ? t('🎣 Toca uno para ofrecerlo') : t('🎣 Toca otro para cambiarlo o el mismo para quitarlo'))}</span>
                </div>
              ) : (
              <>
              {canItem && <ArcadeBar view={view} send={send} arranging={false} onUse={() => setUseItem(true)} />}
              <p className="muted steal-shape" style={{ margin: 0, fontSize: '0.82rem', textAlign: 'center' }}>
                {ico(isRobber
                  ? `${t('{name} los puso así: {shape}', { name: victim.name, shape: t(LAYOUT_INFO[victim.layout].label).toLowerCase() })}${window.matchMedia('(hover: hover)').matches ? '' : ` · ${t('Toca para apuntar y otra vez para robar')}`}`
                  : t('{name} los muestra así: {shape}', { name: victim.name, shape: t(LAYOUT_INFO[victim.layout].label).toLowerCase() }))}
              </p>
              </>
              )}
            </div>
          )}

          <div className={`piles ${view.phase === 'turn' && view.step === 'steal' ? 'dim' : ''}`}>
            {/* tendedero: los últimos pares guardados cuelgan de las pinzas */}
            <div className="drawer clothesline" title={t('Últimos pares guardados')}>
              <div className="line-pairs">
                {view.lastPairs.length === 0 && <span className="muted empty">{t('Aún no hay pares')}</span>}
                {view.lastPairs.map((k, i) => (
                  <span key={i} className="hung">
                    <Sock kind={k} size={22} />
                    <Sock kind={k} size={22} />
                  </span>
                ))}
              </div>
              <span className="lbl">{t('Tendedero de pares')}</span>
            </div>
            <button
              type="button"
              className={`washer ${mustDraw ? 'can-draw' : ''} ${view.pileCount === 0 ? 'empty' : ''}`}
              onClick={() => mustDraw && send({ t: 'draw' })}
              aria-label={t('Lavadora: sacar un calcetín')}
            >
              {/* el dibujo lo pone el set de interfaz (sets.css) */}
              {/* llena si quedan calcetines, abierta mientras se saca uno y vacía (puerta cerrada) si no queda nada */}
              <span className="washer-art art-washer" data-state={washerState} aria-hidden />
              <span className="n">{view.pileCount}</span>
              <span className="lbl">{t('Lavadora')}</span>
            </button>
          </div>
          </div>
        </div>

        <MyZone view={view} send={send} fresh={fresh} settings={settings} stream={stream} />
      </div>

      {revealing && <RevealScene view={view} />}
      {arcade && <HookStage view={view} send={send} serverNow={hookNow} />}
      {arcade && <ItemBurst view={view} />}
      {useItem && canItem && <ItemModal view={view} send={send} canUse onClose={() => setUseItem(false)} />}

      {/* te van a robar: tu Mano ocupa la mesa para que la acomodes; al pulsar «Poner en la mesa»
          (o al acabarse el tiempo) tus calcetines salen a la mesa */}
      {isVictim && arranging && me && !holding && (
        <div className="mano-layer">
          <Mano view={view} me={me} send={send} mode="stage" robber={robber} waitLeft={stealLeft} hideFaces={stream.on} />
        </div>
      )}
    </div>
  );
}


/**
 * Tu zona: pista, tu cesto (mano), botones y forma de mostrarlos.
 * También la usa la ventana flotante del modo stream (`popup`); en la pestaña que se
 * transmite (`stream.on`) la mano no se dibuja: solo un aviso.
 */
export function MyZone({
  view,
  send,
  fresh,
  settings,
  stream,
  popup = false,
}: {
  view: PublicView;
  send: Send;
  fresh: Set<string>;
  settings: ReturnType<typeof useSettings>;
  stream?: StreamCtl;
  popup?: boolean;
}) {
  const profile = useProfile();
  const t = useT();
  const hidden = !popup && !!stream?.on;
  const [peek, setPeek] = useState(false); // vista previa: cómo ven tu mano al robarte
  const [selected, setSelected] = useState<string[]>([]);
  // «Ofrecer»: el siguiente toque marca un calcetín para tentar a quien te robe (se puede dejar listo desde antes)
  const [offerMode, setOfferMode] = useState(false);
  const canOffer = (view.phase === 'turn' || view.phase === 'prep') && view.hand.length > 0;
  useEffect(() => {
    if (!canOffer) setOfferMode(false);
  }, [canOffer]);
  const [shaking, setShaking] = useState<Set<string>>(new Set());
  const me = view.players.find((p) => p.id === view.you);
  const byId = (id: string | null) => view.players.find((p) => p.id === id);
  const robber = byId(view.robberId);
  const victim = byId(view.victimId);
  const isRobber = view.robberId === view.you;
  const isVictim = view.victimId === view.you;
  const prep = view.phase === 'prep';
  const canPair = !!me && ((prep && !me.ready) || (isRobber && view.step === 'act'));
  const mustDraw = isRobber && view.step === 'act' && !!view.stolen && !view.stolen.matched && !view.drew && view.pileCount > 0;
  const robberAct = isRobber && view.step === 'act';
  const stealLeft = useStealWait(view);
  const holding = useHold(view);
  // mientras alguien elige qué robar, tu cesto se pliega en un botón: la mesa es para el cesto del robado.
  // Tocarlo lo abre en una ventana encima del juego (la mesa no cambia de tamaño)
  const stealing = view.phase === 'turn' && view.step === 'steal';
  const [basketOpen, setBasketOpen] = useState(false);
  useEffect(() => setBasketOpen(false), [stealing, view.robberId]);
  const arcade = arcadeOn(view);
  const [itemInfo, setItemInfo] = useState(false);
  const folded = stealing && !popup;
  // pares por guardar: con ellos no se puede seguir (ni «¡Listo!», ni lavadora, ni terminar)
  const pending = !!me && ((prep && !me.ready) || robberAct) && hasPair(view.hand);
  const canDraw = mustDraw && !pending;
  // quien robó ya hizo todo: el turno pasa cuando pulsa «¡Listo!» (así ve lo que robó o sacó)
  const canEnd = robberAct && !mustDraw && !pending && view.hand.length > 0;
  const hotPeek = isVictim && view.step === 'steal';
  // cuando te toca (ya puedes robar, o te van a robar) «Mi mano» y «Tu cesto» se cierran solos: si
  // no, tapan la mesa y no te enteras. Si estabas esperando a que el otro acomodara, suena el aviso
  const canSteal = isRobber && stealing && stealLeft === 0 && !holding;
  const waitedSteal = useRef(false);
  if (isRobber && stealing && (stealLeft > 0 || holding)) waitedSteal.current = true;
  useEffect(() => {
    if (!canSteal) return;
    setPeek(false);
    setBasketOpen(false);
    if (waitedSteal.current) sfx.turn();
    waitedSteal.current = false;
  }, [canSteal]);
  useEffect(() => {
    if (hotPeek) setPeek(false);
  }, [hotPeek]);
  const skin = equippedKey(profile, 'peste');
  const myBack = equippedKey(profile, 'back');
  const nextRobber = robber ? nextActive(view.players, robber.id, (-view.dir) as 1 | -1) : null;

  useEffect(() => setSelected([]), [view.phase, view.robberId, view.step]);
  useEffect(() => {
    setSelected((s) => s.filter((id) => view.hand.some((c) => c.id === id)));
  }, [view.hand]);
  // si ya no puedes juntar (pulsaste «Listo», terminó tu turno…) no queda nada marcado
  useEffect(() => {
    if (!canPair) setSelected([]);
  }, [canPair]);
  // tocar fuera de tus calcetines o pulsar Esc suelta el que tenías marcado
  const hasSel = selected.length > 0;
  useEffect(() => {
    if (!hasSel) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('.hand [data-id]')) setSelected([]);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setSelected([]);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [hasSel]);

  // «Auto»: cuando puedes juntar, guarda tus pares uno a uno (con una pausa para que se vea)
  const autoKey = useRef<string | null>(null);
  useEffect(() => {
    if (!settings.autoPairs || !canPair || hidden) return;
    const seen = new Map<string, Card>();
    let pair: [Card, Card] | null = null;
    for (const c of view.hand) {
      if (c.kind === PESTE_ID) continue;
      const twin = seen.get(c.kind);
      if (twin) {
        pair = [twin, c];
        break;
      }
      seen.set(c.kind, c);
    }
    if (!pair) return;
    const [a, b] = pair;
    const key = `${a.id}+${b.id}`;
    if (autoKey.current === key) return; // ya se pidió: si el servidor lo rechaza no se insiste
    const timer = setTimeout(() => {
      autoKey.current = key;
      flyPair(a.id, b.id);
      send({ t: 'pair', a: a.id, b: b.id });
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.autoPairs, canPair, view.hand, hidden]);

  const selKind = selected.length === 1 ? view.hand.find((c) => c.id === selected[0])?.kind : undefined;
  const twinKind = settings.pairHelp && canPair && selKind && selKind !== PESTE_ID ? selKind : null;


  const shake = (ids: string[]) => {
    setShaking(new Set(ids));
    setTimeout(() => setShaking(new Set()), 400);
  };

  const tapCard = (c: Card) => {
    if ((isVictim && view.step === 'steal') || offerMode) {
      const idx = view.hand.findIndex((x) => x.id === c.id);
      sfx.select();
      buzz(8);
      setOfferMode(false);
      // va con el id de la carta: si justo te roban, no se marca otra por error. Tocar otra vez el ofrecido lo retira
      send({ t: 'offer', index: idx, card: c.id });
      return;
    }
    if (!canPair) {
      shake([c.id]);
      return;
    }
    if (selected.includes(c.id)) {
      sfx.select();
      return setSelected(selected.filter((x) => x !== c.id));
    }
    if (selected.length === 0) {
      sfx.select();
      buzz(8);
      return setSelected([c.id]);
    }
    const a = view.hand.find((x) => x.id === selected[0]);
    if (!a) return setSelected([c.id]);
    if (a.kind !== c.kind || c.kind === PESTE_ID) {
      sfx.nope();
      shake([a.id, c.id]);
      setSelected([]);
      return;
    }
    flyPair(a.id, c.id);
    send({ t: 'pair', a: a.id, b: c.id });
    setSelected([]);
  };

  // ---------- texto de ayuda ----------
  let hint: { em: string; text: React.ReactNode; tone?: 'go' | 'alert' } = { em: '🧦', text: '' };
  // lo mismo en texto plano: es lo que lee el narrador
  let spoken = '';
  const S = (s: string) => (spoken = s);
  const R = (k: string, v?: Record<string, string | number | null | undefined>) => <Rich text={S(t(k, v))} />;
  const iWatch = !!view.spectators.find((x) => x.id === view.you)?.watching;
  if (iWatch) hint = { em: '🍿', text: S(t('Estás de espectador. Si quieres jugar, entrarás en la siguiente ronda')) };
  else if (view.spectator) hint = { em: '👀', text: S(t('Estás mirando esta ronda. Entrarás en la siguiente')) };
  else if (me?.out) hint = { em: '🎉', text: S(t('¡Saliste en el puesto #{n}! Mira cómo termina y chatea con los demás', { n: me.place })) };
  // al ofrecer, la indicación va en la misma línea de ayuda: no aparece nada debajo que mueva el cesto
  // dados y revelación: todavía no se acomoda ni se roba nada
  else if (holding && view.phase === 'turn') hint = { em: '🎲', text: S(t('Mira quién empieza y a quién le roba')) };
  else if (offerMode) hint = { em: '🎣', tone: 'go', text: S(t('Toca el calcetín que quieres ofrecer')) };
  else if (prep && me?.ready) hint = { em: '⏳', text: S(t('Listo. Esperando a que los demás terminen de buscar pares…')) };
  else if (prep)
    hint = { em: '🔎', tone: 'go', text: R('Toca **dos calcetines iguales** para colgarlos en el tendedero. La Peste 🪰 no se cuelga. Cuando acabes, pulsa **¡Listo!**') };
  else if (robberAct && pending) hint = { em: '🧦', tone: 'go', text: R('¡Tienes pareja! Toca los **dos calcetines iguales** para guardarlos antes de seguir') };
  else if (view.step === 'hook' && view.hook) {
    const tg = view.players.find((p) => p.id === view.hook!.target);
    hint =
      view.hook.by === view.you
        ? { em: '🪝', tone: 'go', text: R('Elige qué calcetín llevarte del cesto de **{name}**', { name: tg?.name }) }
        : view.hook.target === view.you
          ? { em: '🪝', tone: 'alert', text: R('**{name}** te lanzó el Gancho: está eligiendo cuál llevarse', { name: robber?.name }) }
          : { em: '🪝', text: R('**{a}** lanzó el Gancho a **{b}**', { a: robber?.name, b: tg?.name }) };
  } else if (isRobber && view.step === 'steal' && stealLeft > 0)
    hint = { em: '⏳', text: R('**{name}** está organizando sus calcetines. Cuando los ponga en la mesa podrás robarle uno', { name: victim?.name }) };
  else if (isRobber && view.step === 'steal' && arcade && me?.item && !me.item.fresh)
    hint = { em: '🧴', tone: 'go', text: R('¡Tu turno! Roba un calcetín a **{name}** o usa tu suavizante', { name: victim?.name }) };
  else if (isRobber && view.step === 'steal' && arcade && !me?.item && victim?.item && !victim.item.fresh)
    hint = { em: '🧴', tone: 'go', text: R('¡Tu turno! Roba un calcetín a **{name}** o su suavizante', { name: victim?.name }) };
  else if (isRobber && view.step === 'steal') hint = { em: '🫳', tone: 'go', text: R('¡Tu turno! Elige un calcetín del cesto de **{name}**', { name: victim?.name }) };
  else if (isRobber && mustDraw)
    hint = { em: '🫧', tone: 'go', text: R('El calcetín **¡Nuevo!** no tiene pareja en tu cesto: saca uno de la **lavadora**') };
  else if (isRobber)
    hint = { em: '✅', tone: 'go', text: R('Mira lo que te tocó. Pulsa **¡Listo!** para pasar el turno y acomodar tus calcetines para **{name}**', { name: nextRobber?.name }) };
  else if (isVictim && view.step === 'steal' && stealLeft > 0)
    hint = { em: '🖐', tone: 'go', text: R('Acomoda tus calcetines y pulsa **Poner en la mesa**') };
  else if (isVictim && view.step === 'steal')
    hint = {
      em: '😬',
      tone: 'alert',
      text: R('**{name}** está eligiendo qué calcetín robarte', { name: robber?.name }),
    };
  else if (!isRobber && !isVictim && view.step === 'steal' && stealLeft > 0)
    hint = { em: '☕', text: S(t('{name} está organizando sus calcetines', { name: victim?.name })) };
  else if (isVictim && nextRobber?.id !== view.you) hint = { em: '😬', text: R('**{name}** te robó un calcetín. Espera tu turno', { name: robber?.name }) };
  else if (nextRobber?.id === view.you) hint = { em: '👀', text: R('Prepárate: cuando {name} termine, **te toca robarle a {name}**', { name: robber?.name }) };
  else hint = { em: '☕', text: S(t('{a} le roba a {b}. Espera tu turno', { a: robber?.name, b: victim?.name })) };

  // quien mira no tiene ayuda que leer: el narrador le cuenta la jugada
  if (view.spectator) {
    if (view.phase === 'turn' && robber && victim) spoken = t('{a} le roba a {b}', { a: robber.name, b: victim.name });
    else if (prep) spoken = t('🔎 ¡Todos buscan sus pares!').replace(/^\S+\s/u, '');
  }

  // narrador: lee la ayuda cada vez que cambia (un instante después, por si cambia dos veces seguidas)
  const myTurnNow = isRobber && view.step === 'steal';
  useEffect(() => {
    if (popup || !settings.voice || !spoken) return;
    const id = setTimeout(() => say(spoken, { urgent: myTurnNow }), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spoken, settings.voice, popup]);

  // tu cesto (en el estante o, mientras alguien roba, en la ventana flotante)
  const handEl = me ? (
            <Hand
              cards={view.hand}
              skin={skin}
              back={myBack}
              cover={settings.cover}
              selected={selected}
              fresh={fresh}
              shaking={shaking}
              targetIndex={isVictim && view.step === 'steal' ? view.aim : null}
              offerIndex={me.offer}
              twinKind={twinKind}
              targetLabel={t('👀 {name} apunta aquí', { name: robber?.name })}
              offering={(isVictim && view.step === 'steal') || offerMode}
              canSelect={canPair}
              onTap={tapCard}
              // si te están robando, tus calcetines ya están en la mesa: cambiarlos de lugar dejaría poner
              // La Peste justo donde apunta el ladrón
              onReorder={isVictim && stealing && stealLeft === 0 ? undefined : (order) => send({ t: 'reorder', order })}
            />
  ) : null;

  return (
    <>
        {!view.spectator && me && (
          <div className={`my-area ${folded ? 'folded' : ''}`}>
            <div className={`hint ${hint.tone ?? ''}`}>
              <span className="em">{ico(hint.em)}</span>
              <span>{hint.text}</span>
            </div>
            {folded ? (
              <button type="button" className="fold-basket" onClick={() => setBasketOpen(true)} title={t('Ver tu cesto')}>
                <span className="fold-backs" aria-hidden>
                  {Array.from({ length: Math.min(5, me.count) }, (_, i) => (
                    <CardBack key={i} back={myBack} style={{ ['--i' as string]: i - (Math.min(5, me.count) - 1) / 2 }} />
                  ))}
                </span>
                <span className="fold-lbl">
                  <Icon name="basket" /> {t('Tu cesto')} <b>{me.count}</b>
                </span>
                {arcade && me.item && <SeatItem p={me} />}
              </button>
            ) : hidden ? (
              <BlindHand
                count={me.count}
                back={myBack}
                targetIndex={isVictim && view.step === 'steal' ? view.aim : null}
                offerIndex={me.offer}
                targetLabel={t('👀 {name} apunta aquí', { name: robber?.name })}
                onTap={stream!.open}
              />
            ) : (
              handEl
            )}
            {/* estante: herramientas del cesto (siempre a la vista, con su nombre) y la acción del
                momento, siempre en el mismo sitio: al cambiar no se mueve nada */}
            {!folded && (
            <div className="actions">
              <div className="hand-tools" role="toolbar" aria-label={t('Tu cesto')}>
                <button
                  type="button"
                  className={`tool tool-hide ${settings.cover || hidden ? 'on' : ''}`}
                  aria-pressed={settings.cover || hidden}
                  disabled={me.count === 0}
                  title={t('Tapa tus calcetines: se ven al pasar el ratón o al mantenerlos pulsados')}
                  onClick={() => (hidden ? stream!.open() : setSettings({ cover: !settings.cover }))}
                >
                  <Icon name="hide" />
                  <span className="tool-lbl">{t('Esconder')}</span>
                </button>
                {!prep && (
                <button
                  type="button"
                  className={`tool tool-peek ${hotPeek ? 'hot' : ''}`}
                  disabled={me.count === 0}
                  title={t('Acomoda tus calcetines tal como los verá quien te robe: forma, lugares, giro, barajar y ofrecer')}
                  onClick={() => setPeek(true)}
                >
                  <Icon name="spectate" />
                  <span className="tool-lbl">{t('Mi mano')}</span>
                </button>
                )}
                <button
                  type="button"
                  className={`tool tool-auto ${settings.autoPairs ? 'on' : ''}`}
                  aria-pressed={settings.autoPairs}
                  disabled={me.count < 2}
                  title={t('Guarda tus pares solo cuando puedes juntar')}
                  onClick={() => setSettings({ autoPairs: !settings.autoPairs })}
                >
                  <Icon name="basket" />
                  <span className="tool-lbl">{t('Auto')}</span>
                </button>
                {arcade && <ItemSlot me={me} onOpen={() => setItemInfo(true)} />}
              </div>
              <div className="main-act">
                {prep && !me.ready ? (
                  <button className={`btn big ${pending ? 'ghost' : ''}`} aria-disabled={pending} onClick={() => send({ t: 'ready' })}>
                    {ico(t('✓ ¡Listo!'))}
                  </button>
                ) : robberAct && canDraw ? (
                  <button className="btn lav pulse" onClick={() => send({ t: 'draw' })}>
                    {ico(t('🫧 Sacar de la lavadora'))}
                  </button>
                ) : canEnd ? (
                  <button
                    className="btn big pulse"
                    onClick={() => {
                      sfx.select();
                      send({ t: 'end' });
                    }}
                  >
                    {ico(t('✓ ¡Listo!'))}
                  </button>
                ) : null}
              </div>
            </div>
            )}
            {peek && <HandPreview view={view} me={me} send={send} onClose={() => setPeek(false)} />}
            {itemInfo && <ItemModal view={view} send={send} canUse={false} onClose={() => setItemInfo(false)} />}
            {folded && basketOpen && (
              <BasketModal count={me.count} cover={hidden ? undefined : settings.cover} onCover={() => setSettings({ cover: !settings.cover })} onClose={() => setBasketOpen(false)}>
                {hidden ? <p className="muted">{t('Tus calcetines están escondidos en esta pestaña')}</p> : handEl}
              </BasketModal>
            )}
          </div>
        )}
        {view.spectator && (
          <div className="my-area">
            <div className="hint">
              <span className="em">{ico(hint.em)}</span>
              <span>{hint.text}</span>
            </div>
            {iWatch && (
              <div className="actions">
                <button className="btn small" onClick={() => send({ t: 'sit' })}>
                  {ico(t('🎮 Quiero jugar'))}
                </button>
              </div>
            )}
          </div>
        )}
    </>
  );
}

/** «Tú robas a Ana», «Ana roba a ti»… con cada caso traducido. */
function StatusLine({ t, robber, victim, stealing, arranging = false }: { t: T; robber: string | null; victim: string | null; stealing: boolean; arranging?: boolean }) {
  // robber/victim null = eres tú
  const key = arranging
    ? victim === null
      ? 'Acomoda tus calcetines'
      : '**{b}** está organizando sus calcetines'
    : robber === null
      ? stealing
        ? 'Tú robas a **{b}**'
        : 'Tú robaste a **{b}**'
      : victim === null
        ? stealing
          ? '**{a}** te roba a ti'
          : '**{a}** te robó'
        : stealing
          ? '**{a}** roba a **{b}**'
          : '**{a}** robó a **{b}**';
  const parts = t(key, { a: robber ?? '', b: victim ?? '' }).split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((x, i) =>
        i % 2 ? (
          <span key={i} className="who">
            {x}
          </span>
        ) : (
          <span key={i}>{x}</span>
        ),
      )}
    </>
  );
}

/** Punto rojo sobre la foto de quien está grabando una nota de voz. */
function RecDot({ id, me }: { id: string; me: boolean }) {
  const t = useT();
  if (!useRecording(id, me)) return null;
  return <span className="rec-dot" role="img" aria-label={t('Grabando nota de voz')} title={t('Grabando nota de voz')} />;
}

function Seat({
  p,
  view,
  fx,
  bubble,
  arc = 1,
}: {
  p: PublicPlayer;
  view: PublicView;
  fx: { id: number; emote: string }[];
  bubble?: { id: number; text: string };
  /** 0–1: altura en el arco alrededor de la mesa (en computador) */
  arc?: number;
}) {
  const t = useT();
  const showProfile = useShowProfile(view);
  const isR = view.robberId === p.id;
  const isV = view.victimId === p.id;
  // preparación: cada quien busca sus pares; de los demás se ve su cara, cuántos calcetines le quedan
  // y si ya terminó
  if (view.phase === 'prep') {
    return (
      <button
        type="button"
        className={`seat compact ${p.ready ? 'ready' : ''} ${p.id === view.you ? 'me' : ''}`}
        title={`${p.ready ? t('{name}: listo', { name: p.name }) : p.name} · ${t('{n} calcetines', { n: p.count })}`}
        onClick={() => showProfile(p)}
      >
        <span className="av-wrap">
          <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={40} />
          <span className="n" aria-label={t('{n} calcetines', { n: p.count })}>
            {p.count}
          </span>
          {p.ready && (
            <span className="ok" aria-label={t('Listo')}>
              <Icon name="check" />
            </span>
          )}
        </span>
        {bubble && (
          <span key={bubble.id} className="say-bubble">
            {bubble.text}
          </span>
        )}
        {fx.map((f) => (
          <span key={f.id} className="emote-bubble">
            <Emote e={f.emote} />
          </span>
        ))}
      </button>
    );
  }
  const cls = ['seat', isR ? 'robber' : '', isV ? 'victim' : '', p.out ? 'out' : '', p.id === view.you ? 'me' : ''].join(' ');
  return (
    <div
      className={cls}
      style={{ ['--arc' as string]: arc.toFixed(3) }}
      role="button"
      tabIndex={0}
      title={t('Ver perfil de {name}', { name: p.name })}
      onClick={() => showProfile(p)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), showProfile(p))}
    >
      {view.phase === 'turn' && isR && <span className="role">{ico(t('🫳 Roba'))}</span>}
      {view.phase === 'turn' && isV && <span className="role">{ico(t('😬 Le roban'))}</span>}
      <span className="av-wrap">
        <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={44} />
        <RecDot id={p.id} me={p.id === view.you} />
        <SeatItem p={p} />
      </span>
      <span className="name">
        {/* en la cuadrícula del celular sobra el «Bot » y el «(tú)»: se ocultan para que quepa el nombre */}
        {p.bot && p.name.startsWith('Bot ') ? (
          <>
            <span className="bot-pre">Bot </span>
            {p.name.slice(4)}
          </>
        ) : (
          p.name
        )}
        {p.id === view.you && <span className="you-tag"> {t('(tú)')}</span>}
      </span>
      {p.left ? (
        <span className="tag coral">{t('se fue')}</span>
      ) : p.out ? (
        <span className="tag mint">{t('Salió #{n}', { n: p.place })}</span>
      ) : (
        <>
          <div className="mini-fan">
            {Array.from({ length: Math.min(p.count, 9) }).map((_, i) => (
              <span key={i} className={`mini back-${backKey(p.cosmetics.back)}`} style={backStyle(p.cosmetics.back)} />
            ))}
          </div>
          <span className="count" title={t('{n} 🧦 · {p} pares', { n: p.count, p: p.pairs })}>
            <span className="count-long">{ico(t('{n} 🧦 · {p} pares', { n: p.count, p: p.pairs }))}</span>
            <span className="count-short">
              {p.count}<Icon name="sock" /> · {p.pairs}✓
            </span>
          </span>
        </>
      )}
      {!p.connected && !p.bot && !p.left && <span className="tag coral">{t('ausente')}</span>}
      {p.auto && p.connected && <span className="tag">{t('auto')}</span>}
      {bubble && (
        <span key={bubble.id} className="say-bubble">
          {bubble.text}
        </span>
      )}
      {fx.map((f) => (
        <span key={f.id} className="emote-bubble">
          <Emote e={f.emote} />
        </span>
      ))}
    </div>
  );
}

/** ¿Estamos en la revelación? (los últimos REVEAL_MS de la espera del inicio de los turnos) */
function useReveal(view: PublicView) {
  return useHold(view, REVEAL_MS);
}

/** ¿Sigue la espera del inicio de los turnos (los dados, si hubo empate, y la revelación)? Con `last`,
 *  solo sus últimos `last` ms. */
function useHold(view: PublicView, last = Infinity) {
  const serverNow = useContext(ServerNowCtx);
  const until = view.holdUntil ?? null;
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!until) return setOn(false);
    const from = until - last;
    const tick = () => {
      const n = serverNow();
      setOn(n >= from && n < until);
    };
    tick();
    const a = setTimeout(tick, Math.max(0, from - serverNow()) + 20);
    const b = setTimeout(tick, Math.max(0, until - serverNow()) + 20);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [until, serverNow, last]);
  return on;
}

/** REVELACIÓN: al empezar los turnos, cuántos calcetines tiene cada uno, quién empieza (el que menos
 *  tiene) y a quién le roba (su vecino con más). Solo se mira: dura unos segundos. */
function RevealScene({ view }: { view: PublicView }) {
  const t = useT();
  const players = view.players.filter((p) => !p.left && !p.out);
  const robber = view.players.find((p) => p.id === view.robberId);
  const victim = view.players.find((p) => p.id === view.victimId);
  if (!robber || !victim) return null;
  const min = Math.min(...players.map((p) => p.count));
  const me = view.you;
  return (
    <div className="reveal-layer" role="status">
      <div className="reveal">
        <h2>{t('¿Quién empieza?')}</h2>
        <div className="reveal-counts">
          {players.map((p, i) => (
            <div key={p.id} className={`reveal-p ${p.id === robber.id ? 'starter' : ''} ${p.id === victim.id ? 'target' : ''}`} style={{ ['--i' as string]: i }}>
              <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={44} />
              <span className="reveal-n">{p.count}</span>
              <small>{p.id === me ? t('Tú') : p.name}</small>
            </div>
          ))}
        </div>
        <div className="reveal-line">
          <span className="reveal-who">
            <Avatar emoji={robber.avatar} frame={robber.cosmetics.frame} size={56} />
            <b>{robber.id === me ? t('Tú') : robber.name}</b>
          </span>
          <span className="reveal-arrow" aria-hidden>
            <Icon name="steal" />
            <i />
          </span>
          <span className="reveal-who">
            <Avatar emoji={victim.avatar} frame={victim.cosmetics.frame} size={56} />
            <b>{victim.id === me ? t('Tú') : victim.name}</b>
          </span>
        </div>
        <p className="reveal-why">
          {robber.count === min && players.filter((p) => p.count === min).length === 1
            ? t('Empieza quien tiene menos calcetines y le roba a su vecino con más')
            : t('Hubo empate: los dados decidieron')}
        </p>
      </div>
    </div>
  );
}

/** «Cómo me ven»: la Mano abierta a mano, para dejarla lista antes de que te roben. */
function HandPreview({ view, me, send, onClose }: { view: PublicView; me: PublicPlayer; send: Send; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="modal-backdrop mano-backdrop" onClick={onClose}>
      <div className="modal panel mano-modal-box" role="dialog" onClick={(e) => e.stopPropagation()}>
        <Mano view={view} me={me} send={send} mode="modal" onClose={onClose} />
      </div>
    </div>
  );
}

/** «Tu cesto» mientras alguien roba: una ventana encima del juego (la mesa no se mueve). */
function BasketModal({
  count,
  cover,
  onCover,
  onClose,
  children,
}: {
  count: number;
  /** Tus calcetines tapados (el «Esconder» del estante, que mientras roban no está a la vista). */
  cover?: boolean;
  onCover: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const t = useT();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="modal-backdrop basket-backdrop" onClick={onClose}>
      <div className="modal panel basket-modal-box" role="dialog" aria-label={t('Tu cesto')} onClick={(e) => e.stopPropagation()}>
        <header className="basket-head">
          <h2>
            <Icon name="basket" /> {t('Tu cesto')} <b>{count}</b>
          </h2>
          {cover !== undefined && (
            <div className="hand-tools basket-tools">
            <button
              type="button"
              className={`tool basket-cover ${cover ? 'on' : ''}`}
              aria-pressed={cover}
              disabled={count === 0}
              title={cover ? t('Destapar tus calcetines') : t('Tapa tus calcetines: se ven al pasar el ratón o al mantenerlos pulsados')}
              onClick={() => {
                sfx.select();
                onCover();
              }}
            >
              <Icon name={cover ? 'spectate' : 'hide'} />
              <span className="tool-lbl">{cover ? t('Mostrar') : t('Esconder')}</span>
            </button>
            </div>
          )}
          <button type="button" className="modal-x" onClick={onClose} aria-label={t('Cerrar')}>
            <Icon name="close" />
          </button>
        </header>
        <div className="my-area basket-hand">{children}</div>
      </div>
    </div>
  );
}

function LayoutPicker({ me, hot, send }: { me: PublicPlayer; hot: boolean; send: Send }) {
  const t = useT();
  return (
    <div className={`lay-picker ${hot ? "hot" : ""}`}>
      <span className="lbl">{hot ? t('¡Te están robando! ¿Cómo muestras tus calcetines?') : t('Cómo mostrarás tus calcetines cuando te roben:')}</span>
      <div className="lay-grid">
        {LAYOUTS.map((l) => (
          <button
            key={l}
            type="button"
            className={me.layout === l ? 'on' : ''}
            aria-pressed={me.layout === l}
            onClick={() => {
              setSettings({ layout: l });
              sfx.select();
              send({ t: 'layout', layout: l });
            }}
            title={l === 'desorden' ? t('Tócalo otra vez para revolver') : l === 'libre' ? t('Colócalos tú mismo arrastrándolos aquí arriba') : undefined}
          >
            <span className="lay-ico"><Icon name={`lay-${l}`} /></span>
            <span>{t(LAYOUT_INFO[l].label)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Botón flotante de reacciones (junto al del chat): siempre a mano, en cualquier pantalla. */
function ReactionDock({ send, withChat }: { send: Send; withChat: boolean }) {
  const profile = useProfile();
  const t = useT();
  const [open, setOpen] = useState(false);
  // el servidor acepta una reacción cada 1,2 s: mientras tanto el panel se ve en pausa
  const [cool, setCool] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const react = (e: string) => {
    if (cool) return;
    send({ t: 'emote', emote: e });
    setCool(true);
    setTimeout(() => setCool(false), 1250);
  };
  // primero tus favoritas (las marcas en la tienda › Armario); luego el resto
  const favs = favEmotes(profile);
  const rest = myEmotes(profile).filter((e) => !favs.includes(e));

  // el panel nunca se sale de la pantalla: el botón cambia de sitio según la pantalla (al lado
  // del chat, en columna, en el estante…), así que se corre lo que haga falta al abrirse
  useLayoutEffect(() => {
    const el = pop.current;
    if (!open || !el) return;
    const fit = () => {
      el.style.translate = '';
      // medido sin la animación de entrada (escala desde el centro)
      const r = el.getBoundingClientRect();
      const cx = (r.left + r.right) / 2;
      const left = cx - el.offsetWidth / 2;
      const right = cx + el.offsetWidth / 2;
      const m = 8;
      const dx = right > innerWidth - m ? innerWidth - m - right : left < m ? m - left : 0;
      if (dx) el.style.translate = `${Math.round(dx)}px 0`;
    };
    fit();
    // al girar el celular o cambiar el tamaño de la ventana se vuelve a colocar
    const ro = new ResizeObserver(fit);
    ro.observe(document.documentElement);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [open]);

  // se cierra al tocar fuera o con Esc; mientras está abierto se pueden mandar varias
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={box} className={`react-dock ${withChat ? '' : 'solo'}`}>
      {open && (
        <div ref={pop} className={`react-pop ${cool ? 'cool' : ''}`} role="menu" aria-label={t('Reacciones')}>
          {[...favs, ...rest].map((e, i) => (
            <button
              key={e}
              type="button"
              role="menuitem"
              className={i < favs.length ? 'fav' : undefined}
              aria-disabled={cool}
              onClick={() => react(e)}
              aria-label={t('Reacción {e}', { e })}
            >
              <Emote e={e} />
            </button>
          ))}
        </div>
      )}
      <button type="button" className={`react-fab ${open ? 'on' : ''}`} aria-expanded={open} aria-label={t('Reacciones')} onClick={() => setOpen((o) => !o)}>
        {open ? <Icon name="close" /> : <Emote e="😂" />}
      </button>
    </div>
  );
}

// ======================================================================
// Radio (presiona y habla)

function RadioDock({
  code,
  view,
  send,
  muted,
  withChat,
  onDenied,
  onBusy,
}: {
  code: string;
  view: PublicView;
  send: Send;
  muted: string[];
  withChat: boolean;
  onDenied: () => void;
  onBusy: () => void;
}) {
  const t = useT();
  const on = !!view.settings.radio;
  const iPlay = view.players.some((p) => p.id === view.you && !p.left);
  // escuchar o no: solo para ti y solo en esta sala
  const offKey = `pp_radio_off_${code}`;
  const [deaf, setDeaf] = useState(false);
  useEffect(() => setDeaf(sessionStorage.getItem(offKey) === '1'), [offKey]);
  const toggleDeaf = () => {
    const v = !deaf;
    setDeaf(v);
    sessionStorage.setItem(offKey, v ? '1' : '0');
  };

  useEffect(() => {
    setRadioFilter((from) => on && !deaf && !muted.includes(from));
    if (!on || deaf) hushRadio();
  }, [on, deaf, muted]);
  useEffect(() => () => hushRadio(), []);

  const { state, startedAt, start, stop } = useRadioRecorder(send, onDenied, onBusy);
  const busy = useAirBusy() && state === 'idle';
  const canTalk = on && iPlay && radioSupported();
  useEffect(() => {
    if (!canTalk) stop();
  }, [canTalk, stop]);

  // en el computador: mantener la barra espaciadora (si no estás escribiendo)
  useEffect(() => {
    if (!canTalk) return;
    const typing = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    };
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || typing(e)) return;
      e.preventDefault();
      void start();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typing(e)) return;
      e.preventDefault();
      stop();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', stop);
    };
  }, [canTalk, start, stop]);

  // segundos que quedan mientras grabas
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (state !== 'rec') return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [state]);
  const left = state === 'rec' ? Math.max(0, Math.ceil((10_000 - (now - startedAt)) / 1000)) : 0;

  const airId = useOnAir();
  const who = airId ? [...view.players, ...view.spectators].find((p) => p.id === airId) : null;

  if (!on) return null;
  const label =
    state === 'rec'
      ? t('Suelta para enviar')
      : state === 'asking'
        ? t('Abriendo el micrófono…')
        : busy
          ? t('Espera a que termine la nota de voz')
          : t('Mantén pulsado para hablar');
  return (
    <>
      {who && (
        <div className="radio-air" role="status">
          <span className="radio-bars" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <Icon name="narrator" /> {who.avatar} <b>{who.name}</b>
        </div>
      )}
      <div className={`radio-dock ${withChat ? '' : 'solo'}`}>
        <button
          type="button"
          className={`radio-ear ${deaf ? 'off' : ''}`}
          onClick={toggleDeaf}
          title={deaf ? t('Escuchar la radio') : t('Silenciar la radio')}
          aria-label={deaf ? t('Escuchar la radio') : t('Silenciar la radio')}
          aria-pressed={deaf}
        >
          {ico(deaf ? '🔇' : '📻')}
        </button>
        {canTalk && (
          <button
            type="button"
            className={`radio-fab ${state} ${busy ? 'busy' : ''}`}
            aria-disabled={busy}
            title={label}
            aria-label={label}
            onPointerDown={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
              void start();
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
            onContextMenu={(e) => e.preventDefault()}
          >
            {state === 'rec' ? <span className="radio-left">{left}</span> : <Icon name={busy ? 'waiting' : 'mic'} />}
          </button>
        )}
      </div>
    </>
  );
}

// ======================================================================

function eventText(e: GameEvent, name: (id: string) => string, t: T): string | null {
  switch (e.type) {
    case 'start':
      return t('Nueva ronda: {hand} calcetines cada uno, {pile} en la lavadora', { hand: e.hand, pile: e.pile });
    case 'dice':
      return `🎲 ${e.rolls.map((r) => `${name(r.id)} ${r.value}`).join(', ')}${e.winner ? ` → ${name(e.winner)}` : ` ${t('(empate, otra vez)')}`}`;
    case 'turn':
      return t('{a} le roba a {b}', { a: name(e.robber), b: name(e.victim) });
    case 'pair':
      return t(e.auto ? '{name} guardó un par de {sock} (automático)' : '{name} guardó un par de {sock}', { name: name(e.by), sock: t(sockName(e.kind)) });
    case 'draw':
      return t('{name} sacó un calcetín de la lavadora', { name: name(e.by) });
    case 'out':
      return t('🎉 {name} salió en el puesto #{n}', { name: name(e.id), n: e.place });
    case 'skip':
      return t('{name} pierde su turno de robar', { name: name(e.id) });
    case 'timeout':
      return t('⏰ Se acabó el tiempo de {name}', { name: name(e.id) });
    case 'leave':
      return t('🚪 {name} se fue', { name: e.name });
    case 'over':
      return e.loser ? t('🪰 {name} se quedó con La Peste', { name: name(e.loser) }) : t('Fin de la ronda');
    case 'pause':
      return t('⏸️ {name} pausó el juego', { name: name(e.by) });
    case 'resume':
      return e.auto ? t('▶️ Se acabó la pausa: ¡a jugar!') : t('▶️ Se reanuda el juego');
    case 'abort':
      return t('🛑 {name} terminó la partida', { name: name(e.by) });
    default:
      return null;
  }
}

function Chat({ chat, send, view, autoFocus = false, onClose }: { chat: ChatMsg[]; send: Send; view: PublicView; autoFocus?: boolean; onClose?: () => void }) {
  const [tab, setTab] = useState<'chat' | 'log'>('chat');
  const [text, setText] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const t = useT();
  const prefs = useContext(RoomPrefsCtx);
  const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? t('Alguien');
  // Solo con teclado físico: en el celular, enfocar abre el teclado y hace saltar la página.
  useEffect(() => {
    if (autoFocus && window.matchMedia('(hover: hover) and (pointer: fine)').matches) input.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [chat.length, tab, view.events.length]);
  return (
    <div className="panel chat">
      <div className="tabs">
        <button className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>
          {ico(t('💬 Chat'))}
        </button>
        <button className={tab === 'log' ? 'on' : ''} onClick={() => setTab('log')}>
          {ico(t('📜 Jugadas'))}
        </button>
        {prefs && (
          <button
            type="button"
            className={`chat-mute ${prefs.chatMuted ? 'on' : ''}`}
            aria-pressed={prefs.chatMuted}
            title={prefs.chatMuted ? t('Volver a ver los mensajes de los demás') : t('Silenciar todo el chat (solo para ti)')}
            onClick={() => prefs.setChatMuted(!prefs.chatMuted)}
          >
            {ico(prefs.chatMuted ? '🔇' : '🔔')}
          </button>
        )}
        {onClose && (
          <button type="button" className="chat-close" onClick={onClose} aria-label={t('Cerrar')}>
            <Icon name="close" />
          </button>
        )}
      </div>
      {prefs?.chatMuted && tab === 'chat' && <p className="chat-muted-note">{ico(t('🔇 Chat silenciado: solo ves tus mensajes y los avisos'))}</p>}
      <div className="msgs" ref={box}>
        {tab === 'chat'
          ? chat.map((m) => (
              <div key={m.id} className={`msg ${m.system ? 'sys' : ''}`}>
                {m.system ? (
                  <><Icon name="basket" /> {trServer(t, m.text)}</>
                ) : (
                  <>
                    <b>
                      <AvatarInline emoji={m.avatar} /> {m.name}:
                    </b>
                    {m.text}
                  </>
                )}
              </div>
            ))
          : view.events.map((e) => {
              const line = eventText(e, name, t) ?? itemLogText(e, view.you, name, t);
              return line ? (
                <div key={e.seq} className="msg sys">
                  {ico(line)}
                </div>
              ) : null;
            })}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          send({ t: 'chat', text });
          setText('');
        }}
      >
        <input ref={input} value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder={t('Escribe algo…')} aria-label={t('Mensaje')} />
        <button className="btn small">{t('Enviar')}</button>
      </form>
      <BugReportButton className="linkish chat-bug" />
    </div>
  );
}

// ======================================================================

/** Puntos de un dado (posiciones en una cuadrícula 3x3). */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
function DieFace({ n }: { n: number }) {
  return (
    <span className="pips" aria-label={String(n)}>
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} className={PIPS[n]?.includes(i) ? 'on' : ''} />
      ))}
    </span>
  );
}

/**
 * Tirada de dados. Dura DICE_MS: el servidor detiene el juego ese tiempo,
 * así nadie (ni los bots) avanza mientras se ven los dados.
 * Los dados se detienen de uno en uno y al final se explica qué se decidió.
 */
function DiceOverlay({ ev, view, onDone }: { ev: Extract<GameEvent, { type: 'dice' }>; view: PublicView; onDone: () => void }) {
  const n = ev.rolls.length;
  const stagger = Math.min(500, 1500 / Math.max(1, n - 1));
  const firstStop = 1300;
  const resultAt = firstStop + (n - 1) * stagger + 450;
  const [faces, setFaces] = useState(ev.rolls.map(() => 1 + Math.floor(Math.random() * 6)));
  const [stopped, setStopped] = useState(0);
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    sfx.dice();
    const spin = setInterval(() => setFaces((f) => f.map(() => 1 + Math.floor(Math.random() * 6))), 110);
    const timers = [450, 900].map((ms) => setTimeout(() => sfx.dice(), ms));
    ev.rolls.forEach((_, i) =>
      timers.push(
      setTimeout(() => {
        setStopped(i + 1);
        sfx.select();
        if (i === n - 1) clearInterval(spin);
      }, firstStop + i * stagger),
      ),
    );
    timers.push(
      setTimeout(() => {
        setShowResult(true);
        if (ev.winner) sfx.out();
        else sfx.warn();
      }, resultAt),
    );
    timers.push(setTimeout(onDone, DICE_MS - 150));
    return () => {
      clearInterval(spin);
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ev]);
  const t = useT();
  const player = (id: string) => view.players.find((p) => p.id === id);
  const name = (id: string) => player(id)?.name ?? '?';
  const robber = view.robberId ? name(view.robberId) : '';
  const verdict = !ev.winner
    ? t('¡Empate otra vez! Se vuelve a tirar…')
    : ev.purpose === 'start'
      ? t('¡Empieza {name}!', { name: name(ev.winner) })
      : t('{a} le roba a {b}', { a: robber || '?', b: name(ev.winner) });
  useEffect(() => {
    if (showResult) say(verdict, { urgent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showResult]);
  return (
    <div className="modal-backdrop dice-backdrop">
      <div className="panel modal center dice-modal">
        <h2>{ico(ev.purpose === 'start' ? t('🎲 Empate: ¿quién empieza?') : t('🎲 ¿A cuál vecino se le roba?'))}</h2>
        <p className="muted" style={{ margin: 0 }}>
          {ev.purpose === 'start'
            ? t('Empieza quien tiene menos calcetines. Hay empate, así que deciden los dados')
            : t('Los dos vecinos tienen los mismos calcetines. Se le roba al que saque más')}
        </p>
        <div className="dice-row">
          {ev.rolls.map((r, i) => {
            const done = stopped > i;
            const p = player(r.id);
            const win = showResult && ev.winner === r.id;
            const lose = showResult && ev.winner !== r.id;
            return (
              <div className={`die-box ${win ? 'win' : ''} ${lose ? 'lose' : ''}`} key={r.id}>
                <Avatar emoji={p?.avatar ?? '🧦'} frame={p?.cosmetics.frame} size={44} />
                <span className="die-name">{name(r.id)}</span>
                <div className={`die ${done ? 'landed' : 'rolling'}`}>
                  <DieFace n={done ? r.value : faces[i]} />
                </div>
              </div>
            );
          })}
        </div>
        <div className={`dice-verdict ${showResult ? 'show' : ''} ${ev.winner ? '' : 'tie'}`}>{showResult ? verdict : '\u00a0'}</div>
      </div>
    </div>
  );
}

/** Lo que da un reto, en pequeño: pelusas, cosméticos y medias. */
function PrizeChips({ prize }: { prize: Prize }) {
  const t = useT();
  const profile = useProfile();
  const items = prizeItems(prize)
    .map((id) => getItem(id))
    .filter((x): x is Item => !!x && hasArt(x));
  return (
    <div className="end-prizes">
      {prize.pelusas > 0 && (
        <span className="end-prize">
          <span className="end-prize-art">
            <Icon name="pelusa" size={30} />
          </span>
          <small>+{prize.pelusas}</small>
        </span>
      )}
      {items.map((i) => (
        <span key={i.id} className={`end-prize r-${rarityOf(i)}`} title={t(i.name)}>
          <span className="end-prize-art mini">
            <ItemArt item={i} profile={profile} t={t} />
          </span>
          <small>{t(i.name)}</small>
        </span>
      ))}
      {prize.sock && (
        <span className="end-prize r-legendario">
          <span className="end-prize-art">
            <CardFace kind={prize.sock} special={false} style={{ ['--card-w' as string]: '30px' }} />
          </span>
          <small>{t(getSock(prize.sock).name)}</small>
        </span>
      )}
      {prize.special && (
        <span className="end-prize r-epico">
          <span className="end-prize-art">
            <CardFace kind={prize.special} special style={{ ['--card-w' as string]: '30px' }} />
          </span>
          <small>{t('{name} especial', { name: t(getSock(prize.special).name) })}</small>
        </span>
      )}
    </div>
  );
}

/**
 * Fin de ronda: cabe en la pantalla sin desplazarse (solo la lista de retos se desliza si hay muchos).
 * Arriba quién perdió; luego el puesto de cada uno, lo que ganaste, los calcetines que juntaste
 * (coleccionables) y los retos, que se reclaman aquí mismo con su premio a la vista.
 */
/** CIERRE: cómo terminó la ronda (la última jugada), en qué orden salió cada uno y quién se quedó
 *  con La Peste. Se pasa solo a los resultados en unos segundos (o al tocar «Ver resultados»). */
const CLOSING_MS = 6500;
function ClosingScene({ view, onDone }: { view: PublicView; onDone: () => void }) {
  const t = useT();
  const me = view.you;
  const nameOf = (id?: string | null) => (id === me ? t('Tú') : (view.players.find((p) => p.id === id)?.name ?? t('Alguien')));
  useEffect(() => {
    const id = setTimeout(onDone, CLOSING_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const evs = view.events;
  /** Cómo salió alguien: lo último que le pasó antes de su «salió». */
  const howOut = (id: string): string => {
    const mine = id === me;
    const at = evs.findIndex((e) => e.type === 'out' && e.id === id);
    for (let i = at - 1; at >= 0 && i >= 0; i--) {
      const e = evs[i];
      if (e.type === 'steal' && e.victim === id) {
        if (mine) return t('{name} te robó tu último calcetín', { name: nameOf(e.robber) });
        if (e.robber === me) return t('Le robaste su último calcetín');
        return t('{name} le robó su último calcetín', { name: nameOf(e.robber) });
      }
      if (e.type === 'pair' && e.by === id) return mine ? t('Guardaste tu último par') : t('Guardó su último par');
      if (e.type === 'turn') break;
    }
    return mine ? t('Te quedaste sin calcetines') : t('Se quedó sin calcetines');
  };
  const order = [...view.players].filter((p) => p.place !== null && p.id !== view.loserId).sort((a, b) => (a.place ?? 99) - (b.place ?? 99));
  const gone = view.players.filter((p) => p.left && p.place === null);
  const loser = view.players.find((p) => p.id === view.loserId);
  const last = [...evs].reverse().find((e) => e.type === 'out');
  /** La última jugada, como frase completa. */
  const lastLine = (() => {
    if (!last || last.type !== 'out') return null;
    const at = evs.indexOf(last);
    for (let i = at - 1; i >= 0; i--) {
      const e = evs[i];
      if (e.type === 'steal' && e.victim === last.id) {
        if (e.robber === me) return t('Le robaste el último calcetín a {name}', { name: nameOf(last.id) });
        if (last.id === me) return t('{name} te robó tu último calcetín', { name: nameOf(e.robber) });
        return t('{a} le robó el último calcetín a {b}', { a: nameOf(e.robber), b: nameOf(last.id) });
      }
      if (e.type === 'pair' && e.by === last.id) return last.id === me ? t('Guardaste tu último par') : t('{name} guardó su último par', { name: nameOf(last.id) });
      if (e.type === 'turn') break;
    }
    return last.id === me ? t('Te quedaste sin calcetines') : t('{name} se quedó sin calcetines', { name: nameOf(last.id) });
  })();
  const medal = (n: number | null) => (n === 1 ? 'gold' : n === 2 ? 'silver' : n === 3 ? 'bronze' : null);
  return (
    <div className="modal-backdrop closing-backdrop" onClick={onDone}>
      <div className="panel modal closing" role="dialog" aria-label={t('Así terminó la ronda')} onClick={(e) => e.stopPropagation()}>
        <header className="closing-head">
          <Art name={loser?.id === me ? 'fly-laugh' : loser ? 'stink' : 'trophy'} />
          <div>
            <h2>{loser ? (loser.id === me ? t('¡Te quedaste con La Peste!') : t('{name} se quedó con La Peste', { name: loser.name })) : t('¡Nadie se quedó con La Peste!')}</h2>
            {lastLine && (
              <p className="closing-last">
                <Icon name="steal" /> {t('La última jugada')}: <b>{lastLine}</b>
              </p>
            )}
          </div>
        </header>
        <ol className="closing-list">
          {order.map((p, i) => {
            const m = medal(p.place);
            return (
              <li key={p.id} className={p.id === me ? 'me' : ''} style={{ ['--i' as string]: i }}>
                <span className="closing-pos">{m ? <Icon name={m} /> : `#${p.place}`}</span>
                <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={34} />
                <span className="closing-who">
                  <b>{nameOf(p.id)}</b>
                  <small>{p.left ? t('Se fue de la sala') : howOut(p.id)}</small>
                </span>
              </li>
            );
          })}
          {gone.map((p, i) => (
            <li key={p.id} className="gone" style={{ ['--i' as string]: order.length + i }}>
              <span className="closing-pos">
                <Icon name="leave" />
              </span>
              <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={34} />
              <span className="closing-who">
                <b>{p.name}</b>
                <small>{t('Se fue de la sala')}</small>
              </span>
            </li>
          ))}
          {loser && (
            <li className={`loser ${loser.id === me ? 'me' : ''}`} style={{ ['--i' as string]: order.length + gone.length }}>
              <span className="closing-pos">
                <Icon name="fly" />
              </span>
              <Avatar emoji={loser.avatar} frame={loser.cosmetics.frame} size={34} />
              <span className="closing-who">
                <b>{nameOf(loser.id)}</b>
                <small>{t('Se quedó solo con La Peste')}</small>
              </span>
            </li>
          )}
        </ol>
        <button type="button" className="btn closing-go" onClick={onDone}>
          {t('Ver resultados')}
          <i className="closing-bar" style={{ animationDuration: `${CLOSING_MS}ms` }} aria-hidden />
        </button>
      </div>
    </div>
  );
}

function Results({ view, reward, send, onClose, onLeave }: { view: PublicView; reward: Reward | null; send: Send; onClose: () => void; onLeave: () => void }) {
  const profile = useProfile();
  const t = useT();
  const [claimed, setClaimed] = useState<string[]>([]);
  const sorted = [...view.players].sort((a, b) => (a.place ?? 99) - (b.place ?? 99));
  const iLost = view.loserId === view.you;
  const loser = view.players.find((p) => p.id === view.loserId);
  const isHost = view.hostId === view.you;
  const me = view.players.find((p) => p.id === view.you);

  // retos: los que avanzaste en la ronda y cualquiera que ya puedas reclamar
  const retos = useMemo(() => {
    const list = (reward?.retos ?? []).map((x) => ({ c: CHALLENGES.find((y) => y.id === x.id)!, from: x.from, to: x.to })).filter((x) => x.c);
    for (const c of CHALLENGES) {
      if (list.some((x) => x.c.id === c.id) || challengeState(profile, c) !== 'ready') continue;
      const n = profile ? c.progress(profile) : 0;
      list.push({ c, from: n, to: n });
    }
    // los listos para reclamar primero
    const rank = (c: Challenge) => (challengeState(profile, c) === 'ready' ? 0 : claimed.includes(c.id) ? 1 : 2);
    return list.sort((a, b) => rank(a.c) - rank(b.c));
    // (el orden se fija al abrir: reclamar no reordena la lista bajo tu dedo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reward]);
  const ready = retos.filter((x) => challengeState(profile, x.c) === 'ready').length;

  const claim = (c: Challenge) => {
    if (!claimChallenge(c.id)) return;
    sfx.pair();
    confetti(40);
    setClaimed((x) => [...x, c.id]);
  };

  const lv = reward?.level;
  const prog = lv ? levelOf(lv.xp) : null;
  const kinds = reward?.kinds ?? [];
  const news = kinds.filter((k) => reward?.found?.includes(k) || reward?.specials?.includes(k)).length;

  return (
    <div className="modal-backdrop end-backdrop">
      <div className="panel modal results end" role="dialog" aria-label={t('¡Fin de la ronda!')}>
        <button type="button" className="modal-x" onClick={onClose} aria-label={t('Regresar al lobby')}>
          ✕
        </button>

        <header className="end-head">
          <div className="results-art">
            {iLost ? (
              <>
                <Sock kind={PESTE_ID} skin={view.hand.find((c) => c.kind === PESTE_ID)?.skin ?? equippedKey(profile, 'peste')} />
                <Art name="fly-laugh" className="results-fly" />
              </>
            ) : me?.place === 1 ? (
              <Art name="trophy" />
            ) : (
              <Art name="fly-laugh" />
            )}
          </div>
          <div className="end-title">
            <h2>{iLost ? t('¡Te quedaste con La Peste! 🤢') : loser ? t('{name} se quedó con La Peste', { name: loser.name }) : t('¡Fin de la ronda!')}</h2>
            {view.clock?.end && (
              <p className="muted results-time">
                <Icon name="timer" /> {t('La ronda duró {time}', { time: fmtClock(playedMs(view.clock, null, view.clock.end)) })}
              </p>
            )}
          </div>
        </header>

        <div className={`end-body ${reward ? '' : 'solo'}`}>
          <section className="end-card end-podium" aria-label={t('Puestos')}>
            {sorted.map((p) => (
              <div key={p.id} className={`podium-row ${p.id === view.loserId ? 'loser' : ''} ${p.id === view.you ? 'me' : ''}`}>
                <span className="pos">{ico(p.id === view.loserId ? '🪰' : p.place === 1 ? '🥇' : p.place === 2 ? '🥈' : p.place === 3 ? '🥉' : `#${p.place ?? '–'}`)}</span>
                <Avatar emoji={p.avatar} frame={p.cosmetics.frame} size={32} />
                <b className="grow">
                  {p.name}
                  {p.id === view.you ? ` ${t('(tú)')}` : ''}
                </b>
                <span className="muted">{p.left ? t('se fue') : t('{n} pares', { n: p.pairs })}</span>
              </div>
            ))}
            {/* el anuncio va bajo los puestos, donde sobra espacio: no aprieta los retos */}
            <div className="end-ad">
              <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_RESULTS} />
            </div>
          </section>

          {reward && (
            <section className="end-card end-loot">
              <h3>
                <span>{ico(t('🎁 Ganaste'))}</span>
                <Link className="res-link" href="/tienda">
                  {ico(t('🛍️ Tienda'))}
                </Link>
              </h3>
              <div className="res-loot-row">
                <span className="currency">{ico(t('+{n} ☁️ pelusas', { n: reward.pelusas }))}</span>
                {!reward.botsOnly && <span className="currency">+{reward.xp} XP</span>}
              </div>
              {lv && prog && !reward.botsOnly && (
                <div className="res-level">
                  <b>{lv.to > lv.from ? ico(t('⬆️ ¡Subiste a nivel {n}!', { n: lv.to })) : t('Nivel {n}', { n: lv.to })}</b>
                  <div className="xpbar">
                    <div style={{ width: `${Math.round(prog.progress * 100)}%` }} />
                  </div>
                </div>
              )}
              {reward.botsOnly && (
                <small className="muted">
                  {reward.arcade ? t('Modo arcade: no cuenta para el ranking, los retos ni las estadísticas') : t('Contra bots: no cuenta para el ranking ni las estadísticas')}
                </small>
              )}
            </section>
          )}

          {reward && kinds.length > 0 && (
            <section className={`end-card end-collect ${news ? 'has-new' : ''}`}>
              <h3>
                <span>{ico(news ? t('🧦 ¡{n} nuevos para tu colección!', { n: news }) : t('🧦 Tus pares'))}</span>
                {!reward.botsOnly && (
                  <a className="res-link" href="/ranking?tab=calcepedia" target="_blank" rel="noopener">
                    {t('Calcepedia')} ↗
                  </a>
                )}
              </h3>
              <div className="end-socks">
                {kinds.map((k) => {
                  const n = profile?.socks?.[k] ?? 0;
                  const isNew = reward.found?.includes(k);
                  const shiny = reward.specials?.includes(k);
                  return (
                    <span key={k} className={`res-sock ${isNew ? 'new' : ''} ${shiny ? 'shiny' : ''}`} title={t(sockName(k))}>
                      <CardFace kind={k} special={shiny} style={{ ['--card-w' as string]: 'var(--end-sock, 46px)' }} />
                      {shiny ? (
                        <small className="res-badge gold">{ico(t('✨ ¡Especial!'))}</small>
                      ) : isNew ? (
                        <small className="res-badge">{t('¡Nuevo!')}</small>
                      ) : !reward.botsOnly ? (
                        <small className="muted">
                          {Math.min(n, specialAt(k))}/{specialAt(k)}
                        </small>
                      ) : null}
                    </span>
                  );
                })}
              </div>
            </section>
          )}

          {reward && retos.length > 0 && (
            <section className="end-card end-retos res-retos">
              <h3>
                <span>{ico(ready ? t('🎁 ¡{n} retos para reclamar!', { n: ready }) : t('🎯 Retos'))}</span>
                <a className="res-link" href="/ranking?tab=retos" target="_blank" rel="noopener">
                  {t('Ver retos')} ↗
                </a>
              </h3>
              <ul>
                {retos.map(({ c, from, to }) => {
                  const st = challengeState(profile, c);
                  const now = claimed.includes(c.id);
                  return (
                    <li key={c.id} className={`${st} ${now ? 'just' : ''}`}>
                      <span className="res-reto-ico">{ico(c.icon)}</span>
                      <span className="res-reto-body">
                        <b>
                          {t(c.name)} {ROMAN[c.tier]}
                        </b>
                        {st === 'open' ? (
                          <span className="res-bar">
                            <i className="was" style={{ width: `${(Math.min(from, c.goal) / c.goal) * 100}%` }} />
                            <i className="now" style={{ left: `${(Math.min(from, c.goal) / c.goal) * 100}%`, width: `${((Math.min(to, c.goal) - Math.min(from, c.goal)) / c.goal) * 100}%` }} />
                          </span>
                        ) : (
                          <PrizeChips prize={c.prize} />
                        )}
                      </span>
                      {st === 'ready' ? (
                        <button type="button" className="btn butter small pulse" onClick={() => claim(c)}>
                          {ico('🎁')} {t('Reclamar')}
                        </button>
                      ) : st === 'claimed' ? (
                        <span className="tag mint">{ico(t('✓ Cobrado'))}</span>
                      ) : (
                        <small className="muted">
                          {Math.min(to, c.goal)}/{c.goal}
                        </small>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <div className="end-actions">
          {isHost ? (
            <button className="btn" onClick={() => send({ t: 'start' })}>
              {ico(t('🔁 Otra ronda'))}
            </button>
          ) : !view.spectator ? (
            <button className={`btn ${me?.lobbyReady ? 'ghost' : 'pulse'}`} onClick={() => send({ t: 'lobbyReady', on: !me?.lobbyReady })}>
              {me?.lobbyReady ? t('✋ Ya no estoy listo') : t('✓ Listo para otra')}
            </button>
          ) : null}
          <button className="btn ghost" onClick={onClose}>
            {ico(t('🧺 Regresar al lobby'))}
          </button>
          <button className="btn ghost danger" onClick={onLeave}>
            {ico(t('🚪 Salir de la sala'))}
          </button>
        </div>
        {!isHost && !view.spectator && <p className="muted end-note">{t('Cuando todos estén listos, el anfitrión empieza la siguiente ronda')}</p>}
      </div>
    </div>
  );
}

// ======================================================================
// Chat en burbuja: botón flotante con el número de mensajes sin leer (sin burbujas que tapen la partida)

/** `paused`: el chat se muestra dentro del aviso de pausa, así que aquí no se anuncia nada. */
function ChatDock({ chat, send, view, paused = false }: { chat: ChatMsg[]; send: Send; view: PublicView; paused?: boolean }) {
  const t = useT();
  const [sheet, setOpen] = useState(false);
  const open = sheet || paused;
  const [seenId, setSeenId] = useState(0);
  const lastId = useRef<number | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (!chat.length) return;
    const last = chat[chat.length - 1].id;
    if (lastId.current === null) {
      // historial al entrar: no se anuncia
      lastId.current = last;
      setSeenId(last);
      return;
    }
    const news = chat.filter((m) => m.id > lastId.current! && m.from !== view.you);
    lastId.current = last;
    if (openRef.current) {
      setSeenId(last);
      return;
    }
    if (news.some((m) => !m.system)) {
      sfx.chat();
      buzz(15);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat]);

  useEffect(() => {
    if (open && chat.length) {
      setSeenId(chat[chat.length - 1].id);
    }
  }, [open, chat]);

  // con el chat abierto la página de atrás no se mueve (y al cerrar sigue donde estaba)
  useEffect(() => {
    if (!sheet) return;
    const y = window.scrollY;
    const body = document.body.style;
    const prev = { position: body.position, top: body.top, width: body.width };
    Object.assign(body, { position: 'fixed', top: `-${y}px`, width: '100%' });
    return () => {
      Object.assign(body, prev);
      window.scrollTo({ top: y, behavior: 'instant' });
    };
  }, [sheet]);

  const unread = chat.filter((m) => m.id > seenId && !m.system && m.from !== view.you).length;

  if (paused) return null;
  return (
    <>
      <button
        type="button"
        className={`chat-fab ${unread ? 'has-unread' : ''}`}
        aria-label={unread ? t('Chat: {n} mensajes sin leer', { n: unread }) : t('Chat')}
        onClick={() => setOpen(true)}
      >
        <Icon name="chat" />
        {unread > 0 && <span className="fab-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <Chat chat={chat} send={send} view={view} autoFocus onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

/** Se redibuja varias veces por segundo (para relojes). */
function useTicker(ms = 200) {
  const [, setT] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setT((x) => x + 1), ms);
    return () => clearInterval(i);
  }, [ms]);
}

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** 3, 2, 1… antes de repartir (lo ven todos). */
function Countdown({ view, send, serverNow }: { view: PublicView; send: Send; serverNow: () => number }) {
  useTicker(100);
  const t = useT();
  const left = Math.max(1, Math.ceil(((view.startAt ?? 0) - serverNow()) / 1000));
  const last = useRef(0);
  useEffect(() => {
    if (left !== last.current) {
      last.current = left;
      sfx.count();
      buzz(20);
    }
  }, [left]);
  return (
    <div className="modal-backdrop countdown-backdrop">
      <div className="countdown">
        <span key={left} className="count-num">
          {left}
        </span>
        <p>{t('¡Prepárense! Reparto en…')}</p>
        {view.hostId === view.you && (
          <button className="btn ghost small" onClick={() => send({ t: 'cancelStart' })}>
            {t('Cancelar')}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Lo que ve la pestaña transmitida en lugar de tu mano: tus calcetines siempre tapados,
 * sin forma de destaparlos aquí. No usa los ids ni el orden real de las cartas, así que
 * ordenar o arrastrar en la ventana flotante no mueve nada en esta pestaña.
 */
function BlindHand({
  count,
  back,
  targetIndex,
  offerIndex,
  targetLabel,
  onTap,
}: {
  count: number;
  back: string;
  targetIndex: number | null;
  offerIndex: number | null;
  targetLabel: string;
  onTap: () => void;
}) {
  const t = useT();
  return (
    <div className="hand covered" aria-label={t('Tu cesto')}>
      {Array.from({ length: count }, (_, i) => (
        <CardBack
          key={i}
          back={back}
          className={`hidden-face ${targetIndex === i ? 'targeted' : ''} ${offerIndex === i && targetIndex !== i ? 'offered' : ''}`}
          style={{ ['--i' as string]: i }}
          onClick={onTap}
        >
          {targetIndex === i ? (
            <span className="card-tag aim-tag">{targetLabel}</span>
          ) : offerIndex === i ? (
            <span className="card-tag offer-tag">{ico(t('🎣 Ofrecido'))}</span>
          ) : null}
        </CardBack>
      ))}
    </div>
  );
}

function PauseButton({ me, send }: { me: PublicPlayer; send: Send }) {
  const t = useT();
  const secs = Math.floor(me.pauseMsLeft / 1000);
  const can = me.pausesLeft > 0 && secs > 0;
  return (
    <button
      className="btn lav small pause-btn"
      disabled={!can}
      onClick={() => send({ t: 'pause' })}
      title={can ? t('Detiene el juego para todos. Te quedan {n} pausas y {time}', { n: me.pausesLeft, time: mmss(secs) }) : t('Ya no te quedan pausas')}
    >
      <Icon name="pause" /><span className="hide-sm"> {t('Pausa')}</span>{' '}
      <small>
        {mmss(secs)}
        <span className="hide-sm">
          {' · '}
          {me.pausesLeft}/{MAX_PAUSES}
        </span>
      </small>
    </button>
  );
}

/** El juego está detenido: lo ven todos; quien pausó (o el anfitrión) puede reanudar. */
function PauseOverlay({ view, send, serverNow, chat }: { view: PublicView; send: Send; serverNow: () => number; chat: ChatMsg[] | null }) {
  useTicker(250);
  const t = useT();
  const pz = view.pause!;
  const who = view.players.find((p) => p.id === pz.by);
  const left = Math.max(0, Math.ceil((pz.until - serverNow()) / 1000));
  const mine = pz.by === view.you;
  const canResume = mine || view.hostId === view.you;
  return (
    <div className="pause-backdrop">
      <div className="panel modal center pause-modal">
        <div className="pause-icon"><Icon name="pause" /></div>
        <h2 style={{ margin: 0 }}>{mine ? t('Pausaste el juego') : t('{name} pausó el juego', { name: who?.name ?? t('Alguien') })}</h2>
        <div className="pause-clock">{mmss(left)}</div>
        <p className="muted" style={{ margin: 0 }}>
          {mine ? t('Se reanuda solo cuando se acabe tu tiempo de pausa') : t('Se reanuda solo cuando se acabe su tiempo de pausa')}
        </p>
        {canResume && (
          <button className="btn big" onClick={() => send({ t: 'resume' })}>
            {t('▶ Reanudar')}
          </button>
        )}
        {chat && <Chat chat={chat} send={send} view={view} />}
      </div>
    </div>
  );
}
