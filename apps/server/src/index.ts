import { Server, getServerByName, routePartykitRequest, type Connection, type WSMessage } from 'partyserver';
import {
  ALL_EMOTES,
  Game,
  LAYOUTS,
  type Layout,
  type RoomPeek,
  type ChatMsg,
  type ClientMsg,
  type Cosmetics,
  type RoomSummary,
  type ServerMsg,
} from '@pp/engine';

interface Env {
  Room: DurableObjectNamespace<Room>;
  RoomList: DurableObjectNamespace<RoomList>;
  ALLOWED_ORIGINS?: string;
}

const GRACE_MS = 60_000;
const HEARTBEAT_MS = 60_000;

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

function clean(text: unknown, max: number): string {
  return String(text ?? '')
    .replace(/[\u0000-\u001f]/g, '')
    .trim()
    .slice(0, max);
}

function cleanCosmetics(c: Partial<Cosmetics> | undefined): Cosmetics {
  const id = (v: unknown, d: string) => (typeof v === 'string' && /^[a-z0-9-]{1,24}$/.test(v) ? v : d);
  return { back: id(c?.back, 'cesto'), frame: id(c?.frame, 'none'), peste: id(c?.peste, 'clasica') };
}

// ------------------------------------------------------------------
// Sala de juego: una instancia por código de sala.
// ------------------------------------------------------------------
export class Room extends Server<Env> {
  private _game: Game | null = null;
  private pids = new Map<string, string>(); // secreto de conexión -> id público
  private chat: ChatMsg[] = [];
  private chatSeq = 0;
  private lastChat = new Map<string, number>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastReport = 0;
  private lastReportKey = '';

  get game(): Game {
    if (!this._game) this._game = new Game(this.name.toUpperCase());
    return this._game;
  }

  private send(conn: Connection, msg: ServerMsg) {
    conn.send(JSON.stringify(msg));
  }

  private peek(): RoomPeek {
    const g = this.game;
    return {
      phase: g.s.phase,
      players: g.s.players.filter((p) => !p.left).length,
      max: g.s.settings.maxPlayers,
      taken: [...g.s.players, ...g.s.spectators].filter((p) => !p.left).map((p) => ({ avatar: p.avatar, name: p.name })),
    };
  }

  onConnect(conn: Connection) {
    this.send(conn, { t: 'peek', room: this.peek() });
  }

  private broadcastState() {
    const now = Date.now();
    let peek: RoomPeek | null = null;
    for (const conn of this.getConnections()) {
      const pid = this.pids.get(conn.id);
      if (!pid || !this.game.member(pid)) {
        peek ??= this.peek();
        this.send(conn, { t: 'peek', room: peek });
        continue;
      }
      this.send(conn, { t: 'state', view: this.game.viewFor(pid), serverNow: now });
    }
  }

  private sendAll(msg: ServerMsg) {
    const raw = JSON.stringify(msg);
    for (const conn of this.getConnections()) conn.send(raw);
  }

  private system(text: string) {
    this.pushChat({ id: ++this.chatSeq, from: 'system', name: 'Tendedero', avatar: '🧺', text, at: Date.now(), system: true });
  }

  private pushChat(m: ChatMsg) {
    this.chat.push(m);
    if (this.chat.length > 60) this.chat.shift();
    this.sendAll({ t: 'chat', msgs: this.chat });
  }

  onMessage(conn: Connection, raw: WSMessage) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    let msg: ClientMsg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const g = this.game;

    if (msg.t === 'hello') {
      let pid = this.pids.get(conn.id);
      const isNew = !pid || !g.member(pid);
      const avatar = clean(msg.avatar, 8) || '🧦';
      if (g.avatarTaken(avatar, isNew ? undefined : pid)) {
        this.send(conn, { t: 'joinError', error: 'Ese ícono ya lo tiene alguien en la sala. Elige otro' });
        this.send(conn, { t: 'peek', room: this.peek() });
        return;
      }
      if (!pid) {
        pid = newId();
        this.pids.set(conn.id, pid);
      }
      const name = clean(msg.name, 16) || 'Jugador';
      const layout = LAYOUTS.includes(msg.layout as Layout) ? (msg.layout as Layout) : undefined;
      // Sala recién creada: es pública solo si se creó con «Jugar rápido». «Crear sala privada» la deja privada.
      const brandNew = isNew && g.s.phase === 'lobby' && !g.s.players.some((x) => !x.bot) && !g.s.spectators.length;
      if (brandNew) g.s.settings.isPublic = msg.pub === true;
      const p = g.join({ id: pid, name, avatar, cosmetics: cleanCosmetics(msg.cosmetics), layout });
      if (isNew) this.system(`${p.name} llegó a la lavandería`);
      this.send(conn, { t: 'chat', msgs: this.chat });
      return this.update();
    }

    const pid = this.pids.get(conn.id);
    if (!pid) return;
    const me = g.member(pid);
    if (!me) return;

    let res: { ok: boolean; error?: string; warn?: boolean } = { ok: true };
    const isPlay = ['ready', 'steal', 'pair', 'draw', 'end'].includes(msg.t);

    switch (msg.t) {
      case 'settings':
        res = g.updateSettings(pid, msg.patch ?? {});
        break;
      case 'addBot':
        res = g.addBot(pid);
        break;
      case 'kick': {
        const target = g.member(msg.id);
        res = g.kick(pid, msg.id);
        if (res.ok && target) this.system(`${target.name} salió de la sala`);
        break;
      }
      case 'start':
        res = g.requestStart(pid);
        break;
      case 'cancelStart':
        res = g.cancelStart(pid);
        break;
      case 'lobbyReady':
        res = g.setLobbyReady(pid, !!msg.on);
        break;
      case 'pause':
        res = g.requestPause(pid);
        if (res.ok) this.system(`⏸️ ${me.name} pausó el juego`);
        break;
      case 'resume':
        res = g.resume(pid);
        if (res.ok) this.system(`▶️ Se reanuda el juego`);
        break;
      case 'ready':
        res = g.ready(pid);
        break;
      case 'steal':
        res = g.steal(pid, Number(msg.index) || 0);
        break;
      case 'aim':
        res = g.aimAt(pid, msg.index === null ? null : Number(msg.index));
        if (!res.ok) return;
        break;
      case 'pair':
        res = g.pair(pid, String(msg.a), String(msg.b));
        break;
      case 'draw':
        res = g.draw(pid);
        break;
      case 'end':
        res = g.endTurn(pid);
        break;
      case 'reorder':
        res = g.reorder(pid, Array.isArray(msg.order) ? msg.order.map(String) : []);
        if (res.ok) return this.updateOne(conn, pid); // solo cambia su vista y la del ladrón
        break;
      case 'shuffle':
        res = g.shuffleHand(pid);
        break;
      case 'layout':
        res = g.setLayout(pid, msg.layout);
        break;
      case 'arrange':
        res = g.arrange(pid, msg.pos && typeof msg.pos === 'object' ? msg.pos : {});
        break;
      case 'offer':
        res = g.offerCard(pid, msg.index === null ? null : Number(msg.index));
        break;
      case 'chat': {
        const text = clean(msg.text, 200);
        const last = this.lastChat.get(pid) ?? 0;
        if (!text || Date.now() - last < 600) return;
        this.lastChat.set(pid, Date.now());
        this.pushChat({ id: ++this.chatSeq, from: pid, name: me.name, avatar: me.avatar, text, at: Date.now() });
        return;
      }
      case 'emote': {
        if (!ALL_EMOTES.includes(msg.emote)) return;
        const last = this.lastChat.get(`e:${pid}`) ?? 0;
        if (Date.now() - last < 1200) return;
        this.lastChat.set(`e:${pid}`, Date.now());
        this.sendAll({ t: 'emote', from: pid, emote: msg.emote });
        return;
      }
      case 'leave':
        g.leave(pid);
        this.system(`${me.name} se fue`);
        this.pids.delete(conn.id);
        break;
      default:
        return;
    }

    if (res.ok && isPlay && !me.bot) {
      me.timeouts = 0;
      me.auto = false;
    }
    if (!res.ok && res.error) this.send(conn, { t: 'error', error: res.error, warn: res.warn });
    this.update();
  }

  /** Tras reordenar: solo se envía a quien reordenó y al que le está robando. */
  private updateOne(conn: Connection, pid: string) {
    const now = Date.now();
    this.send(conn, { t: 'state', view: this.game.viewFor(pid), serverNow: now });
    const robber = this.game.s.robberId;
    if (robber && this.game.s.victimId === pid) {
      for (const c of this.getConnections()) {
        if (this.pids.get(c.id) === robber) this.send(c, { t: 'state', view: this.game.viewFor(robber), serverNow: now });
      }
    }
  }

  onClose(conn: Connection) {
    const pid = this.pids.get(conn.id);
    if (!pid) return;
    for (const c of this.getConnections()) {
      if (c.id !== conn.id && this.pids.get(c.id) === pid) return; // tiene otra pestaña abierta
    }
    this.game.setConnected(pid, false);
    this.update();
  }

  private update() {
    this.broadcastState();
    this.schedule();
    void this.report();
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const g = this.game;
    const now = Date.now();
    const times: number[] = [];
    const wake = g.nextWakeup(GRACE_MS);
    if (wake !== null) times.push(wake);
    const autos = g.pendingAuto();
    if (autos.length) {
      const robberStealing = g.s.phase === 'turn' && g.s.step === 'steal';
      times.push(now + (g.s.phase === 'prep' ? 700 : robberStealing ? 1400 : 850));
    }
    if (g.s.settings.isPublic && g.s.phase === 'lobby') times.push(now + HEARTBEAT_MS);
    if (!times.length) return;
    const delay = Math.max(50, Math.min(...times) - now);
    this.timer = setTimeout(() => this.onTimer(), delay);
  }

  private onTimer() {
    const g = this.game;
    const before = g.s.seq;
    const round = g.s.round;
    const paused = !!g.s.pause;
    const counting = g.s.startAt !== null;
    g.tick();
    if (g.s.round !== round) this.system(`¡Ronda ${g.s.round}! A buscar pares…`);
    if (paused && !g.s.pause) this.system('▶️ Se acabó la pausa: ¡a jugar!');
    const changedState = g.s.round !== round || (paused && !g.s.pause) || (counting && g.s.startAt === null);
    const expired = g.expireDisconnected(GRACE_MS);
    if (expired) this.system('Alguien no volvió: sus calcetines se repartieron');
    for (const id of g.pendingAuto()) g.autoStep(id);
    if (g.s.seq !== before || expired || changedState) this.broadcastState();
    this.schedule();
    void this.report(true);
  }

  /** Publica la sala en la lista de salas públicas. */
  private async report(heartbeat = false) {
    const g = this.game;
    const humans = g.s.players.filter((p) => !p.bot && p.connected).length;
    const listed = g.s.settings.isPublic && g.s.phase === 'lobby' && humans > 0 && g.s.players.length < g.s.settings.maxPlayers;
    const host = g.player(g.s.hostId)?.name ?? '';
    const key = listed ? `${g.s.players.length}/${g.s.settings.maxPlayers}/${host}` : 'off';
    const now = Date.now();
    if (key === this.lastReportKey && !(heartbeat && listed && now - this.lastReport > HEARTBEAT_MS - 5000)) return;
    const summary: RoomSummary = {
      code: g.s.code,
      host,
      players: g.s.players.length,
      max: g.s.settings.maxPlayers,
      phase: g.s.phase,
      updatedAt: now,
    };
    try {
      const stub = await getServerByName(this.env.RoomList, 'main');
      const res = await stub.fetch('https://rooms/update', {
        method: 'POST',
        body: JSON.stringify(listed ? summary : { code: g.s.code, remove: true }),
      });
      if (res.ok) {
        this.lastReportKey = key;
        this.lastReport = now;
      }
    } catch {
      /* la lista es opcional */
    }
  }
}

// ------------------------------------------------------------------
// Lista de salas públicas (una sola instancia).
// ------------------------------------------------------------------
export class RoomList extends Server<Env> {
  // Se guarda en el almacenamiento del Durable Object: si Cloudflare lo apaga por inactividad,
  // la lista no se pierde (antes quedaba vacía hasta el siguiente latido de cada sala).
  private rooms: Map<string, RoomSummary> | null = null;

  private async load(): Promise<Map<string, RoomSummary>> {
    if (!this.rooms) this.rooms = (await this.ctx.storage.list<RoomSummary>({ prefix: 'room:' })) as Map<string, RoomSummary>;
    return this.rooms;
  }

  async onRequest(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const rooms = await this.load();
    if (req.method === 'POST' && url.pathname === '/update') {
      const body = (await req.json()) as (RoomSummary & { remove?: boolean }) | null;
      if (body?.code) {
        const key = `room:${body.code}`;
        if (body.remove) {
          rooms.delete(key);
          await this.ctx.storage.delete(key);
        } else {
          rooms.set(key, body);
          await this.ctx.storage.put(key, body);
        }
      }
      return new Response('ok');
    }
    const now = Date.now();
    const stale: string[] = [];
    for (const [key, r] of rooms) if (now - r.updatedAt > 2.5 * HEARTBEAT_MS) stale.push(key);
    if (stale.length) {
      for (const k of stale) rooms.delete(k);
      await this.ctx.storage.delete(stale);
    }
    const list = [...rooms.values()].sort((a, b) => b.players - a.players).slice(0, 30);
    return Response.json(list);
  }
}

// ------------------------------------------------------------------
// Worker principal
// ------------------------------------------------------------------
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function roomCode() {
  let s = '';
  for (let i = 0; i < 5; i++) s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return s;
}

function cors(req: Request, env: Env, res: Response): Response {
  const origin = req.headers.get('Origin') ?? '';
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = !allowed.length || allowed.includes(origin);
  const h = new Headers(res.headers);
  if (ok) h.set('Access-Control-Allow-Origin', origin || '*');
  h.set('Vary', 'Origin');
  return new Response(res.body, { status: res.status, headers: h });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === '/api/rooms' || url.pathname === '/api/quick') {
      const stub = await getServerByName(env.RoomList, 'main');
      const list = (await (await stub.fetch('https://rooms/list')).json()) as RoomSummary[];
      if (url.pathname === '/api/rooms') return cors(req, env, Response.json(list));
      const open = list.filter((r) => r.players < r.max);
      const code = open.length ? open[0].code : roomCode();
      return cors(req, env, Response.json({ code }));
    }

    if (url.pathname.startsWith('/parties/')) {
      const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
      const origin = req.headers.get('Origin');
      if (allowed.length && origin && !allowed.includes(origin)) return new Response('Origen no permitido', { status: 403 });
      const res = await routePartykitRequest(req, env as unknown as Record<string, unknown>);
      if (res) return res;
    }

    return new Response('ParesPeste server 🧦', { status: 200 });
  },
} satisfies ExportedHandler<Env>;
