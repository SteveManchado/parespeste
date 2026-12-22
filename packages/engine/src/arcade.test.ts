import { describe, expect, it } from 'vitest';
import { DICE_MS, DECK_TABLE, Game, ITEM_RATE_OPTIONS, ITEM_SCENE_MS, itemChance, PESTE_ID, dealPlan, findPair, type Card, type GameEvent, type ItemKind } from './index';

// Modo arcade: suavizantes que salen de la lavadora (ver art-src/PLAN-arcade.md).

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const cos = { back: 'cesto', frame: 'none', peste: 'clasica' };

function setup(n: number, seed = 1, mode: 'arcade' | 'clasico' = 'arcade') {
  let t = 0;
  const g = new Game('TEST', rng(seed), () => t);
  for (let i = 0; i < n; i++) {
    g.join({ id: `p${i}`, name: `P${i}`, avatar: '🧦', cosmetics: cos });
    if (i === 0) g.updateSettings('p0', { maxPlayers: 8, mode });
  }
  return { g, advance: (ms: number) => (t += ms) };
}

function readyAll(g: Game) {
  g.s.players.forEach((p) => {
    for (let pr = findPair(p.hand); pr; pr = findPair(p.hand)) g.pair(p.id, pr[0].id, pr[1].id);
    g.ready(p.id);
  });
}

/** Empieza los turnos y deja pasar los dados y la cuenta atrás. */
function toTurns(n: number, seed = 1) {
  const s = setup(n, seed);
  s.g.start('p0');
  readyAll(s.g);
  s.advance(DICE_MS * 10);
  return s;
}

function totalCards(g: Game) {
  return g.s.players.reduce((a, p) => a + p.hand.length + p.pairs * 2, 0) + g.s.pile.length;
}

/** Cada calcetín aparece un número par de veces (sin contar los pares guardados) y hay 2 Pestes. */
function parityOk(g: Game) {
  const count = new Map<string, number>();
  for (const c of [...g.s.players.flatMap((p) => p.hand), ...g.s.pile]) count.set(c.kind, (count.get(c.kind) ?? 0) + 1);
  const pestes = count.get(PESTE_ID) ?? 0;
  count.delete(PESTE_ID);
  return pestes === 2 && [...count.values()].every((v) => v % 2 === 0);
}

const sock = (id: string, kind: string): Card => ({ id, kind });

describe('arcade: reparto', () => {
  for (let n = 2; n <= 8; n++) {
    it(`con ${n} jugadores cada uno recibe 2 calcetines menos y van a la lavadora`, () => {
      const { g } = setup(n);
      g.start('p0');
      const cfg = DECK_TABLE[n];
      for (const p of g.s.players) {
        expect(p.hand.length).toBe(cfg.hand - 2);
        expect(p.hand.length % 2).toBe(1);
      }
      expect(g.s.pile.length).toBe(n + 2 * n);
      expect(totalCards(g)).toBe((cfg.kinds + 1) * 2);
      expect(dealPlan(n, 0, true).pile).toBe(g.s.pile.length);
    });
  }

  it('el modo solo lo cambia el anfitrión y solo a uno que existe', () => {
    const { g } = setup(2, 1, 'clasico');
    expect(g.updateSettings('p1', { mode: 'arcade' }).ok).toBe(false);
    g.updateSettings('p0', { mode: 'nada' as 'arcade' });
    expect(g.s.settings.mode).toBe('clasico');
    g.updateSettings('p0', { mode: 'arcade' });
    expect(g.s.settings.mode).toBe('arcade');
  });
});

describe('arcade: partidas completas con bots', () => {
  const used: Record<string, number> = {};
  let grabs = 0;
  let found = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const n = 2 + (seed % 7);
    it(`semilla ${seed} (${n} jugadores): termina, se conservan las parejas y las Pestes`, () => {
      const { g, advance } = setup(n, seed);
      g.start('p0');
      g.s.players.forEach((p) => {
        p.auto = true;
        p.bot = true;
      });
      const total = totalCards(g);
      let seen = g.s.seq;
      let guard = 0;
      while (g.s.phase !== 'over' && guard++ < 20000) {
        if (g.holding() || g.waitingSteal()) advance(DICE_MS * 8);
        const ids = g.pendingAuto();
        expect(ids.length).toBeGreaterThan(0);
        g.autoStep(ids[0]);
        expect(totalCards(g)).toBe(total);
        expect(parityOk(g)).toBe(true);
        for (const e of g.s.events.filter((x) => x.seq > seen)) {
          if (e.type === 'use') used[e.item] = (used[e.item] ?? 0) + 1;
          if (e.type === 'grab') grabs++;
          if (e.type === 'item' && !e.lost) found++;
        }
        seen = g.s.seq;
        // nadie que ya salió conserva un suavizante
        for (const p of g.s.players) if (p.out) expect(p.item ?? null).toBeNull();
      }
      expect(g.s.phase).toBe('over');
      // pierde quien se queda con calcetines; si las 2 Pestes siguen en la lavadora puede que nadie pierda
      const loser = g.player(g.s.loserId);
      const pestes = [...(loser?.hand ?? []), ...g.s.pile].filter((c) => c.kind === PESTE_ID).length;
      expect(pestes).toBe(2);
      if (loser) expect(new Set(g.s.players.map((p) => p.place)).size).toBe(n);
    });
  }
  it('en esas partidas salen, se usan y se roban suavizantes de los 5 tipos', () => {
    expect(found).toBeGreaterThan(100);
    for (const k of ['genio', 'gancho', 'centrifugado', 'duende', 'ciclo'] as ItemKind[]) expect(used[k] ?? 0).toBeGreaterThan(0);
    expect(grabs).toBeGreaterThan(0);
    // el Genio es el más raro
    expect(used.genio).toBeLessThan(used.gancho);
  });
});

describe('arcade: el suavizante', () => {
  it('en el modo clásico no sale nunca ni se puede usar', () => {
    const { g, advance } = setup(3, 4, 'clasico');
    g.start('p0');
    g.s.players.forEach((p) => (p.auto = true));
    let guard = 0;
    while (g.s.phase !== 'over' && guard++ < 5000) {
      if (g.holding() || g.waitingSteal()) advance(DICE_MS * 8);
      g.autoStep(g.pendingAuto()[0]);
      expect(g.s.events.some((e) => e.type === 'item')).toBe(false);
    }
    const t = toTurns(3, 4);
    t.g.updateSettings('p0', { mode: 'clasico' });
    t.g.s.settings.mode = 'clasico';
    t.g.player(t.g.s.robberId)!.item = { kind: 'centrifugado', fresh: false };
    expect(t.g.useItem(t.g.s.robberId!).ok).toBe(false);
  });

  it('recién lavado: no se usa ni se roba hasta el siguiente turno de quien lo tiene', () => {
    const { g, advance } = toTurns(3, 2);
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    r.item = { kind: 'centrifugado', fresh: true };
    expect(g.useItem(r.id).ok).toBe(false);
    // el siguiente ladrón le roba a r: el suavizante sigue protegido
    g.steal(r.id, 0);
    for (let i = 0; i < 20 && g.s.robberId === r.id; i++) g.autoStep(r.id);
    expect(g.s.victimId).toBe(r.id);
    advance(60_000);
    const next = g.s.robberId!;
    expect(g.player(next)!.item ?? null).toBeNull();
    const grab = g.grabItem(next);
    expect(grab.ok).toBe(false);
    if (!grab.ok) expect(grab.error).toMatch(/recién lavado/);
    void v;
  });

  it('se seca al empezar tu turno: ya se puede usar, y si lo guardas te lo pueden robar', () => {
    const { g, advance } = toTurns(3, 3);
    const r = g.player(g.s.robberId)!;
    const v = g.player(g.s.victimId)!;
    // el que roba tiene uno recién lavado; se seca cuando vuelve a ser su turno
    v.item = { kind: 'gancho', fresh: false };
    advance(60_000);
    // le roba el suavizante a quien le toca, en lugar de un calcetín: gasta todo su turno
    const before = r.hand.length;
    expect(g.grabItem(r.id).ok).toBe(true);
    expect(r.item).toEqual({ kind: 'gancho', fresh: true });
    expect(v.item).toBeNull();
    expect(r.hand.length).toBe(before);
    expect(g.s.robberId).not.toBe(r.id);
    expect(g.s.victimId).toBe(r.id);
    // con la ranura llena no se roba otro
    const nx = g.player(g.s.robberId)!;
    nx.item = { kind: 'genio', fresh: false };
    r.item = { kind: 'gancho', fresh: false };
    advance(60_000);
    expect(g.grabItem(nx.id).ok).toBe(false);
  });

  it('robarlo respeta la ventana para ordenar la mano', () => {
    const s = setup(3, 3);
    s.g.updateSettings('p0', { arrangeSeconds: 15 });
    s.g.start('p0');
    readyAll(s.g);
    const g = s.g;
    s.advance(g.s.holdUntil! - s.advance(0) + 1);
    const v = g.player(g.s.victimId)!;
    v.item = { kind: 'gancho', fresh: false };
    expect(g.waitingSteal()).toBe(true);
    expect(g.grabItem(g.s.robberId!).ok).toBe(false);
    s.advance(16_000);
    expect(g.grabItem(g.s.robberId!).ok).toBe(true);
  });

  it('usarlo gasta el turno entero, y solo va en lugar de robar', () => {
    const { g, advance } = toTurns(2, 5);
    const r = g.player(g.s.robberId)!;
    r.item = { kind: 'centrifugado', fresh: false };
    expect(g.useItem(r.id).ok).toBe(true);
    expect(r.item).toBeNull();
    expect(g.s.robberId).not.toBe(r.id);
    // ya robó: no puede usar (el suavizante solo va en lugar de robar)
    const q = g.player(g.s.robberId)!;
    advance(60_000);
    expect(g.steal(q.id, 0).ok).toBe(true);
    q.item = { kind: 'centrifugado', fresh: false };
    expect(g.useItem(q.id).ok).toBe(false);
  });

  it('cualquier suavizante gasta el turno: quien lo usó ya no puede robar ni sacar de la lavadora', () => {
    for (const kind of ['gancho', 'duende', 'ciclo', 'centrifugado', 'genio'] as ItemKind[]) {
      for (let seed = 1; seed <= 10; seed++) {
        const { g, advance } = toTurns(4, seed);
        const a = g.player(g.s.robberId)!;
        a.item = { kind, fresh: false };
        const opts =
          kind === 'gancho' ? { target: g.s.victimId! } : kind === 'duende' ? { cards: [a.hand[0].id], to: 'pile' as const } : kind === 'genio' ? { cards: a.hand.slice(0, 3).map((c) => c.id) } : {};
        if (!g.useItem(a.id, opts).ok) continue;
        if (g.s.step === 'hook') expect(g.hookPick(a.id, g.player(g.s.hook!.target)!.hand[0].id).ok).toBe(true);
        if (g.s.phase !== 'turn') continue;
        expect(g.s.robberId).not.toBe(a.id);
        advance(60_000);
        expect(g.steal(a.id, 0).ok).toBe(false);
        expect(g.draw(a.id).ok).toBe(false);
      }
    }
  });

  it('tras un suavizante, el turno siguiente espera a que termine su escena', () => {
    // 2 jugadores, sin tiempo para ordenar: antes el otro robaba al instante, tapado por la escena
    const { g, advance } = toTurns(2, 7);
    g.s.settings.arrangeSeconds = 0;
    g.s.settings.stealWait = false;
    const a = g.player(g.s.robberId)!;
    a.item = { kind: 'centrifugado', fresh: false };
    expect(g.useItem(a.id).ok).toBe(true);
    const b = g.player(g.s.robberId)!;
    expect(b.id).not.toBe(a.id);
    expect(g.steal(b.id, 0).ok).toBe(false);
    expect(g.pendingAuto()).toEqual([]);
    advance(ITEM_SCENE_MS - 10);
    expect(g.steal(b.id, 0).ok).toBe(false);
    advance(20);
    expect(g.steal(b.id, 0).ok).toBe(true);
  });

  it('si te van a robar a ti, tu tiempo para ordenar empieza al acabar la escena', () => {
    for (const human of [true, false]) {
      const { g } = toTurns(2, 8);
      const a = g.player(g.s.robberId)!;
      a.item = { kind: 'centrifugado', fresh: false };
      a.bot = !human;
      a.auto = false;
      const now = (g as unknown as { now(): number }).now();
      expect(g.useItem(a.id).ok).toBe(true);
      // ahora le roban a quien lo usó: si es una persona, la escena y luego su tiempo entero; a un bot, solo la escena
      expect(g.s.victimId).toBe(a.id);
      expect(g.s.stealAt! - now).toBe(human ? ITEM_SCENE_MS + (g.s.settings.arrangeSeconds ?? 15) * 1000 : ITEM_SCENE_MS);
    }
  });

  it('el anfitrión elige cuántos suavizantes salen: normal, muchos o siempre', () => {
    expect(itemChance({})).toBe(0.25);
    expect(ITEM_RATE_OPTIONS).toEqual([25, 50, 100]);
    const { g } = setup(2);
    expect(g.updateSettings('p0', { itemRate: 50 }).ok).toBe(true);
    expect(itemChance(g.s.settings)).toBe(0.5);
    // un valor que no está en la lista no cambia nada
    g.updateSettings('p0', { itemRate: 80 });
    expect(g.s.settings.itemRate).toBe(50);
    // con «Siempre», cada calcetín que sale de la lavadora trae suavizante (o se derrama si ya tienes uno)
    let draws = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { g: h, advance } = toTurns(3, seed);
      h.s.settings.itemRate = 100;
      advance(60_000);
      const r = h.player(h.s.robberId)!;
      if (!h.steal(r.id, 0).ok) continue;
      for (let pr = findPair(r.hand); pr; pr = findPair(r.hand)) h.pair(r.id, pr[0].id, pr[1].id);
      if (h.s.phase !== 'turn' || h.s.robberId !== r.id || h.s.pile.length === 0) continue;
      const before = h.s.events.length;
      if (!h.draw(r.id).ok) continue;
      draws++;
      expect(h.s.events.slice(before).some((e) => e.type === 'item' && e.by === r.id)).toBe(true);
    }
    expect(draws).toBeGreaterThan(5);
  });

  it('sacar un suavizante con la ranura llena: el nuevo se derrama', () => {
    // muchas sacadas forzadas hasta que salga uno
    for (let seed = 1; seed < 200; seed++) {
      const { g } = toTurns(3, seed);
      const r = g.player(g.s.robberId)!;
      const v = g.player(g.s.victimId)!;
      r.item = { kind: 'gancho', fresh: false };
      r.hand = [sock('a', 'dino')];
      v.hand = [sock('b', 'rana'), sock('c', 'pato')];
      g.s.pile = [sock('d', 'pato'), ...g.s.pile];
      g.steal(r.id, 0);
      if (!g.mustDraw()) continue;
      g.draw(r.id);
      const ev = g.s.events.filter((e) => e.type === 'item');
      if (!ev.length) continue;
      expect(ev[0]).toMatchObject({ type: 'item', by: r.id, lost: true });
      expect(r.item).toEqual({ kind: 'gancho', fresh: false });
      return;
    }
    throw new Error('nunca salió un suavizante');
  });

  it('el tipo solo lo ve quien lo tiene; los demás solo ven que hay uno', () => {
    const { g } = toTurns(3, 6);
    const r = g.player(g.s.robberId)!;
    r.item = { kind: 'genio', fresh: true };
    const mine = g.viewFor(r.id).players.find((p) => p.id === r.id)!;
    expect(mine.item).toEqual({ fresh: true, kind: 'genio' });
    const other = g.s.players.find((p) => p.id !== r.id)!;
    const theirs = g.viewFor(other.id).players.find((p) => p.id === r.id)!;
    expect(theirs.item).toEqual({ fresh: true });
    // el evento de la lavadora tampoco dice cuál es
    g.s.events.push({ seq: 999, type: 'item', by: r.id, kind: 'genio' } as GameEvent);
    expect(g.viewFor(other.id).events.find((e) => e.seq === 999)).not.toHaveProperty('kind');
    expect(g.viewFor(r.id).events.find((e) => e.seq === 999)).toHaveProperty('kind', 'genio');
  });
});

describe('arcade: efectos', () => {
  it('Genio: trae las parejas de 3 calcetines desde otros cestos y la lavadora', () => {
    const { g } = toTurns(3, 8);
    const [a, b, c] = [g.player(g.s.robberId)!, ...g.s.players.filter((p) => p.id !== g.s.robberId)];
    a.hand = [sock('a1', 'dino'), sock('a2', 'rana'), sock('a3', 'pato'), sock('a4', 'gato'), sock('ap', PESTE_ID)];
    b.hand = [sock('b1', 'dino'), sock('b2', 'gato'), sock('bp', PESTE_ID)];
    c.hand = [sock('c1', 'rana'), sock('c2', 'luna'), sock('c3', 'luna')];
    g.s.pile = [sock('w1', 'pato'), sock('w2', 'sol'), sock('w3', 'sol')];
    a.item = { kind: 'genio', fresh: false };
    expect(g.useItem(a.id, { cards: ['a1', 'a2'] }).ok).toBe(false); // tienen que ser 3
    expect(g.useItem(a.id, { cards: ['a1', 'a2', 'ap'] }).ok).toBe(false); // La Peste no tiene pareja
    const pairs = a.pairs;
    expect(g.useItem(a.id, { cards: ['a1', 'a2', 'a3'] }).ok).toBe(true);
    expect(a.pairs).toBe(pairs + 3);
    expect(a.hand.map((x) => x.id).sort()).toEqual(['a4', 'ap']);
    expect(b.hand.map((x) => x.id)).toEqual(['b2', 'bp']);
    expect(c.hand.map((x) => x.id)).toEqual(['c2', 'c3']);
    expect(g.s.pile.map((x) => x.id)).toEqual(['w2', 'w3']);
    const use = g.s.events.find((e) => e.type === 'use');
    expect(use).toMatchObject({ item: 'genio', by: a.id });
    if (use?.type === 'use') expect(use.took?.map((t) => t.from).sort()).toEqual([b.id, c.id, 'pile'].sort());
  });

  it('Genio: pide al menos 3 calcetines que no sean La Peste y puede dejarte sin calcetines (ganas)', () => {
    const { g } = toTurns(3, 9);
    const [a, b, c] = [g.player(g.s.robberId)!, ...g.s.players.filter((p) => p.id !== g.s.robberId)];
    a.hand = [sock('a1', 'dino'), sock('a2', 'rana'), sock('ap', PESTE_ID)];
    a.item = { kind: 'genio', fresh: false };
    expect(g.useItem(a.id, { cards: ['a1', 'a2', 'ap'] }).ok).toBe(false);
    a.hand = [sock('a1', 'dino'), sock('a2', 'rana'), sock('a3', 'pato')];
    b.hand = [sock('b1', 'dino'), sock('b2', 'rana'), sock('bp', PESTE_ID)];
    c.hand = [sock('c1', 'pato'), sock('c2', 'luna'), sock('c3', 'luna'), sock('cp', PESTE_ID)];
    g.s.pile = [];
    expect(g.useItem(a.id, { cards: ['a1', 'a2', 'a3'] }).ok).toBe(true);
    expect(a.hand).toEqual([]);
    expect(a.out).toBe(true);
    expect(a.place).toBe(1);
  });

  it('Gancho: lo lanzas, ves su cesto boca arriba y eliges cuál llevarte; si hace par, se guarda', () => {
    const { g } = toTurns(3, 10);
    const [a, b, c] = [g.player(g.s.robberId)!, ...g.s.players.filter((p) => p.id !== g.s.robberId)];
    a.hand = [sock('a1', 'dino'), sock('a2', 'rana')];
    b.hand = [sock('b1', 'sol'), sock('b2', 'sol2')];
    c.hand = [sock('c1', 'rana'), sock('c2', 'luna'), sock('cp', PESTE_ID)];
    a.item = { kind: 'gancho', fresh: false };
    expect(g.useItem(a.id, { target: a.id }).ok).toBe(false);
    expect(g.useItem(a.id, { target: c.id }).ok).toBe(true);
    // todavía no se lleva nada: ahora elige
    expect(g.s.step).toBe('hook');
    expect(a.item).toBeNull();
    expect(c.hand.length).toBe(3);
    // solo quien lo lanzó ve el cesto del otro
    expect(g.viewFor(a.id).hook).toEqual({ by: a.id, target: c.id, cards: c.hand });
    expect(g.viewFor(c.id).hook).toEqual({ by: a.id, target: c.id, cards: undefined });
    expect(g.viewFor(b.id).hook?.cards).toBeUndefined();
    // mientras tanto no se puede robar ni volver a usar nada
    expect(g.steal(a.id, 0).ok).toBe(false);
    expect(g.hookPick(b.id, 'c1').ok).toBe(false);
    expect(g.hookPick(a.id, 'b1').ok).toBe(false);
    const pairs = a.pairs;
    expect(g.hookPick(a.id, 'c1').ok).toBe(true);
    expect(a.hand.map((x) => x.id)).toEqual(['a1']);
    expect(a.pairs).toBe(pairs + 1);
    expect(c.hand.map((x) => x.id)).toEqual(['c2', 'cp']);
    expect(g.s.robberId).not.toBe(a.id);
    expect(g.s.hook).toBeNull();
    const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
    // lo que vio solo lo ve quien lanzó el Gancho; cuál se llevó, él y a quien se lo quitó
    expect(g.viewFor(a.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ seen: ['rana', 'luna', PESTE_ID], card: 'rana' });
    expect(g.viewFor(c.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ card: 'rana' });
    expect(g.viewFor(c.id).events.find((e) => e.seq === ev.seq)).not.toHaveProperty('seen');
    expect(g.viewFor(b.id).events.find((e) => e.seq === ev.seq)).not.toHaveProperty('seen');
    expect(g.viewFor(b.id).events.find((e) => e.seq === ev.seq)).not.toHaveProperty('card');
    // los demás saben que hizo par, pero no con qué calcetín
    expect(g.viewFor(b.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ took: [{ from: c.id, kind: '' }] });
    expect(g.viewFor(c.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ took: [{ from: c.id, kind: 'rana' }] });
  });

  it('Gancho: arma de doble filo — si eliges uno que no te sirve (o La Peste), te lo quedas', () => {
    const { g } = toTurns(3, 11);
    const [a, b] = [g.player(g.s.robberId)!, ...g.s.players.filter((p) => p.id !== g.s.robberId)];
    a.hand = [sock('a1', 'dino')];
    b.hand = [sock('b1', 'sol'), sock('b2', 'dino'), sock('bp', PESTE_ID)];
    a.item = { kind: 'gancho', fresh: false };
    const pairs = a.pairs;
    expect(g.useItem(a.id, { target: b.id }).ok).toBe(true);
    expect(g.hookPick(a.id, 'bp').ok).toBe(true);
    expect(a.hand.map((x) => x.id)).toEqual(['a1', 'bp']);
    expect(a.pairs).toBe(pairs);
    expect(b.hand.map((x) => x.id)).toEqual(['b1', 'b2']);
    expect(g.s.robberId).not.toBe(a.id);
    const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
    expect(ev).toMatchObject({ took: [], card: PESTE_ID });
  });

  it('Gancho: si se te acaba el tiempo, te llevas uno cualquiera', () => {
    const { g, advance } = toTurns(3, 12);
    const [a, b] = [g.player(g.s.robberId)!, ...g.s.players.filter((p) => p.id !== g.s.robberId)];
    const before = b.hand.length;
    const total = totalCards(g);
    a.item = { kind: 'gancho', fresh: false };
    expect(g.useItem(a.id, { target: b.id }).ok).toBe(true);
    advance(g.s.settings.turnSeconds * 1000 + 10);
    expect(g.tick()).toBe(true);
    expect(g.s.step).not.toBe('hook');
    expect(b.hand.length).toBe(before - 1);
    expect(totalCards(g)).toBe(total);
    expect(g.s.robberId).not.toBe(a.id);
  });

  it('Gancho: si se va a quien se lo lanzaste, recuperas el suavizante y robas como siempre', () => {
    const { g } = toTurns(4, 13);
    const a = g.player(g.s.robberId)!;
    const t = g.s.players.find((p) => p.id !== a.id && p.id !== g.s.victimId)!;
    a.item = { kind: 'gancho', fresh: false };
    expect(g.useItem(a.id, { target: t.id }).ok).toBe(true);
    g.leave(t.id);
    expect(g.s.step).toBe('steal');
    expect(g.s.hook).toBeNull();
    expect(a.item).toEqual({ kind: 'gancho', fresh: false });
    expect(g.s.robberId).toBe(a.id);
  });

  it('Centrifugado: todos los cestos entran a la lavadora y cada uno recibe tantos como tenía; los pares se guardan solos', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { g } = toTurns(4, seed);
      const r = g.player(g.s.robberId)!;
      r.item = { kind: 'centrifugado', fresh: false };
      const counts = g.active().map((p) => p.hand.length);
      const pairsBefore = g.active().map((p) => p.pairs);
      const pile = g.s.pile.length;
      const total = totalCards(g);
      const act = g.active();
      expect(g.useItem(r.id).ok).toBe(true);
      expect(totalCards(g)).toBe(total);
      expect(g.s.pile.length).toBe(pile);
      expect(parityOk(g)).toBe(true);
      act.forEach((p, i) => {
        expect(findPair(p.hand)).toBeNull();
        // mismo número de calcetines, menos los pares que se le hayan formado
        expect(counts[i] - p.hand.length).toBe(2 * (p.pairs - pairsBefore[i]));
      });
    }
  });

  it('Centrifugado: se revuelve todo — los calcetines cambian de cesto (y La Peste también puede)', () => {
    let moved = 0;
    let pesteMoved = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { g } = toTurns(4, seed);
      const r = g.player(g.s.robberId)!;
      r.item = { kind: 'centrifugado', fresh: false };
      const owner = new Map(g.active().flatMap((p) => p.hand.map((c) => [c.id, p.id] as const)));
      const pesteFrom = g.active().find((p) => p.hand.some((c) => c.kind === PESTE_ID))?.id;
      expect(g.useItem(r.id).ok).toBe(true);
      for (const p of g.s.players) for (const c of p.hand) if (owner.get(c.id) !== p.id) moved++;
      const pesteTo = g.s.players.find((p) => p.hand.some((c) => c.kind === PESTE_ID))?.id;
      if (pesteFrom && pesteTo && pesteFrom !== pesteTo) pesteMoved++;
    }
    expect(moved).toBeGreaterThan(200);
    expect(pesteMoved).toBeGreaterThan(10);
  });

  it('Centrifugado: el evento cuenta qué metió y sacó cada uno (solo a cada uno) y los pares de todos', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const { g } = toTurns(4, seed);
      const r = g.player(g.s.robberId)!;
      r.item = { kind: 'centrifugado', fresh: false };
      const act = g.active();
      const pairsBefore = act.map((p) => p.pairs);
      expect(g.useItem(r.id).ok).toBe(true);
      const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
      if (ev.type !== 'use') throw new Error();
      expect(ev.spin!.map((x) => x.id)).toEqual(act.map((p) => p.id));
      act.forEach((p, i) => {
        const x = ev.spin!.find((y) => y.id === p.id)!;
        expect(x.got!.length).toBe(x.gave!.length);
        expect(x.pairs.length).toBe(p.pairs - pairsBefore[i]);
        // lo que le quedó es lo que le salió menos los pares
        expect(p.hand.length).toBe(x.got!.length - 2 * x.pairs.length);
      });
      const other = act.find((p) => p.id !== r.id)!;
      const seen = g.viewFor(other.id).events.find((e) => e.seq === ev.seq);
      if (seen?.type !== 'use') throw new Error();
      for (const x of seen.spin!) {
        if (x.id === other.id) expect(x.gave).toBeTruthy();
        else {
          expect(x).not.toHaveProperty('gave');
          expect(x).not.toHaveProperty('got');
        }
      }
      // los pares se anuncian después del uso
      const after = g.s.events.filter((e) => e.seq > ev.seq && e.type === 'pair');
      expect(after.length).toBe(ev.spin!.reduce((n, x) => n + x.pairs.length, 0));
    }
  });

  it('Duende: esconde un calcetín tuyo en la lavadora (también La Peste)', () => {
    const { g } = toTurns(3, 20);
    const a = g.player(g.s.robberId)!;
    a.hand = [sock('a1', 'dino'), sock('ap', PESTE_ID)];
    a.item = { kind: 'duende', fresh: false };
    const pile = g.s.pile.length;
    expect(g.useItem(a.id, { cards: ['nada'], to: 'pile' }).ok).toBe(false);
    expect(g.useItem(a.id, { cards: ['ap'] }).ok).toBe(false);
    expect(g.useItem(a.id, { cards: ['ap'], to: 'pile' }).ok).toBe(true);
    expect(a.item).toBeNull();
    expect(a.hand.map((x) => x.id)).toEqual(['a1']);
    expect(g.s.pile.length).toBe(pile + 1);
    expect(g.s.pile.some((x) => x.id === 'ap')).toBe(true);
    expect(g.s.robberId).not.toBe(a.id);
    const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
    expect(ev).toMatchObject({ item: 'duende', target: 'pile', took: [], card: PESTE_ID });
    // qué escondió solo lo sabe él
    const other = g.s.players.find((p) => p.id !== a.id)!;
    expect(g.viewFor(a.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ card: PESTE_ID });
    expect(g.viewFor(other.id).events.find((e) => e.seq === ev.seq)).not.toHaveProperty('card');
  });

  it('Duende: se lo da a alguien al azar; si le hace par, se le guarda solo', () => {
    let paired = 0;
    let kept = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const { g } = toTurns(3, seed);
      const [a, b, c] = [g.player(g.s.robberId)!, ...g.s.players.filter((p) => p.id !== g.s.robberId)];
      a.hand = [sock('a1', 'dino'), sock('a2', 'rana')];
      b.hand = [sock('b1', 'rana'), sock('b2', 'sol')];
      c.hand = [sock('c1', 'luna'), sock('c2', 'sol')];
      a.item = { kind: 'duende', fresh: false };
      const bp = b.pairs;
      expect(g.useItem(a.id, { cards: ['a2'], to: 'player' }).ok).toBe(true);
      expect(a.hand.map((x) => x.id)).toEqual(['a1']);
      const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
      if (ev.type !== 'use') throw new Error();
      expect([b.id, c.id]).toContain(ev.target);
      if (ev.target === b.id) {
        // a b le hace par con su rana: se guarda solo y todos ven el par
        paired++;
        expect(b.hand.map((x) => x.id)).toEqual(['b2']);
        expect(b.pairs).toBe(bp + 1);
        expect(ev.took).toEqual([{ from: a.id, kind: 'rana' }]);
        expect(g.s.events.some((e) => e.seq > ev.seq && e.type === 'pair' && e.by === b.id)).toBe(true);
        // quien lo recibió sabe qué le llegó; el tercero solo que le hizo par
        expect(g.viewFor(b.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ card: 'rana', took: [{ kind: 'rana' }] });
        expect(g.viewFor(c.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ took: [{ from: a.id, kind: '' }] });
        expect(g.viewFor(c.id).events.find((e) => e.seq === ev.seq)).not.toHaveProperty('card');
      } else {
        kept++;
        expect(c.hand.map((x) => x.id)).toEqual(['c1', 'c2', 'a2']);
        expect(ev.took).toEqual([]);
        // quien lo recibe sabe qué le llegó; el tercero no
        expect(g.viewFor(c.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ card: 'rana' });
        expect(g.viewFor(b.id).events.find((e) => e.seq === ev.seq)).not.toHaveProperty('card');
      }
    }
    expect(paired).toBeGreaterThan(0);
    expect(kept).toBeGreaterThan(0);
  });

  it('Duende: si das tu último calcetín te quedas sin calcetines y sales', () => {
    const { g } = toTurns(3, 21);
    const a = g.player(g.s.robberId)!;
    a.hand = [sock('ap', PESTE_ID)];
    a.item = { kind: 'duende', fresh: false };
    expect(g.useItem(a.id, { cards: ['ap'], to: 'player' }).ok).toBe(true);
    expect(a.out).toBe(true);
    expect(g.s.players.filter((p) => p.id !== a.id).some((p) => p.hand.some((x) => x.id === 'ap'))).toBe(true);
  });

  it('Cambio de ciclo: la ronda gira al revés y tu antigua víctima te roba a ti', () => {
    const { g } = toTurns(4, 30);
    const a = g.player(g.s.robberId)!;
    const oldVictim = g.s.victimId;
    const oldDir = g.s.dir;
    a.item = { kind: 'ciclo', fresh: false };
    expect(g.useItem(a.id).ok).toBe(true);
    expect(g.s.dir).toBe(-oldDir);
    // el siguiente turno: la que era su víctima le roba a quien usó el ciclo
    expect(g.s.robberId).toBe(oldVictim);
    expect(g.s.victimId).toBe(a.id);
    const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
    if (ev.type !== 'use') throw new Error();
    expect(ev.item).toBe('ciclo');
    // el nuevo orden: empieza en quien lo usó y cada uno le roba al anterior
    expect(ev.ring!.length).toBe(4);
    expect(ev.ring![0]).toBe(a.id);
    expect(ev.ring![1]).toBe(oldVictim);
    expect(new Set(ev.ring).size).toBe(4);
    // y la ronda sigue en ese sentido
    g.steal(g.s.robberId!, 0);
    for (let pr = findPair(g.player(g.s.robberId)!.hand); pr; pr = findPair(g.player(g.s.robberId)!.hand)) g.pair(g.s.robberId!, pr[0].id, pr[1].id);
  });

  it('Cambio de ciclo: con dos jugadores no se puede usar ni sale de la lavadora', () => {
    const { g } = toTurns(2, 31);
    const a = g.player(g.s.robberId)!;
    a.item = { kind: 'ciclo', fresh: false };
    expect(g.useItem(a.id).ok).toBe(false);
    expect(a.item).not.toBeNull();
    let items = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { g: h, advance } = setup(2, seed);
      h.start('p0');
      h.s.players.forEach((p) => {
        p.auto = true;
        p.bot = true;
      });
      let guard = 0;
      while (h.s.phase !== 'over' && guard++ < 5000) {
        if (h.holding() || h.waitingSteal()) advance(DICE_MS * 8);
        const ids = h.pendingAuto();
        if (!ids.length) break;
        h.autoStep(ids[0]);
        for (const p of h.s.players) {
          expect(p.item?.kind).not.toBe('ciclo');
          if (p.item) items++;
        }
      }
      expect(h.s.phase).toBe('over');
    }
    expect(items).toBeGreaterThan(0);
  });
});

describe('arcade: cada Peste se ve con su estilo en las escenas', () => {
  it('Gancho: quien lo lanza y a quien se la quitan ven su estilo; los demás no', () => {
    const { g } = toTurns(3, 11);
    const [a, b, c] = [g.player(g.s.robberId)!, ...g.s.players.filter((p) => p.id !== g.s.robberId)];
    a.hand = [sock('a1', 'dino')];
    b.hand = [sock('b1', 'sol'), { id: 'bp', kind: PESTE_ID, skin: 'dorada' }];
    a.item = { kind: 'gancho', fresh: false };
    expect(g.useItem(a.id, { target: b.id }).ok).toBe(true);
    expect(g.hookPick(a.id, 'bp').ok).toBe(true);
    const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
    expect(ev).toMatchObject({ card: PESTE_ID, cardSkin: 'dorada', seenSkins: ['', 'dorada'] });
    expect(g.viewFor(a.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ cardSkin: 'dorada', seenSkins: ['', 'dorada'] });
    expect(g.viewFor(b.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ cardSkin: 'dorada' });
    expect(g.viewFor(b.id).events.find((e) => e.seq === ev.seq)).not.toHaveProperty('seenSkins');
    const seenByC = g.viewFor(c.id).events.find((e) => e.seq === ev.seq)!;
    expect(seenByC).not.toHaveProperty('cardSkin');
    expect(seenByC).not.toHaveProperty('seenSkins');
  });

  it('Duende: La Peste que escondes lleva su estilo', () => {
    const { g } = toTurns(3, 20);
    const a = g.player(g.s.robberId)!;
    a.hand = [sock('a1', 'dino'), { id: 'ap', kind: PESTE_ID, skin: 'zombi' }];
    a.item = { kind: 'duende', fresh: false };
    expect(g.useItem(a.id, { cards: ['ap'], to: 'pile' }).ok).toBe(true);
    const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
    expect(g.viewFor(a.id).events.find((e) => e.seq === ev.seq)).toMatchObject({ card: PESTE_ID, cardSkin: 'zombi' });
  });

  it('Centrifugado: lo que metes y lo que te sale llevan el estilo de cada Peste, y solo lo ves tú', () => {
    const { g } = toTurns(2, 5);
    const [a, b] = [g.player(g.s.robberId)!, g.s.players.find((p) => p.id !== g.s.robberId)!];
    a.hand = [sock('a1', 'dino'), { id: 'ap', kind: PESTE_ID, skin: 'zombi' }];
    b.hand = [sock('b1', 'sol'), { id: 'bp', kind: PESTE_ID, skin: 'dorada' }];
    a.item = { kind: 'centrifugado', fresh: false };
    expect(g.useItem(a.id, {}).ok).toBe(true);
    const ev = [...g.s.events].reverse().find((e) => e.type === 'use')!;
    const mineA = (g.viewFor(a.id).events.find((e) => e.seq === ev.seq) as Extract<GameEvent, { type: 'use' }>).spin!.find((x) => x.id === a.id)!;
    expect(mineA.gaveSkins).toEqual(['', 'zombi']);
    // cada Peste que le salió lleva el estilo de esa carta (cada una conserva el suyo)
    const skinById = new Map([...a.hand, ...b.hand].map((c) => [c.kind === PESTE_ID ? c.id : '', c.skin]));
    const pestes = a.hand.filter((c) => c.kind === PESTE_ID);
    expect(mineA.gotSkins?.filter(Boolean).sort() ?? []).toEqual(pestes.map((c) => skinById.get(c.id)).sort());
    const aSeenByB = (g.viewFor(b.id).events.find((e) => e.seq === ev.seq) as Extract<GameEvent, { type: 'use' }>).spin!.find((x) => x.id === a.id)!;
    expect(aSeenByB).not.toHaveProperty('gaveSkins');
    expect(aSeenByB).not.toHaveProperty('gotSkins');
  });
});
