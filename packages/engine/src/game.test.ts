import { describe, expect, it } from 'vitest';
import { Game, ARRANGE_OPTIONS, DECK_TABLE, DICE_MS, MAX_PAUSES, PAIR_OPTIONS, PESTE_ID, START_COUNTDOWN_MS, STEAL_WAIT_MS, REVEAL_MS, dealPlan, deckKinds, findPair } from './index';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const cos = { back: 'cesto', frame: 'none', peste: 'clasica' };

function setup(n: number, seed = 1) {
  let t = 0;
  const g = new Game('TEST', rng(seed), () => t);
  for (let i = 0; i < n; i++) {
    g.join({ id: `p${i}`, name: `P${i}`, avatar: '🧦', cosmetics: cos });
    if (i === 0) g.updateSettings('p0', { maxPlayers: 8 });
  }
  return { g, advance: (ms: number) => (t += ms) };
}

/** Todos guardan sus pares y dicen «¡Listo!» (con pares en el cesto no se puede). */
function readyAll(g: Game) {
  g.s.players.forEach((p) => {
    for (let pr = findPair(p.hand); pr; pr = findPair(p.hand)) g.pair(p.id, pr[0].id, pr[1].id);
    g.ready(p.id);
  });
}

function totalCards(g: Game) {
  return g.s.players.reduce((a, p) => a + p.hand.length + p.pairs * 2, 0) + g.s.pile.length;
}

describe('reparto', () => {
  for (let n = 2; n <= 8; n++) {
    it(`reparte bien con ${n} jugadores`, () => {
      const { g } = setup(n);
      expect(g.start('p0').ok).toBe(true);
      const cfg = DECK_TABLE[n];
      for (const p of g.s.players) {
        expect(p.hand.length).toBe(cfg.hand);
        expect(p.hand.length % 2).toBe(1);
      }
      expect(g.s.pile.length).toBe(n);
      expect(totalCards(g)).toBe((cfg.kinds + 1) * 2);
    });
  }
});

describe('partidas completas con jugadores automáticos', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const n = 2 + (seed % 7);
    it(`semilla ${seed} (${n} jugadores) termina y el perdedor tiene la Peste`, () => {
      const { g, advance } = setup(n, seed);
      g.start('p0');
      g.s.players.forEach((p) => (p.auto = true));
      const total = totalCards(g);
      let guard = 0;
      while (g.s.phase !== 'over' && guard++ < 20000) {
        if (g.holding() || g.waitingSteal()) advance(DICE_MS * 8);
        const ids = g.pendingAuto();
        expect(ids.length).toBeGreaterThan(0);
        g.autoStep(ids[0]);
        expect(totalCards(g)).toBe(total);
      }
      expect(g.s.phase).toBe('over');
      const loser = g.player(g.s.loserId)!;
      expect(loser).toBeTruthy();
      // Las 2 Pestes quedan en el cesto del perdedor (o alguna sin salir de la lavadora).
      const pestes = [...loser.hand, ...g.s.pile].filter((c) => c.kind === PESTE_ID).length;
      expect(pestes).toBe(2);
      const places = g.s.players.map((p) => p.place).sort();
      expect(new Set(places).size).toBe(n);
    });
  }
});

describe('reglas de turno', () => {
  it('el que robó es robado por su otro vecino (cadena)', () => {
    const { g, advance } = setup(5, 7);
    g.start('p0');
    g.s.players.forEach((p) => {
      while (findPair(p.hand)) {
        const pr = findPair(p.hand)!;
        g.pair(p.id, pr[0].id, pr[1].id);
      }
      g.ready(p.id);
    });
    expect(g.s.phase).toBe('turn');
    const robber = g.s.robberId!;
    const victim = g.s.victimId!;
    advance(DICE_MS * 8);
    g.steal(robber, 0);
    const pr = findPair(g.player(robber)!.hand);
    if (pr) g.pair(robber, pr[0].id, pr[1].id);
    if (g.mustDraw()) g.draw(robber);
    for (let p2 = findPair(g.player(robber)!.hand); p2; p2 = findPair(g.player(robber)!.hand)) g.pair(robber, p2[0].id, p2[1].id);
    g.endTurn(robber);
    if (g.player(robber)!.hand.length > 0) {
      expect(g.s.victimId).toBe(robber);
      expect(g.s.robberId).not.toBe(victim);
    }
  });

  it('con pares en el cesto no se puede decir «¡Listo!»', () => {
    const { g } = setup(3, 3);
    g.start('p0');
    const p = g.s.players.find((x) => findPair(x.hand))!;
    expect(g.ready(p.id).ok).toBe(false);
    expect(g.ready(p.id).ok).toBe(false); // no hay avisos que se gasten: nunca deja
    for (let pr = findPair(p.hand); pr; pr = findPair(p.hand)) g.pair(p.id, pr[0].id, pr[1].id);
    expect(g.ready(p.id).ok).toBe(true);
  });

  it('si el robado tiene pareja hay que guardarla: ni lavadora ni terminar', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8);
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    r.hand = [{ id: 'm1', kind: 'dino' }, { id: 'o1', kind: 'rana' }];
    v.hand = [{ id: 'm2', kind: 'dino' }, { id: 'o2', kind: 'pato' }];
    expect(g.steal(r.id, 0).ok).toBe(true);
    expect(g.draw(r.id).ok).toBe(false);
    expect(g.endTurn(r.id).ok).toBe(false);
    expect(g.pair(r.id, 'm1', 'm2').ok).toBe(true);
    expect(g.draw(r.id).ok).toBe(false); // ya hizo par con el robado: no toca lavadora
    expect(g.endTurn(r.id).ok).toBe(true);
  });

  it('si el robado no tiene pareja, la lavadora es obligatoria y luego se guardan los pares', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8);
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    r.hand = [{ id: 'o1', kind: 'rana' }];
    v.hand = [{ id: 'm2', kind: 'dino' }, { id: 'o2', kind: 'pato' }];
    g.s.pile.unshift({ id: 'w1', kind: 'rana' });
    expect(g.steal(r.id, 0).ok).toBe(true);
    expect(g.endTurn(r.id).ok).toBe(false); // primero la lavadora
    expect(g.draw(r.id).ok).toBe(true); // sale otra rana: hace par
    expect(g.endTurn(r.id).ok).toBe(false); // con el par en el cesto no se pasa
    expect(g.pair(r.id, 'o1', 'w1').ok).toBe(true);
    expect(g.endTurn(r.id).ok).toBe(true);
  });

  it('si se acaba el tiempo, los pares pendientes se guardan solos', () => {
    const { g, advance } = setup(3, 3);
    g.start('p0');
    expect(g.s.players.some((p) => findPair(p.hand))).toBe(true);
    advance(g.s.settings.prepSeconds * 1000 + 1);
    g.tick();
    expect(g.s.phase).toBe('turn');
    expect(g.s.players.some((p) => findPair(p.hand))).toBe(false);
    advance(DICE_MS * 8);
    const r = g.player(g.s.robberId)!;
    advance(g.s.settings.turnSeconds * 1000 + 1);
    g.tick();
    expect(findPair(r.hand)).toBeNull();
    expect(g.s.robberId).not.toBe(r.id);
  });

  it('si el ladrón sale, quien le iba a robar pierde su turno', () => {
    const { g, advance } = setup(4, 11);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8); // que terminen los dados, si los hubo
    // Forzamos: el ladrón tiene 1 carta y le roba su pareja.
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    const kind = v.hand.find((c) => c.kind !== PESTE_ID)!.kind;
    r.hand = [{ id: 'x1', kind }];
    v.hand = [...v.hand.filter((c) => c.kind !== kind), { id: 'x2', kind }];
    g.steal(r.id, v.hand.length - 1);
    g.pair(r.id, 'x1', 'x2');
    expect(r.out).toBe(true);
    const skipped = g.s.events.find((e) => e.type === 'skip');
    expect(skipped).toBeTruthy();
    // el que pierde su turno ahora es la víctima
    expect(g.s.victimId).toBe((skipped as { id: string }).id);
  });

  it('si alguien abandona, sus cartas se reparten', () => {
    const { g } = setup(4, 5);
    g.start('p0');
    readyAll(g);
    const total = totalCards(g);
    const leaver = g.s.players[2];
    g.leave(leaver.id);
    expect(leaver.hand.length).toBe(0);
    expect(totalCards(g)).toBe(total);
  });
});

describe('forma libre', () => {
  it('guarda posiciones válidas y el ladrón las ve en orden', () => {
    const { g } = setup(3);
    g.start('p0');
    const p1 = g.s.players[1];
    const [a, b] = p1.hand;
    expect(g.setLayout('p1', 'libre').ok).toBe(true);
    g.arrange('p1', { [a.id]: [0.2, 0.5], [b.id]: [5, -1], intruso: [0.1, 0.1], [p1.hand[2].id]: ['x', 1] as unknown as [number, number] });
    expect(p1.free).toEqual({ [a.id]: [0.2, 0.5], [b.id]: [1, 0] });
    const seen = g.viewFor('p0').players.find((p) => p.id === 'p1')!;
    expect(seen.free![0]).toEqual([0.2, 0.5]);
    expect(seen.free![1]).toEqual([1, 0]);
    expect(seen.free![2]).toBeNull();
    expect(seen.free!.length).toBe(p1.hand.length);
    // con otra forma no se comparten posiciones
    g.setLayout('p1', 'fila');
    expect(g.viewFor('p0').players.find((p) => p.id === 'p1')!.free).toBeNull();
  });
});

describe('cuenta atrás para robar', () => {
  it('al empezar cada turno hay que esperar 3 s para robar, también los bots', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8);
    // turno nuevo: el siguiente ladrón espera desde cero
    const r = g.player(g.s.robberId)!;
    r.auto = true;
    g.steal(r.id, 0);
    for (let pr = findPair(r.hand); pr; pr = findPair(r.hand)) g.pair(r.id, pr[0].id, pr[1].id);
    if (g.mustDraw()) g.draw(r.id);
    for (let pr = findPair(r.hand); pr; pr = findPair(r.hand)) g.pair(r.id, pr[0].id, pr[1].id);
    expect(g.endTurn(r.id).ok).toBe(true);
    const next = g.s.robberId!;
    g.player(next)!.auto = true;
    expect(g.waitingSteal()).toBe(true);
    expect(g.viewFor(next).stealAt).toBe(g.s.stealAt);
    expect(g.s.deadline! - g.s.stealAt!).toBe(g.s.settings.turnSeconds * 1000);
    expect(g.steal(next, 0).ok).toBe(false);
    expect(g.pendingAuto()).toEqual([]);
    expect(g.nextWakeup(60_000)).toBe(g.s.stealAt);
    advance(STEAL_WAIT_MS - 1);
    expect(g.steal(next, 0).ok).toBe(false);
    advance(1);
    expect(g.pendingAuto()).toEqual([next]);
    expect(g.steal(next, 0).ok).toBe(true);
    expect(g.s.stealAt).toBeNull();
    expect(g.viewFor(next).stealAt).toBeNull();
  });

  it('sin la cuenta atrás, se roba en cuanto empieza el turno', () => {
    const { g, advance } = setup(3, 5);
    expect(g.updateSettings('p0', { stealWait: false }).ok).toBe(true);
    g.start('p0');
    readyAll(g);
    expect(g.s.stealAt).toBeNull();
    expect(g.waitingSteal()).toBe(false);
    expect(g.s.deadline).not.toBeNull();
    // (solo esperan los dados, si los hubo)
    advance(DICE_MS * 8);
    expect(g.steal(g.s.robberId!, 0).ok).toBe(true);
  });

  it('la pausa también detiene la cuenta atrás', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    readyAll(g);
    const at = g.s.stealAt!;
    expect(g.requestPause('p0').ok).toBe(true);
    advance(10_000);
    expect(g.resume('p0').ok).toBe(true);
    expect(g.s.stealAt).toBe(at + 10_000);
  });
});

describe('pausa de los dados', () => {
  it('nadie juega mientras se ven los dados, y el turno no pierde ese tiempo', () => {
    // buscar una semilla donde haya empate y se tiren dados
    for (let seed = 1; seed < 400; seed++) {
      const { g, advance } = setup(3, seed);
      g.start('p0');
      g.s.players.forEach((p) => (p.auto = true));
      let guard = 0;
      while (g.s.phase === 'prep' && guard++ < 200) g.autoStep(g.pendingAuto()[0]);
      const rolls = g.s.events.filter((e) => e.type === 'dice').length;
      if (!rolls) continue;
      expect(g.holding()).toBe(true);
      expect(g.pendingAuto()).toEqual([]);
      expect(g.steal(g.s.robberId!, 0).ok).toBe(false);
      // tras los dados, la cuenta atrás para robar; luego el tiempo del turno entero
      expect(g.s.stealAt! - g.s.holdUntil!).toBe(STEAL_WAIT_MS);
      expect(g.s.deadline! - g.s.stealAt!).toBe(g.s.settings.turnSeconds * 1000);
      // después de los dados, la revelación (quién empieza y a quién roba)
      advance(rolls * DICE_MS);
      expect(g.holding()).toBe(true);
      advance(REVEAL_MS);
      expect(g.holding()).toBe(false);
      expect(g.pendingAuto()).toEqual([]);
      advance(STEAL_WAIT_MS);
      expect(g.pendingAuto()).toEqual([g.s.robberId]);
      return;
    }
    throw new Error('ninguna semilla tiró dados');
  });
});

describe('cantidad de pares', () => {
  for (let n = 2; n <= 8; n++) {
    for (const pairs of PAIR_OPTIONS) {
      it(`${n} jugadores con ${pairs || 'auto'} pares reparte bien y termina`, () => {
        const { g, advance } = setup(n, n * 100 + pairs);
        g.updateSettings('p0', { pairs });
        expect(g.start('p0').ok).toBe(true);
        const plan = dealPlan(n, pairs);
        for (const p of g.s.players) {
          expect(p.hand.length).toBe(plan.hand);
          expect(p.hand.length % 2).toBe(1);
          expect(p.hand.length).toBeGreaterThanOrEqual(3);
        }
        expect(g.s.pile.length).toBe(plan.pile);
        expect(g.s.pile.length).toBeGreaterThanOrEqual(n);
        const total = totalCards(g);
        expect(total).toBe((plan.kinds + 1) * 2);
        g.s.players.forEach((p) => (p.auto = true));
        let guard = 0;
        while (g.s.phase !== 'over' && guard++ < 20000) {
          if (g.holding() || g.waitingSteal()) advance(DICE_MS * 8);
          g.autoStep(g.pendingAuto()[0]);
          expect(totalCards(g)).toBe(total);
        }
        expect(g.s.phase).toBe('over');
      });
    }
  }
  it('automático coincide con la tabla', () => {
    for (let n = 2; n <= 8; n++) expect(dealPlan(n).hand).toBe(DECK_TABLE[n].hand);
  });
});

describe('estilo de La Peste', () => {
  it('cada Peste lleva el estilo de quien la recibe primero; la de la lavadora sale básica', () => {
    let found = false;
    for (let seed = 1; seed < 40 && !found; seed++) {
      let t = 0;
      const g = new Game('TEST', rng(seed), () => t);
      for (let i = 0; i < 3; i++) g.join({ id: `p${i}`, name: `P${i}`, avatar: '🧦', cosmetics: { ...cos, peste: `skin${i}` } });
      g.start('p0');
      for (const p of g.s.players) {
        for (const c of p.hand) if (c.kind === PESTE_ID) expect(c.skin).toBe(p.cosmetics.peste);
      }
      const inPile = g.s.pile.filter((c) => c.kind === PESTE_ID);
      for (const c of inPile) expect(c.skin).toBeUndefined();
      if (inPile.length) found = true;
      t += 1;
    }
    expect(found).toBe(true);
  });
});

describe('sala de espera: Listo y cuenta regresiva', () => {
  it('no empieza hasta que todos marcan Listo y luego espera 3 segundos', () => {
    const { g, advance } = setup(3);
    expect(g.requestStart('p0').ok).toBe(false); // p1 y p2 no están listos
    g.setLobbyReady('p1', true);
    expect(g.requestStart('p0').ok).toBe(false);
    g.setLobbyReady('p2', true);
    expect(g.requestStart('p0').ok).toBe(true);
    expect(g.s.startAt).not.toBeNull();
    advance(START_COUNTDOWN_MS - 10);
    g.tick();
    expect(g.s.phase).toBe('lobby');
    advance(20);
    g.tick();
    expect(g.s.phase).toBe('prep');
    // en la siguiente ronda hay que volver a marcar Listo
    for (const p of g.s.players) expect(p.lobbyReady).toBe(false);
  });

  it('si alguien se desmarca, se cancela la cuenta', () => {
    const { g } = setup(2);
    g.setLobbyReady('p1', true);
    g.requestStart('p0');
    g.setLobbyReady('p1', false);
    expect(g.s.startAt).toBeNull();
  });

  it('los bots siempre están listos', () => {
    const { g } = setup(1);
    g.addBot('p0');
    expect(g.requestStart('p0').ok).toBe(true);
  });
});

describe('pausas', () => {
  it('detiene el juego, corre el reloj y descuenta el tiempo de quien pausó', () => {
    const { g, advance } = setup(3);
    g.start('p0');
    const deadline = g.s.deadline!;
    expect(g.requestPause('p1').ok).toBe(true);
    expect(g.ready('p0').ok).toBe(false);
    expect(g.pendingAuto()).toEqual([]);
    advance(30_000);
    expect(g.tick()).toBe(false);
    expect(g.resume('p2').ok).toBe(false); // solo quien pausó (o el anfitrión)
    expect(g.resume('p1').ok).toBe(true);
    expect(g.s.pause).toBeNull();
    expect(g.s.deadline).toBe(deadline + 30_000);
    const p1 = g.player('p1')!;
    expect(p1.pauseMsLeft).toBe(120_000 - 30_000);
    expect(p1.pausesLeft).toBe(MAX_PAUSES - 1);
  });

  it('el reloj de la ronda no cuenta las pausas', () => {
    const { g, advance } = setup(3);
    advance(5_000);
    g.start('p0');
    expect(g.s.clock).toEqual({ start: 5_000, paused: 0, end: null });
    advance(10_000);
    g.requestPause('p1');
    advance(20_000);
    g.resume('p1');
    expect(g.s.clock!.paused).toBe(20_000);
    expect(g.viewFor('p0').clock).toEqual({ start: 5_000, paused: 20_000, end: null });
  });

  it('se reanuda sola al acabarse el tiempo y no deja pausar más', () => {
    const { g, advance } = setup(2);
    g.updateSettings('p0', { pauseSeconds: 60 });
    g.start('p0');
    g.requestPause('p1');
    advance(61_000);
    expect(g.tick()).toBe(true);
    expect(g.s.pause).toBeNull();
    expect(g.player('p1')!.pauseMsLeft).toBe(0);
    expect(g.requestPause('p1').ok).toBe(false);
  });

  it('máximo 3 pausas por ronda', () => {
    const { g, advance } = setup(2);
    g.start('p0');
    for (let i = 0; i < MAX_PAUSES; i++) {
      expect(g.requestPause('p1').ok).toBe(true);
      advance(1000);
      g.resume('p1');
    }
    expect(g.requestPause('p1').ok).toBe(false);
  });

  it('sin pausas si el anfitrión las desactiva', () => {
    const { g } = setup(2);
    g.updateSettings('p0', { pauseSeconds: 0 });
    g.start('p0');
    expect(g.requestPause('p1').ok).toBe(false);
  });
});

describe('estadísticas de la sala', () => {
  it('cuenta rondas jugadas y veces que alguien se quedó con La Peste', () => {
    const { g, advance } = setup(3);
    g.start('p0');
    for (const p of g.s.players) p.auto = true;
    for (let i = 0; i < 20000 && g.s.phase !== 'over'; i++) {
      if (g.holding() || g.waitingSteal()) advance(DICE_MS * 8);
      g.autoStep(g.pendingAuto()[0]);
    }
    expect(g.s.phase).toBe('over');
    for (const p of g.s.players) expect(p.games).toBe(1);
    expect(g.s.players.reduce((a, p) => a + p.losses, 0)).toBe(g.s.loserId ? 1 : 0);
  });
});

describe('asientos', () => {
  const ids = (g: Game) => g.s.players.map((p) => p.id);

  it('el anfitrión mueve jugadores de silla en la sala', () => {
    const { g } = setup(4);
    expect(g.moveSeat('p0', 'p3', -1).ok).toBe(true);
    expect(ids(g)).toEqual(['p0', 'p1', 'p3', 'p2']);
    expect(g.moveSeat('p0', 'p0', 1).ok).toBe(true);
    expect(ids(g)).toEqual(['p1', 'p0', 'p3', 'p2']);
  });

  it('no deja mover fuera de la mesa, ni a quien no es anfitrión, ni en plena partida', () => {
    const { g } = setup(3);
    expect(g.moveSeat('p0', 'p0', -1).ok).toBe(false);
    expect(g.moveSeat('p0', 'p2', 1).ok).toBe(false);
    expect(g.moveSeat('p1', 'p2', -1).ok).toBe(false);
    expect(g.moveSeat('p0', 'nadie', 1).ok).toBe(false);
    g.start('p0');
    expect(g.moveSeat('p0', 'p2', -1).ok).toBe(false);
    expect(ids(g)).toEqual(['p0', 'p1', 'p2']);
  });

  it('en orden, la ronda respeta las sillas; al azar, las mezcla', () => {
    const a = setup(6);
    a.g.moveSeat('p0', 'p5', -1);
    const before = ids(a.g);
    a.g.start('p0');
    expect(ids(a.g)).toEqual(before);

    const b = setup(6, 7);
    b.g.updateSettings('p0', { randomSeats: true });
    expect(b.g.s.settings.randomSeats).toBe(true);
    b.g.start('p0');
    expect([...ids(b.g)].sort()).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5']);
    expect(ids(b.g)).not.toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5']);
  });
});

describe('derrota segura: no se espera a que la acepte', () => {
  const peste = (id: string) => ({ id, kind: PESTE_ID });
  const sock = (id: string, kind = 'dino') => ({ id, kind });

  function inTurn(n: number, seed = 3) {
    const { g, advance } = setup(n, seed);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8);
    expect(g.s.phase).toBe('turn');
    return g;
  }

  it('si le robas su último calcetín al único rival y te quedas con La Peste, la ronda termina ya', () => {
    const g = inTurn(3);
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    // el tercero ya salió; el ladrón tiene La Peste y le roba al rival su último calcetín
    for (const p of g.s.players) if (p !== r && p !== v) {
      p.hand = [];
      p.out = true;
      p.place = 1;
    }
    r.hand = [peste('pz'), sock('a1')];
    v.hand = [sock('a2')];
    expect(g.steal(r.id, 0).ok).toBe(true);
    expect(v.out).toBe(true);
    expect(g.s.phase).toBe('over');
    expect(g.s.loserId).toBe(r.id);
  });

  it('si al único rival solo le queda La Peste, se roba sola y pierdes sin poder postergarlo', () => {
    const g = inTurn(2);
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    // r roba, guarda su par y se queda solo con La Peste: el siguiente ladrón (v) está obligado a robársela
    r.hand = [peste('pz'), sock('a1')];
    v.hand = [sock('a2'), sock('b1', 'rana'), sock('b2', 'rana')];
    expect(g.steal(r.id, 0).ok).toBe(true); // r se lleva a2
    expect(g.pair(r.id, 'a1', 'a2').ok).toBe(true);
    expect(g.endTurn(r.id).ok).toBe(true);
    // ahora roba v y a r solo le queda La Peste: el robo es automático y v pierde
    expect(g.s.phase).toBe('over');
    expect(g.s.loserId).toBe(v.id);
    expect(r.out).toBe(true);
    expect(g.s.events.some((e) => e.type === 'steal' && e.robber === v.id && e.kind === PESTE_ID)).toBe(true);
  });

  it('si el que queda solo no tiene La Peste (sigue en la lavadora), puede seguir jugando', () => {
    const g = inTurn(3, 9);
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    for (const p of g.s.players) if (p !== r && p !== v) {
      p.hand = [];
      p.out = true;
      p.place = 1;
    }
    r.hand = [sock('a1')];
    v.hand = [sock('a2')];
    g.s.pile = [peste('pz'), ...g.s.pile];
    expect(g.steal(r.id, 0).ok).toBe(true);
    expect(g.s.phase).toBe('turn');
    expect(g.pair(r.id, 'a1', 'a2').ok).toBe(true);
    expect(g.s.phase).toBe('over');
    expect(g.s.loserId).toBe(null);
  });
});

describe('ceder el anfitrión', () => {
  it('el anfitrión se lo pasa a otro jugador y deja de mandar', () => {
    const { g } = setup(3);
    expect(g.s.hostId).toBe('p0');
    expect(g.giveHost('p0', 'p2').ok).toBe(true);
    expect(g.s.hostId).toBe('p2');
    expect(g.updateSettings('p0', { turnSeconds: 30 }).ok).toBe(false);
    expect(g.giveHost('p0', 'p1').ok).toBe(false);
  });

  it('no se cede a un bot, a uno desconectado, a uno que no está ni a uno mismo', () => {
    const { g } = setup(3);
    g.addBot('p0');
    const bot = g.s.players.find((p) => p.bot)!;
    expect(g.giveHost('p0', bot.id).ok).toBe(false);
    g.setConnected('p1', false);
    expect(g.giveHost('p0', 'p1').ok).toBe(false);
    expect(g.giveHost('p0', 'nadie').ok).toBe(false);
    expect(g.giveHost('p0', 'p0').ok).toBe(false);
    expect(g.giveHost('p2', 'p0').ok).toBe(false);
    expect(g.s.hostId).toBe('p0');
  });
});

describe('cada ronda empieza en desorden', () => {
  it('no se conserva la forma elegida en la ronda anterior', () => {
    const { g } = setup(3);
    g.setLayout('p1', 'libre');
    g.setLayout('p2', 'fila');
    expect(g.start('p0').ok).toBe(true);
    for (const p of g.s.players) expect(p.layout).toBe('desorden');
    g.setLayout('p1', 'libre');
    g.s.phase = 'over';
    expect(g.start('p0').ok).toBe(true);
    expect(g.s.players.find((p) => p.id === 'p1')!.layout).toBe('desorden');
  });
});

describe('estilos de los bots', () => {
  it('usa los estilos que manda quien lo añade, o los básicos si no manda ninguno', () => {
    const { g } = setup(1);
    g.addBot('p0', { back: 'galaxia', frame: 'fuego', peste: 'pirata', fondo: 'nocturno' });
    g.addBot('p0');
    const [a, b] = g.s.players.filter((p) => p.bot);
    expect(a.cosmetics).toEqual({ back: 'galaxia', frame: 'fuego', peste: 'pirata', fondo: 'nocturno' });
    expect(b.cosmetics.back).toBe('cesto');
  });
});

describe('espectadores', () => {
  it('quien entra a mirar no se sienta, ni en la siguiente ronda', () => {
    const { g } = setup(2);
    g.join({ id: 'w', name: 'W', avatar: '👀', cosmetics: cos, watch: true });
    expect(g.s.spectators.map((p) => p.id)).toEqual(['w']);
    g.setLobbyReady('p1', true);
    expect(g.start('p0').ok).toBe(true);
    expect(g.s.players.some((p) => p.id === 'w')).toBe(false);
    expect(g.viewFor('w').spectator).toBe(true);
    expect(g.viewFor('w').hand).toEqual([]);
  });

  it('al pedir jugar se sienta ya en la sala, o en la siguiente ronda si hay partida', () => {
    const { g } = setup(2);
    g.join({ id: 'w', name: 'W', avatar: '👀', cosmetics: cos, watch: true });
    expect(g.sit('w').ok).toBe(true);
    expect(g.s.players.some((p) => p.id === 'w')).toBe(true);

    const b = setup(2).g;
    b.start('p0');
    b.join({ id: 'w', name: 'W', avatar: '👀', cosmetics: cos, watch: true });
    b.sit('w');
    expect(b.s.spectators[0].watching).toBe(false);
  });

  it('el que mira no cuenta para empezar ni hereda el anfitrión si hay jugadores', () => {
    const { g } = setup(1);
    g.join({ id: 'w', name: 'W', avatar: '👀', cosmetics: cos, watch: true });
    expect(g.requestStart('p0').ok).toBe(false);
    g.join({ id: 'p1', name: 'P1', avatar: '🐸', cosmetics: cos });
    g.leave('p0');
    expect(g.s.hostId).toBe('p1');
  });

  it('con espectadores apagados, entrar a mirar es entrar a jugar', () => {
    const { g } = setup(2);
    g.updateSettings('p0', { spectate: false });
    g.join({ id: 'w', name: 'W', avatar: '👀', cosmetics: cos, watch: true });
    expect(g.s.players.some((p) => p.id === 'w')).toBe(true);
  });
});

describe('radio', () => {
  it('el anfitrión la enciende y la apaga', () => {
    const { g } = setup(2);
    expect(g.updateSettings('p0', { radio: false }).ok).toBe(true);
    expect(g.s.settings.radio).toBe(false);
    expect(g.updateSettings('p1', { radio: true }).ok).toBe(false);
    g.updateSettings('p0', { radio: true });
    expect(g.viewFor('p1').settings.radio).toBe(true);
  });
});

describe('mazo de pares dobles', () => {
  it('con más de 4 jugadores, por defecto cada diseño trae 2 pares (la mitad de diseños)', () => {
    const { g } = setup(5);
    expect(g.s.settings.distinct).toBe(false);
    expect(g.start('p0').ok).toBe(true);
    const all = [...g.s.players.flatMap((p) => p.hand), ...g.s.pile];
    const count = new Map<string, number>();
    for (const c of all) count.set(c.kind, (count.get(c.kind) ?? 0) + 1);
    expect(count.get(PESTE_ID)).toBe(2);
    const kinds = DECK_TABLE[5].kinds;
    const designs = [...count.keys()].filter((k) => k !== PESTE_ID);
    expect(designs.length).toBe(Math.ceil(kinds / 2));
    // todos tienen 4 cartas, salvo uno con 2 si los pares son impares
    const twos = designs.filter((k) => count.get(k) === 2).length;
    expect(twos).toBe(kinds % 2);
    expect(designs.every((k) => count.get(k) === 4 || count.get(k) === 2)).toBe(true);
  });

  it('«pares diferentes» viene activado con 4 jugadores o menos y se ajusta al entrar o salir', () => {
    const { g } = setup(4);
    expect(g.s.settings.distinct).toBe(true);
    g.join({ id: 'p4', name: 'P4', avatar: '🧦', cosmetics: cos });
    expect(g.s.settings.distinct).toBe(false);
    g.leave('p4');
    expect(g.s.settings.distinct).toBe(true);
  });

  it('si el anfitrión lo cambia a mano, ya no se ajusta solo', () => {
    const { g } = setup(4);
    g.updateSettings('p0', { distinct: false });
    g.join({ id: 'p4', name: 'P4', avatar: '🧦', cosmetics: cos });
    g.leave('p4');
    expect(g.s.settings.distinct).toBe(false);
    g.updateSettings('p0', { distinct: true });
    g.addBot('p0');
    g.addBot('p0');
    expect(g.s.settings.distinct).toBe(true);
  });

  it('con «pares diferentes» cada diseño sale una sola vez', () => {
    const { g } = setup(4);
    g.updateSettings('p0', { distinct: true });
    g.start('p0');
    const all = [...g.s.players.flatMap((p) => p.hand), ...g.s.pile];
    const count = new Map<string, number>();
    for (const c of all) count.set(c.kind, (count.get(c.kind) ?? 0) + 1);
    expect([...count.values()].every((n) => n === 2)).toBe(true);
  });
});

describe('el anfitrión termina la partida', () => {
  it('todos vuelven a la sala sin cartas y solo el anfitrión puede hacerlo', () => {
    const { g } = setup(3);
    g.start('p0');
    expect(g.abort('p1').ok).toBe(false);
    expect(g.abort('p0').ok).toBe(true);
    expect(g.s.phase).toBe('lobby');
    expect(g.s.pile.length).toBe(0);
    for (const p of g.s.players) expect(p.hand.length).toBe(0);
    expect(g.abort('p0').ok).toBe(false);
    expect(g.start('p0').ok).toBe(true);
  });
});

describe('ausentes', () => {
  it('quien se desconecta sigue en la sala mientras haya alguien conectado', () => {
    const { g, advance } = setup(3);
    g.start('p0');
    g.setConnected('p1', false);
    advance(10 * 60_000);
    expect(g.expireDisconnected(60_000)).toBe(false);
    expect(g.s.players.find((p) => p.id === 'p1')!.left).toBe(false);
    // vuelve y sigue con sus cartas
    g.join({ id: 'p1', name: 'P1', avatar: '🧦', cosmetics: cos });
    expect(g.s.players.find((p) => p.id === 'p1')!.connected).toBe(true);
  });

  it('si no queda nadie conectado, todos salen después del tiempo de gracia', () => {
    const { g, advance } = setup(2);
    g.setConnected('p0', false);
    advance(30_000);
    g.setConnected('p1', false);
    advance(40_000);
    expect(g.expireDisconnected(60_000)).toBe(false);
    advance(30_000);
    expect(g.expireDisconnected(60_000)).toBe(true);
    expect(g.s.players.length).toBe(0);
  });

  it('un ausente juega en automático la ronda que empieza sin él', () => {
    const { g } = setup(3);
    g.setConnected('p2', false);
    g.start('p0');
    expect(g.s.players.find((p) => p.id === 'p2')!.auto).toBe(true);
  });
});

describe('calcetín favorito', () => {
  it('a veces entra, pero nunca ocupa más de la mitad del mazo', () => {
    const favs = ['unicornio', 'taco', 'rana', 'gamer', 'nube', 'dino', 'pulpo', 'cactus'];
    let hits = 0;
    let total = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const kinds = deckKinds(10, false, rng(seed), favs);
      const designs = [...new Set(kinds)];
      expect(designs.length).toBe(5);
      const fav = designs.filter((d) => favs.includes(d)).length;
      hits += fav;
      total++;
      // los que no son favoritos se sortean entre 31, así que alguno puede coincidir por azar
      expect(fav).toBeLessThanOrEqual(5);
    }
    // con 8 favoritos y tope de 2 por partida, en promedio entra al menos uno
    expect(hits / total).toBeGreaterThan(1.2);
  });

  it('un favorito sale bastante más que un calcetín cualquiera', () => {
    let fav = 0;
    for (let seed = 1; seed <= 400; seed++) if (deckKinds(10, false, rng(seed), ['pina']).includes('pina')) fav++;
    // sin favorito: 5/31 ≈ 16 %; con favorito: 50 % + el resto ≈ 58 %
    expect(fav / 400).toBeGreaterThan(0.45);
  });

  it('un favorito que no existe no rompe nada', () => {
    const kinds = deckKinds(10, true, rng(3), ['nada', 'tampoco']);
    expect(new Set(kinds).size).toBe(10);
  });
});

describe('épicas y legendarias en el mazo', () => {
  it('las épicas salen, pero menos que las normales', () => {
    let epic = 0;
    let normal = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const kinds = new Set(deckKinds(30, true, rng(seed)));
      if (kinds.has('dragon')) epic++;
      if (kinds.has('fresita')) normal++;
    }
    expect(epic).toBeGreaterThan(10);
    expect(epic).toBeLessThan(normal);
  });

  it('una legendaria solo sale si alguien de la mesa la ganó', () => {
    let without = 0;
    let withIt = 0;
    for (let seed = 1; seed <= 300; seed++) {
      if (deckKinds(10, true, rng(seed)).includes('corona')) without++;
      if (deckKinds(10, true, rng(seed), [], ['corona']).includes('corona')) withIt++;
    }
    expect(without).toBe(0);
    expect(withIt).toBeGreaterThan(5);
  });

  it('una legendaria ajena no se cuela como favorito', () => {
    for (let seed = 1; seed <= 50; seed++) expect(deckKinds(10, true, rng(seed), ['perdido'])).not.toContain('perdido');
  });
});

describe('calcetín ofrecido', () => {
  const seenOffer = (g: Game, who: string) => g.viewFor('p0').players.find((p) => p.id === who)!.offer;

  it('sigue a la carta aunque reordenes o barajes, y se quita al tocarla otra vez', () => {
    const { g } = setup(3);
    g.start('p0');
    const p1 = g.s.players[1];
    const card = p1.hand[2];
    expect(g.offerCard('p1', 2, card.id).ok).toBe(true);
    g.reorder('p1', [...p1.hand].reverse().map((c) => c.id));
    expect(seenOffer(g, 'p1')).toBe(p1.hand.findIndex((c) => c.id === card.id));
    g.shuffleHand('p1');
    expect(seenOffer(g, 'p1')).toBe(p1.hand.findIndex((c) => c.id === card.id));
    g.offerCard('p1', null, card.id);
    expect(seenOffer(g, 'p1')).toBeNull();
  });

  it('el id manda sobre el índice (si justo te robaron, no se marca otra carta)', () => {
    const { g } = setup(3);
    g.start('p0');
    g.offerCard('p1', 0, 'no-existe');
    expect(seenOffer(g, 'p1')).toBeNull();
  });

  it('si guardas en un par el calcetín ofrecido, deja de estar ofrecido', () => {
    const { g } = setup(3);
    g.start('p0');
    const p1 = g.s.players[1];
    const pr = findPair(p1.hand)!;
    g.offerCard('p1', null, pr[0].id);
    g.pair('p1', pr[0].id, pr[1].id);
    expect(seenOffer(g, 'p1')).toBeNull();
  });
});

describe('ofrecer desde tu turno', () => {
  it('lo marcas antes de terminar y quien te roba después lo ve en su sitio', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8);
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    r.hand = [{ id: 'o1', kind: 'rana' }, { id: 'x1', kind: 'gato' }, { id: 'x2', kind: 'perro' }];
    v.hand = [{ id: 'm2', kind: 'dino' }, { id: 'o2', kind: 'pato' }];
    g.s.pile.unshift({ id: 'w1', kind: 'rana' });
    expect(g.steal(r.id, 0).ok).toBe(true);
    // en tu turno, después de robar: marcas uno
    expect(g.offerCard(r.id, null, 'x2').ok).toBe(true);
    expect(g.draw(r.id).ok).toBe(true);
    expect(g.pair(r.id, 'o1', 'w1').ok).toBe(true);
    expect(g.endTurn(r.id).ok).toBe(true);
    // ahora te roban a ti: el siguiente ladrón ve el ofrecido en la posición correcta
    expect(g.s.victimId).toBe(r.id);
    const thief = g.s.robberId!;
    const seen = g.viewFor(thief).players.find((p) => p.id === r.id)!;
    expect(seen.offer).toBe(r.hand.findIndex((c) => c.id === 'x2'));
    // te roban otro calcetín: la marca se va (no se queda pegada para la próxima)
    expect(g.arrangeReady(r.id).ok).toBe(true);
    const other = r.hand.findIndex((c) => c.id !== 'x2');
    expect(g.steal(thief, other).ok).toBe(true);
    expect(g.viewFor(thief).players.find((p) => p.id === r.id)!.offer).toBeNull();
  });

  it('si tocas justo cuando te roban ese calcetín, no se marca otro', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8 + STEAL_WAIT_MS + 10);
    const r = g.s.robberId!;
    const v = g.player(g.s.victimId)!;
    const target = v.hand[0].id;
    expect(g.steal(r, 0).ok).toBe(true);
    // el toque llega tarde, con el índice 0 (que ahora es otra carta) y el id de la robada
    g.offerCard(v.id, 0, target);
    expect(g.viewFor(r).players.find((p) => p.id === v.id)!.offer).toBeNull();
  });
});

describe('ordenar la mano antes de que te roben', () => {
  /** Turnos empezados, sin dados de por medio. */
  function turns(seed = 5) {
    const { g, advance } = setup(3, seed);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8);
    return { g, advance };
  }

  it('quien va a ser robado tiene su ventana; con «Listo» ya le pueden robar', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    readyAll(g);
    const hold = g.s.holdUntil ?? 0;
    const start = Math.max(hold, 0);
    expect(g.s.stealAt! - start).toBe(15_000);
    advance(Math.max(0, hold) + 1000);
    const r = g.s.robberId!;
    const v = g.s.victimId!;
    expect(g.steal(r, 0).ok).toBe(false);
    // solo el robado puede decir que terminó
    expect(g.arrangeReady(r).ok).toBe(false);
    expect(g.arrangeReady(v).ok).toBe(true);
    expect(g.waitingSteal()).toBe(false);
    expect(g.s.deadline! - g.s.stealAt!).toBe(g.s.settings.turnSeconds * 1000);
    expect(g.s.events.at(-1)).toMatchObject({ type: 'arranged', id: v });
    expect(g.steal(r, 0).ok).toBe(true);
  });

  it('con los calcetines ya en la mesa, el robado no puede cambiarlos de lugar (barajar sí)', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    readyAll(g);
    advance(Math.max(0, g.s.holdUntil ?? 0) + 1000);
    const v = g.player(g.s.victimId)!;
    const rev = () => [...v.hand].reverse().map((c) => c.id);
    expect(g.reorder(v.id, rev()).ok).toBe(true);
    g.arrangeReady(v.id);
    expect(g.reorder(v.id, rev()).ok).toBe(false);
    expect(g.shuffleHand(v.id).ok).toBe(true);
    // los demás sí ordenan su cesto
    const other = g.s.players.find((p) => p.id !== v.id && p.id !== g.s.robberId)!;
    expect(g.reorder(other.id, [...other.hand].reverse().map((c) => c.id)).ok).toBe(true);
  });

  it('si se acaba el tiempo se roba igual, como esté la mano', () => {
    const { g, advance } = turns();
    advance(15_000);
    expect(g.waitingSteal()).toBe(false);
    expect(g.steal(g.s.robberId!, 0).ok).toBe(true);
  });

  it('a un bot (o a quien juega en automático) solo se le espera la cuenta corta', () => {
    const { g, advance } = setup(3, 5);
    g.start('p0');
    g.s.players.forEach((p) => (p.auto = true));
    readyAll(g);
    advance(DICE_MS * 8);
    const r = g.player(g.s.robberId)!;
    g.steal(r.id, 0);
    for (let pr = findPair(r.hand); pr; pr = findPair(r.hand)) g.pair(r.id, pr[0].id, pr[1].id);
    if (g.mustDraw()) g.draw(r.id);
    for (let pr = findPair(r.hand); pr; pr = findPair(r.hand)) g.pair(r.id, pr[0].id, pr[1].id);
    if (g.s.phase !== 'turn') return;
    g.endTurn(r.id);
    if (g.s.phase !== 'turn') return;
    expect(g.s.stealAt! - (g as unknown as { now(): number }).now()).toBe(STEAL_WAIT_MS);
  });

  it('el anfitrión elige el tiempo; 0 es sin ventana', () => {
    const { g } = setup(3, 5);
    expect(ARRANGE_OPTIONS).toContain(15);
    expect(g.updateSettings('p0', { arrangeSeconds: 7 }).ok).toBe(true);
    expect(g.s.settings.arrangeSeconds).toBe(15);
    expect(g.updateSettings('p0', { arrangeSeconds: 0 }).ok).toBe(true);
    g.start('p0');
    readyAll(g);
    expect(g.s.stealAt).toBeNull();
  });

  it('en forma libre se guarda el giro, y barajar cambia los calcetines pero no los lugares', () => {
    const { g } = turns();
    const v = g.player(g.s.victimId)!;
    expect(g.setLayout(v.id, 'libre').ok).toBe(true);
    const pos: Record<string, number[]> = {};
    v.hand.forEach((c, i) => (pos[c.id] = [i / 10, 0.5, i === 0 ? 400 : 0]));
    expect(g.arrange(v.id, pos).ok).toBe(true);
    // 400° es lo mismo que 40°; sin giro no se guarda el tercer número
    expect(v.free[v.hand[0].id]).toEqual([0, 0.5, 40]);
    expect(v.free[v.hand[1].id]).toEqual([0.1, 0.5]);
    const spots = JSON.stringify(g.viewFor(g.s.robberId!).players.find((p) => p.id === v.id)!.free);
    const before = v.hand.map((c) => c.id).join();
    for (let i = 0; i < 5 && v.hand.map((c) => c.id).join() === before; i++) g.shuffleHand(v.id);
    expect(v.hand.map((c) => c.id).join()).not.toBe(before);
    // quien roba ve los mismos lugares, en el mismo orden
    expect(JSON.stringify(g.viewFor(g.s.robberId!).players.find((p) => p.id === v.id)!.free)).toBe(spots);
  });
});

describe('el turno pasa cuando quien robó pulsa «¡Listo!»', () => {
  /** Hasta el momento de robar (el robado dice «Listo» enseguida). */
  function toSteal(seed: number) {
    const { g, advance } = setup(3, seed);
    g.start('p0');
    readyAll(g);
    advance(DICE_MS * 8 + REVEAL_MS);
    g.arrangeReady(g.s.victimId!);
    return { g, advance };
  }
  /** Roba, guarda pares y saca de la lavadora si toca: ya no le queda nada. */
  function finishTurn(g: Game, r: string) {
    g.steal(r, 0);
    const p = g.player(r)!;
    for (let pr = findPair(p.hand); pr; pr = findPair(p.hand)) g.pair(r, pr[0].id, pr[1].id);
    if (g.mustDraw()) g.draw(r);
    for (let pr = findPair(p.hand); pr; pr = findPair(p.hand)) g.pair(r, pr[0].id, pr[1].id);
  }

  it('aunque ya no le quede nada, el turno no pasa solo: espera a «¡Listo!»', () => {
    let checked = 0;
    for (let seed = 1; seed < 40 && checked < 5; seed++) {
      const { g, advance } = toSteal(seed);
      const r = g.s.robberId!;
      finishTurn(g, r);
      if (g.s.phase !== 'turn' || g.s.robberId !== r) continue;
      expect(g.turnDone()).toBe(true);
      advance(3000);
      g.tick();
      expect(g.s.robberId).toBe(r);
      expect(g.endTurn(r).ok).toBe(true);
      expect(g.s.robberId).not.toBe(r);
      expect(g.s.victimId).toBe(r); // ahora le roban a él: le toca acomodar su mano
      expect(g.s.step).toBe('steal');
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('con pares por guardar o la lavadora pendiente no puede terminar', () => {
    let checked = 0;
    for (let seed = 1; seed < 60 && checked < 3; seed++) {
      const { g } = toSteal(seed);
      const r = g.s.robberId!;
      g.steal(r, 0);
      if (g.s.phase !== 'turn') continue;
      if (findPair(g.player(r)!.hand) || g.mustDraw()) {
        expect(g.turnDone()).toBe(false);
        expect(g.endTurn(r).ok).toBe(false);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('si se le acaba el tiempo sin pulsar «¡Listo!», pasa sin contarlo como ausencia', () => {
    for (let seed = 1; seed < 60; seed++) {
      const { g, advance } = toSteal(seed);
      const r = g.s.robberId!;
      finishTurn(g, r);
      if (g.s.phase !== 'turn' || g.s.robberId !== r || !g.turnDone()) continue;
      advance(g.s.deadline! - advance(0) + 1); // advance(0) = la hora actual
      expect(g.tick()).toBe(true);
      expect(g.s.robberId).not.toBe(r);
      expect(g.player(r)!.timeouts).toBe(0);
      expect(g.player(r)!.auto).toBe(false);
      return;
    }
    throw new Error('ninguna semilla sirvió');
  });
});

describe('revelación al empezar los turnos', () => {
  it('nadie roba durante la revelación y la vista dice hasta cuándo dura', () => {
    const { g, advance } = setup(3, 7);
    g.start('p0');
    readyAll(g);
    expect(g.s.phase).toBe('turn');
    const v = g.viewFor('p0');
    expect(v.holdUntil).toBe(g.s.holdUntil);
    expect(g.holding()).toBe(true);
    expect(g.steal(g.s.robberId!, 0).ok).toBe(false);
    advance(g.s.holdUntil! + 1);
    expect(g.holding()).toBe(false);
    expect(g.viewFor('p0').holdUntil).toBeNull();
  });
});

describe('los bots dudan antes de robar', () => {
  it('apuntan a uno o dos calcetines antes de llevarse uno, paso a paso', () => {
    let checked = 0;
    for (let seed = 1; seed < 30 && checked < 5; seed++) {
      const { g, advance } = setup(1, seed);
      g.addBot('p0');
      g.addBot('p0');
      g.start('p0');
      readyAll(g);
      for (let i = 0; i < 200 && g.s.phase === 'prep'; i++) {
        const ids = g.pendingAuto();
        if (!ids.length) break;
        g.autoStep(ids[0]);
      }
      advance(DICE_MS * 8 + REVEAL_MS + 20000);
      const r = g.player(g.s.robberId);
      const v = g.player(g.s.victimId);
      if (g.s.phase !== 'turn' || g.s.step !== 'steal' || !r?.bot || !v || v.hand.length < 3) continue;
      const aims: (number | null)[] = [];
      let steps = 0;
      while (g.s.step === 'steal' && steps < 10) {
        expect(g.autoStep(r.id)).toBe(true);
        steps++;
        if (g.s.step === 'steal') aims.push(g.s.aim);
      }
      expect(g.s.step).toBe('act');
      // 1 o 2 dudas + el elegido, y después el robo
      expect(steps).toBeGreaterThanOrEqual(3);
      expect(steps).toBeLessThanOrEqual(4);
      expect(aims.every((a) => a !== null)).toBe(true);
      expect(new Set(aims).size).toBe(aims.length);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });
});
