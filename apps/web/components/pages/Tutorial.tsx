'use client';

// «Cómo jugar»: tutorial guiado con calcetines de verdad, sin sala ni servidor.
// Cada paso prepara una situación de juego y pide hacer una cosa; el paso siguiente se
// desbloquea al hacerla. Si el narrador está encendido, también lee cada paso.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PESTE_ID } from '@pp/engine';
import { CardBack, CardFace } from '@/components/bits';
import { Sock } from '@/components/Sock';
import { Rich, useT } from '@/lib/i18n';
import { newRoomCode } from '@/lib/config';
import { useSettings } from '@/lib/settings';
import { hush, say, useSpeaking } from '@/lib/voice';
import { sfx } from '@/lib/sound';

import { Icon, ico } from '@/lib/icons';
type C = { id: string; kind: string };
let uid = 0;
const cards = (...kinds: string[]): C[] => kinds.map((kind) => ({ id: `c${++uid}`, kind }));
/** Los pares del tutorial, en el orden en que se guardan (cuelgan del tendedero). */
const PAIRS = ['fresita', 'dino', 'gamer', 'unicornio'];

interface Step {
  title: string;
  text: string;
  /** Lo que se reparte al entrar al paso. */
  hand: string[];
  /** Calcetines del rival (boca abajo). */
  rival?: number;
  /** Pares que ya hay en tu cajón al llegar a este paso. */
  drawer: number;
}

const STEPS: Step[] = [
  {
    title: '🧺 Bienvenido a la lavandería',
    text: 'Todos los calcetines vienen en **pares**, menos uno: **La Peste** 🪰, que no tiene pareja. Gana quien se quede sin calcetines. Quien termine con La Peste, **pierde**',
    hand: ['fresita', PESTE_ID, 'dino'],
    drawer: 0,
  },
  {
    title: '1. Guarda tus pares',
    text: 'Al empezar, todos buscan a la vez. Toca **dos calcetines iguales** para guardarlos en el cajón. Guarda tus dos pares',
    hand: ['fresita', 'dino', PESTE_ID, 'fresita', 'gamer', 'dino'],
    drawer: 0,
  },
  {
    title: '2. ¡Listo!',
    text: 'Ya no te quedan pares: pulsa **¡Listo!** para avisar a los demás',
    hand: [PESTE_ID, 'gamer'],
    drawer: 2,
  },
  {
    title: '3. Róbale a tu vecino',
    text: 'En tu turno le robas un calcetín a tu vecino **sin verlo**. Toca uno de los calcetines de Bot Pelusa',
    hand: [PESTE_ID, 'gamer'],
    rival: 3,
    drawer: 2,
  },
  {
    title: '4. La lavadora',
    text: 'Otro turno: roba otra vez. Si lo que robas **no hace par**, sacas uno de la **lavadora** 🫧',
    hand: [PESTE_ID],
    rival: 2,
    drawer: 3,
  },
  {
    title: '5. Termina tu turno',
    text: 'Cuando acabes, pulsa **Terminar turno**. Ahora tu otro vecino te robará a ti, y así en cadena',
    hand: [PESTE_ID],
    drawer: 4,
  },
  {
    title: '6. ¡Que te roben La Peste!',
    text: 'Ahora Bot Pelusa te roba a ti. Truco: **toca un calcetín para ofrecerlo** 🎣 y despistar. Ofrécele La Peste, a ver si pica',
    hand: [PESTE_ID, 'rana'],
    drawer: 4,
  },
  {
    title: '🎉 ¡Ya sabes jugar!',
    text: 'Se juega hasta que todos guardan sus pares. Quien se queda con **La Peste** al final, pierde la ronda. ¡Ahora pruébalo contra bots o con tus amigos!',
    hand: [],
    drawer: 4,
  },
];

export function Tutorial() {
  const t = useT();
  const router = useRouter();
  const settings = useSettings();
  const [step, setStep] = useState(0);
  const [hand, setHand] = useState<C[]>(() => cards(...STEPS[0].hand));
  const [rival, setRival] = useState(0);
  const [pairs, setPairs] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [shake, setShake] = useState<string[]>([]);
  const [offered, setOffered] = useState<string | null>(null);
  const [phase, setPhase] = useState<'steal' | 'act' | 'draw' | 'none'>('none');
  const [note, setNote] = useState('');
  const [done, setDone] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const s = STEPS[step];

  const enter = (i: number) => {
    if (timer.current) clearTimeout(timer.current);
    const st = STEPS[i];
    setStep(i);
    setHand(cards(...st.hand));
    setRival(st.rival ?? 0);
    setSel(null);
    setFresh(null);
    setOffered(null);
    setNote('');
    setPhase(st.rival ? 'steal' : 'none');
    setPairs(PAIRS.slice(0, st.drawer));
    // pasos que solo explican: se puede seguir sin hacer nada
    setDone(i === 0 || i === STEPS.length - 1);
  };

  // narrador: lee cada paso al entrar (y lo que va pasando)
  useEffect(() => {
    if (settings.voice) say(t(s.text), { urgent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  useEffect(() => {
    if (note && settings.voice) say(note);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note]);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  // al salir del tutorial (✕, «Salir», atrás…) el narrador se calla
  useEffect(() => () => hush(), []);
  const speaking = useSpeaking();

  const nudge = (ids: string[]) => {
    setShake(ids);
    setTimeout(() => setShake([]), 400);
  };

  const savePair = (a: C, b: C) => {
    sfx.pair();
    const rest = hand.filter((c) => c.id !== a.id && c.id !== b.id);
    setHand(rest);
    setPairs((ps) => [...ps.filter((k) => k !== a.kind), a.kind]);
    setSel(null);
    setFresh(null);
    if (step === 1) {
      const left = rest.filter((c) => c.kind !== PESTE_ID);
      const more = left.some((c, i) => left.findIndex((x) => x.kind === c.kind) !== i);
      if (more) setNote(t('¡Bien! Queda otro par por guardar'));
      else {
        setNote(t('¡Perfecto! Tus pares están en el cajón'));
        setDone(true);
      }
    } else {
      setNote(t('¡Par guardado!'));
      setPhase('none');
      setDone(true);
    }
  };

  const tapMine = (c: C) => {
    if (step === 6) {
      if (offered) return;
      sfx.select();
      setOffered(c.id);
      setNote(c.kind === PESTE_ID ? t('Ofreciste La Peste… Bot Pelusa está eligiendo') : t('Ofreciste un calcetín… Bot Pelusa está eligiendo'));
      timer.current = setTimeout(() => {
        setOffered(null);
        if (c.kind === PESTE_ID) {
          sfx.win();
          setHand((h) => h.filter((x) => x.id !== c.id));
          setNote(t('¡Picó! Bot Pelusa se llevó La Peste 🎉'));
          setDone(true);
        } else {
          sfx.stolen();
          setNote(t('Bot Pelusa se llevó tu calcetín… Esta vez ofrécele La Peste'));
          setHand(cards(PESTE_ID, 'rana'));
        }
      }, 1600);
      return;
    }
    const canPair = step === 1 || ((step === 3 || step === 4) && phase === 'act');
    if (!canPair) {
      nudge([c.id]);
      if (step >= 3 && step <= 4 && phase === 'steal') setNote(t('Primero roba: toca un calcetín de Bot Pelusa'));
      if (step === 4 && phase === 'draw') setNote(t('No hace par: toca la lavadora para sacar otro'));
      return;
    }
    if (c.kind === PESTE_ID) {
      sfx.nope();
      nudge([c.id]);
      setNote(t('La Peste no tiene pareja: nunca se puede guardar'));
      return;
    }
    if (!sel || sel === c.id) {
      sfx.select();
      setSel(sel === c.id ? null : c.id);
      return;
    }
    const a = hand.find((x) => x.id === sel)!;
    if (a.kind !== c.kind) {
      sfx.nope();
      nudge([a.id, c.id]);
      setSel(null);
      setNote(t('Esos dos no son iguales. Busca dos idénticos'));
      return;
    }
    savePair(a, c);
  };

  const steal = () => {
    if (phase !== 'steal') return;
    sfx.steal();
    const got = cards(step === 3 ? 'gamer' : 'unicornio')[0];
    setRival((r) => r - 1);
    setHand((h) => [...h, got]);
    setFresh(got.id);
    if (step === 3) {
      setPhase('act');
      setNote(t('¡Te llevaste un calcetín Gamer! Hace par con el tuyo: toca los dos para guardarlos'));
    } else {
      setPhase('draw');
      setNote(t('No hace par con ninguno tuyo. Toca la lavadora para sacar otro'));
    }
  };

  const drawWasher = () => {
    if (phase !== 'draw') return;
    sfx.draw();
    const got = cards('unicornio')[0];
    setHand((h) => [...h, got]);
    setFresh(got.id);
    setPhase('act');
    setNote(t('¡Suerte! El de la lavadora hace par. Guárdalos'));
  };

  const isLast = step === STEPS.length - 1;
  const twin = sel ? hand.find((c) => c.id === sel)?.kind : undefined;

  return (
    <div className="tuto">
      <div className="tuto-dots" aria-label={t('Paso {n} de {total}', { n: step + 1, total: STEPS.length })}>
        {STEPS.map((_, i) => (
          <span key={i} className={i === step ? 'on' : i < step ? 'past' : ''} />
        ))}
      </div>
      <div className="panel tuto-card">
        {/* en el celular acostado: explicación a la izquierda y mesa a la derecha (sin ellas, display: contents) */}
        <div className="tuto-info">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <h2 style={{ margin: 0, flex: 1 }}>{t(s.title)}</h2>
          {speaking ? (
            <button className="icon-btn on" title={t('Detener la voz')} aria-label={t('Detener la voz')} onClick={hush}>
              <Icon name="stop" />
            </button>
          ) : (
            <button className="icon-btn" title={t('Escuchar')} aria-label={t('Escuchar')} onClick={() => say(t(s.text), { urgent: true, force: true })}>
              <Icon name="sound" />
            </button>
          )}
          <Link href="/" className="icon-btn" title={t('Salir del tutorial')} aria-label={t('Salir del tutorial')}>
            ✕
          </Link>
        </div>
        <p className="tuto-text">
          <Rich text={t(s.text)} />
        </p>
        </div>

        <div className="tuto-play">

        {s.rival !== undefined && (
          <div className="tuto-rival">
            <span className="tag"><Icon name="bot" /> Bot Pelusa</span>
            <div className="hand tuto-hand tuto-basket">
              {Array.from({ length: rival }, (_, i) => (
                <CardBack key={i} className={phase === 'steal' ? 'selectable tuto-aim' : ''} onClick={steal} role="button" aria-label={t('Robar este calcetín')} />
              ))}
            </div>
          </div>
        )}

        {step >= 1 && step <= 5 && (
          <div className="tuto-table">
            {/* las mismas piezas que la partida: tendedero con los pares y lavadora */}
            <div className="tuto-line">
              <div className="line-pairs">
                {pairs.map((k) => (
                  <span key={k} className="hung">
                    <Sock kind={k} size={22} />
                    <Sock kind={k} size={22} />
                  </span>
                ))}
              </div>
              <small className="lbl">{t('Pares en el cajón: {n}', { n: pairs.length })}</small>
            </div>
            {step === 4 && (
              <button className={`tuto-washer ${phase === 'draw' ? 'hot' : ''}`} onClick={drawWasher} disabled={phase !== 'draw'} aria-label={t('Lavadora')}>
                <span className="art-washer" data-state={phase === 'draw' ? 'spin' : undefined} aria-hidden />
                <small>{t('Lavadora')}</small>
              </button>
            )}
          </div>
        )}

        {hand.length > 0 && (
          <div className="tuto-mine">
            {step > 0 && <span className="tag mint">{t('Tu cesto')}</span>}
            <div className={`hand tuto-hand ${step > 0 ? 'tuto-basket' : ''}`}>
              {hand.map((c) => (
                <CardFace
                  key={c.id}
                  kind={c.kind}
                  lock
                  onClick={step === 0 ? undefined : () => tapMine(c)}
                  className={[
                    step > 0 ? 'selectable' : '',
                    sel === c.id ? 'selected' : '',
                    twin && c.kind === twin && c.id !== sel && c.kind !== PESTE_ID ? 'twin' : '',
                    fresh === c.id ? 'fresh' : '',
                    shake.includes(c.id) ? 'shake' : '',
                    offered === c.id ? 'offered' : '',
                  ].join(' ')}
                >
                  {fresh === c.id && <span className="card-tag aim-tag">{t('¡Nuevo!')}</span>}
                  {offered === c.id && <span className="card-tag offer-tag">{ico(t('🎣 Ofrecido'))}</span>}
                </CardFace>
              ))}
            </div>
          </div>
        )}

        {step === 2 && !done && (
          <div className="center">
            <button
              className="btn pulse"
              onClick={() => {
                sfx.turn();
                setNote(t('¡Bien! Cuando todos están listos, empiezan los turnos'));
                setDone(true);
              }}
            >
              {ico(t('✓ ¡Listo!'))}
            </button>
          </div>
        )}
        {step === 5 && !done && (
          <div className="center">
            <button
              className="btn pulse"
              onClick={() => {
                sfx.turn();
                setNote(t('¡Turno terminado! Ahora te toca defenderte'));
                setDone(true);
              }}
            >
              {t('Terminar turno')}
            </button>
          </div>
        )}

        </div>

        <p className={`tuto-note ${note ? 'show' : ''}`} aria-live="polite">
          {note || ' '}
        </p>

        {isLast ? (
          <div className="actions">
            <button className="btn big pulse" onClick={() => router.push(`/sala/${newRoomCode()}`)}>
              {ico(t('🤖 Jugar contra bots'))}
            </button>
            <button className="btn ghost" onClick={() => enter(0)}>
              {ico(t('↺ Repetir tutorial'))}
            </button>
            <Link className="btn ghost" href="/reglas">
              {ico(t('📖 Reglas completas'))}
            </Link>
          </div>
        ) : (
          <div className="row between tuto-nav">
            {step === 0 ? (
              <Link className="btn ghost" href="/">
                {ico(t('✕ Salir'))}
              </Link>
            ) : (
              <button className="btn ghost" onClick={() => enter(step - 1)}>
                {t('← Atrás')}
              </button>
            )}
            <button className={`btn ${done ? 'pulse' : ''}`} onClick={() => enter(step + 1)} disabled={!done}>
              {step === 0 ? t('¡Empezar!') : t('Siguiente →')}
            </button>
          </div>
        )}
      </div>
      {!settings.voice && (
        <p className="muted small center">
          {t('¿Prefieres escucharlo? Activa el narrador por voz en Ajustes')} · <Link href="/ajustes">{t('Ir a Ajustes')}</Link>
        </p>
      )}
    </div>
  );
}
