import { Server, getServerByName, routePartykitRequest, type Connection, type WSMessage } from 'partyserver';
import {
  ALL_EMOTES,
  RADIO_MAX_B64,
  RADIO_MAX_MS,
  RADIO_MIMES,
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
  Hub: DurableObjectNamespace<Hub>;
  ALLOWED_ORIGINS?: string;
  /** Supabase: URL y clave pública («publishable»), para comprobar la sesión y leer tus amigos. */
  SUPABASE_URL?: string;
  SUPABASE_KEY?: string;
  /** Solo en local (.dev.vars): acepta sesiones de prueba «dev:<id>:<amigo1,amigo2>». */
  DEV_AUTH?: string;
  /** Webhook de un canal de Discord (secreto: `wrangler secret put DISCORD_WEBHOOK`). Sin él no se avisa nada. */
  DISCORD_WEBHOOK?: string;
  /** Dirección de la web, para los enlaces de los avisos. */
  SITE_URL?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Comprueba una sesión de Supabase y devuelve el id de la cuenta (null si no es válida). */
async function verifySession(env: Env, token: string): Promise<{ id: string; friends?: string[] } | null> {
  if (env.DEV_AUTH === '1' && token.startsWith('dev:')) {
    const [, id = '', fr = ''] = token.split(':');
    return UUID_RE.test(id) ? { id, friends: fr ? fr.split(',') : [] } : null;
  }
  const { SUPABASE_URL: url, SUPABASE_KEY: key } = env;
  if (!url || !key || !token || token.length > 4000) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const u = (await res.json()) as { id?: string };
    return u.id && UUID_RE.test(u.id) ? { id: u.id } : null;
  } catch {
    return null;
  }
}

const GRACE_MS = 60_000;
/** En la sala de espera (o entre rondas) se espera más: se puede ir a la tienda o al ranking y volver. */
const LOBBY_GRACE_MS = 10 * 60_000;
const HEARTBEAT_MS = 60_000;
/** Avisos de Discord: como mucho 20 por minuto en total (entre todas las salas). */
const DISCORD_MAX_PER_MIN = 20;

/** El hilo de Discord de una sala (id vacío: el webhook es de un canal sin hilos). */
interface DiscordThread {
  id: string;
  code: string;
  host: string;
  rounds: number;
  wins: Record<string, number>;
}
interface DiscordReq {
  content: string;
  /** crear un hilo nuevo (canal Foro) con este título */
  thread_name?: string;
  /** escribir dentro de este hilo */
  thread_id?: string;
  /** editar este mensaje (del webhook) en vez de escribir uno nuevo */
  edit?: string;
}
interface DiscordRes {
  ok: boolean;
  /** id del hilo creado ('' si el canal no admite hilos) */
  thread?: string;
}

/** Un nombre de jugador dentro de un aviso de Discord: sin formato ni menciones. */
function dname(name: string): string {
  return name.replace(/[\\*_~`|>#\[\]()@<:]/g, '').trim() || 'Jugador';
}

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
  return {
    back: id(c?.back, 'cesto'),
    frame: id(c?.frame, 'none'),
    peste: id(c?.peste, 'clasica'),
    fondo: id(c?.fondo, 'crema'),
    efecto: id(c?.efecto, 'ninguno'),
  };
}

// ------------------------------------------------------------------
// Sala de juego: una instancia por código de sala.
// ------------------------------------------------------------------
export class Room extends Server<Env> {
  private _game: Game | null = null;
  private pids = new Map<string, string>(); // secreto de conexión -> id público
  private chat: ChatMsg[] = [];
  private chatSeq = 0;
  /** Cada jugador solo ve los mensajes posteriores a su llegada (id público -> último id anterior). */
  private chatFrom = new Map<string, number>();
  private lastPhase = '';
  private lastChat = new Map<string, number>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastReport = 0;
  private lastReportKey = '';
  /** A quién sacó el anfitrión (conexión, id y cuenta): no puede volver a esta sala. */
  private banned = new Set<string>();
  private lastBug = new Map<string, number>();

  /** Reporte de fallo: guarda la partida completa (todas las manos) con el id del reporte del jugador. */
  private async bugReport(conn: Connection, id: unknown) {
    const { SUPABASE_URL: url, SUPABASE_KEY: key } = this.env;
    if (!url || !key || typeof id !== 'string' || !UUID_RE.test(id)) return;
    const now = Date.now();
    if (now - (this.lastBug.get(conn.id) ?? 0) < 20_000) return;
    this.lastBug.set(conn.id, now);
    const pid = this.pids.get(conn.id) ?? null;
    const payload = {
      at: new Date(now).toISOString(),
      reporter: pid,
      state: this.game.s,
      chat: this.chat.slice(-60),
      connections: [...this.getConnections()].map((c) => ({ pid: this.pids.get(c.id) ?? null })),
      banned: this.banned.size,
    };
    try {
      await fetch(`${url}/rest/v1/rpc/report_bug`, {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ rid: id, src: 'server', room_code: this.game.s.code, msg: null, payload }),
      });
    } catch {
      /* el reporte del jugador ya quedó guardado */
    }
  }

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
      taken: [...g.s.players, ...g.s.spectators].filter((p) => !p.left).map((p) => ({ avatar: p.avatar, name: p.name, ...(p.account ? { account: p.account } : {}) })),
      spectate: g.s.settings.spectate !== false,
    };
  }

  onConnect(conn: Connection) {
    // ¿ya estaba dentro (ausente)? Entonces el navegador vuelve a entrar solo
    const pid = this.pids.get(conn.id);
    const m = pid ? this.game.member(pid) : undefined;
    this.send(conn, { t: 'peek', room: { ...this.peek(), member: !!m && !m.left && !this.banned.has(pid!) } });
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
    for (const conn of this.getConnections()) {
      const pid = this.pids.get(conn.id);
      if (pid && this.game.member(pid)) this.sendChat(conn, pid);
    }
  }

  private sendChat(conn: Connection, pid: string) {
    const from = this.chatFrom.get(pid) ?? 0;
    this.send(conn, { t: 'chat', msgs: this.chat.filter((m) => m.id > from) });
  }

  /** El chat no se conserva: se borra al terminar la partida y cuando la sala se vacía. */
  private clearChat(note?: string) {
    this.chat = [];
    if (note) this.system(note);
    else for (const conn of this.getConnections()) this.send(conn, { t: 'chat', msgs: [] });
  }

  private watchPhase() {
    const phase = this.game.s.phase;
    if (phase === 'over' && this.lastPhase !== 'over' && this.lastPhase !== '') {
      this.clearChat('🧹 Partida terminada: el chat anterior se borró');
      this.noticeEnd();
    }
    if (phase === 'prep' && (this.lastPhase === 'lobby' || this.lastPhase === 'over')) this.noticeStart();
    this.lastPhase = phase;
  }

  // ----- avisos en Discord (solo de salas públicas: de las privadas no se cuenta nada) -----

  private get site() {
    return (this.env.SITE_URL || 'https://parespeste.v3d1.com').replace(/\/$/, '');
  }

  // Cada sala pública tiene su propio hilo (una publicación del canal Foro de Discord):
  // ahí van su apertura, sus rondas y su cierre. El hilo se guarda con la sala, así que
  // sigue sirviendo aunque Cloudflare reinicie la sala.
  private thread: DiscordThread | null = null;
  private threadLoaded = false;
  private dq: Promise<void> = Promise.resolve();

  /** Los avisos van en orden, uno tras otro (crear el hilo antes de escribir en él). */
  private queueDiscord(job: () => Promise<void>) {
    if (!this.env.DISCORD_WEBHOOK) return;
    this.dq = this.dq.then(job).catch(() => {
      /* los avisos son opcionales */
    });
  }

  private async hook(body: DiscordReq): Promise<DiscordRes> {
    // pasa por la lista de salas (una sola instancia): así se limita el total de avisos
    const stub = await getServerByName(this.env.RoomList, 'main');
    const res = await stub.fetch('https://rooms/discord', { method: 'POST', body: JSON.stringify(body) });
    return ((await res.json().catch(() => null)) as DiscordRes | null) ?? { ok: false };
  }

  private async loadThread() {
    if (this.threadLoaded) return;
    this.threadLoaded = true;
    this.thread = (await this.ctx.storage.get<DiscordThread>('discord')) ?? null;
  }

  private async saveThread() {
    if (this.thread) await this.ctx.storage.put('discord', this.thread);
    else await this.ctx.storage.delete('discord');
  }

  /** El hilo de esta sala (lo crea con el mensaje de apertura si aún no existe). */
  private async ensureThread(): Promise<DiscordThread | null> {
    await this.loadThread();
    if (this.thread) return this.thread;
    const g = this.game;
    const host = dname(g.player(g.s.hostId)?.name ?? '');
    // enlace sin <…>: Discord muestra la tarjeta de la sala («¡Ven a jugar conmigo!» con el código)
    const opener = `🧺 **${host}** abrió una sala pública: **${g.s.code}**\n🧦 Entra a jugar: ${this.site}/sala/${g.s.code}`;
    const r = await this.hook({ content: opener, thread_name: `🧺 ${g.s.code} · ${host}`.slice(0, 95) });
    if (!r.ok) return null;
    // r.thread vacío: el webhook es de un canal normal (sin hilos); los avisos van sueltos
    this.thread = { id: r.thread ?? '', code: g.s.code, host, rounds: 0, wins: {} };
    await this.saveThread();
    return this.thread;
  }

  /** Escribe en el hilo de la sala (o en el canal, si el webhook no es de un Foro). */
  private post(content: string) {
    if (!this.game.s.settings.isPublic) return;
    this.queueDiscord(async () => {
      const th = await this.ensureThread();
      if (!th) return;
      await this.hook(th.id ? { content, thread_id: th.id } : { content: `${content} · **${th.code}**` });
    });
  }

  /** Partida entre personas (al menos 2): las de una persona contra bots no se anuncian. */
  private peopleGame() {
    return this.game.s.players.filter((p) => !p.bot && !p.left).length >= 2;
  }

  private noticeOpen() {
    if (!this.game.s.settings.isPublic) return;
    this.queueDiscord(async () => {
      await this.ensureThread();
    });
  }

  private noticeStart() {
    const g = this.game;
    if (!this.peopleGame()) return;
    const names = g.s.players.filter((p) => !p.left).map((p) => (p.bot ? `🤖 ${dname(p.name)}` : dname(p.name)));
    const watch = g.s.settings.spectate !== false ? `\n👀 Mírala en directo: <${this.site}/sala/${g.s.code}?ver=1>` : '';
    this.post(`🎲 Empieza la ronda ${g.s.round}: ${names.join(', ')}${watch}`);
  }

  private noticeEnd() {
    const g = this.game;
    if (!this.peopleGame()) return;
    const first = g.s.players.find((p) => p.place === 1);
    const loser = g.player(g.s.loserId);
    const parts = [first ? `🏆 **${dname(first.name)}** ganó la ronda ${g.s.round}` : `🏁 Terminó la ronda ${g.s.round}`];
    if (loser) parts.push(`🪰 ${dname(loser.name)} se quedó con La Peste`);
    this.post(parts.join(' · '));
    const winner = first ? dname(first.name) : null;
    this.queueDiscord(async () => {
      await this.loadThread();
      if (!this.thread) return;
      this.thread.rounds += 1;
      if (winner) this.thread.wins[winner] = (this.thread.wins[winner] ?? 0) + 1;
      await this.saveThread();
    });
  }

  /** Ya no queda ninguna persona en la sala: se cierra su hilo. */
  private checkClosed() {
    const g = this.game;
    const people = [...g.s.players, ...g.s.spectators].some((p) => !p.bot && !p.left);
    if (people) return;
    this.queueDiscord(async () => {
      await this.loadThread();
      const th = this.thread;
      if (!th) return;
      this.thread = null;
      await this.saveThread();
      const best = Object.entries(th.wins).sort((a, b) => b[1] - a[1])[0];
      // solo rondas terminadas (una que se abandonó a medias no cuenta)
      const rounds = th.rounds === 0 ? '' : th.rounds === 1 ? ' · 1 ronda jugada' : ` · ${th.rounds} rondas jugadas`;
      const summary = `🔒 La sala cerró${rounds}${best ? ` · 👑 Más victorias: **${best[0]}** (${best[1]})` : ''}`;
      if (!th.id) {
        await this.hook({ content: `${summary} · **${th.code}**` });
        return;
      }
      await this.hook({ content: summary, thread_id: th.id });
      // el primer mensaje (el que se ve en la lista del Foro) pasa a decir que está cerrada
      await this.hook({
        edit: th.id,
        thread_id: th.id,
        content: `🔒 **Sala cerrada** · **${th.code}** de **${th.host}**${rounds}`,
      });
    });
  }

  /**
   * Entrar (o volver) a la sala. Con sesión iniciada, primero se comprueba la cuenta:
   * una cuenta ocupa un solo lugar, así que si ya está dentro desde otro dispositivo,
   * esta conexión toma ese lugar y la anterior queda fuera con un aviso.
   */
  // ----- una sala a la vez -----

  /** Quién es cada jugador para el registro de salas (su cuenta o, sin cuenta, su navegador). */
  private keyOf = new Map<string, string>();

  /** El registro de «en qué sala está cada uno» (vive en la lista de salas). */
  private async seats(body: { op: 'set' | 'get' | 'clear'; key: string; code?: string }): Promise<string | null> {
    try {
      const stub = await getServerByName(this.env.RoomList, 'main');
      const res = await stub.fetch('https://rooms/seat', { method: 'POST', body: JSON.stringify(body) });
      const out = (await res.json()) as { code?: string | null };
      return out.code ?? null;
    } catch {
      return null; // si el registro falla, se deja entrar
    }
  }

  /** Le pregunta (o le pide) algo a otra sala. */
  private async callRoom(code: string, what: 'has' | 'drop', key: string): Promise<boolean> {
    try {
      const stub = await getServerByName(this.env.Room, code);
      const res = await stub.fetch(`https://room/${what}`, { method: 'POST', body: JSON.stringify({ key, to: this.game.s.code }) });
      return ((await res.json()) as { ok?: boolean }).ok === true;
    } catch {
      return false;
    }
  }

  /** La otra sala donde sigues dentro (si el registro quedó viejo, se comprueba en esa sala). */
  private async whereElse(key: string): Promise<string | null> {
    const code = await this.seats({ op: 'get', key });
    if (!code || code === this.game.s.code) return null;
    if (await this.callRoom(code, 'has', key)) return code;
    void this.seats({ op: 'clear', key, code });
    return null;
  }

  /** El jugador de esta sala que corresponde a esa cuenta o navegador. */
  private pidFor(key: string): string | null {
    const g = this.game;
    const live = (id: string | undefined) => {
      const m = id ? g.member(id) : undefined;
      return m && !m.left && !m.bot ? m.id : null;
    };
    if (key.startsWith('g:')) return live(this.pids.get(key.slice(2)));
    return live([...g.s.players, ...g.s.spectators].find((p) => p.account === key && !p.left)?.id);
  }

  /** Otras salas preguntan si sigues aquí, o te sacan porque entraste a otra. */
  async onRequest(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const body = (await req.json().catch(() => null)) as { key?: string; to?: string } | null;
    const key = typeof body?.key === 'string' ? body.key : '';
    const pid = key ? this.pidFor(key) : null;
    if (url.pathname === '/has') return Response.json({ ok: !!pid });
    if (url.pathname === '/drop' && pid) {
      const g = this.game;
      const name = g.member(pid)?.name ?? '';
      g.leave(pid);
      this.keyOf.delete(pid);
      const to = typeof body?.to === 'string' ? body.to.slice(0, 8) : '';
      for (const c of this.getConnections()) {
        if (this.pids.get(c.id) !== pid) continue;
        this.pids.delete(c.id);
        this.send(c, { t: 'moved', to });
      }
      this.system(`${name} se fue`);
      this.update();
      return Response.json({ ok: true });
    }
    return Response.json({ ok: false });
  }

  private async hello(conn: Connection, msg: Extract<ClientMsg, { t: 'hello' }>) {
    const token = typeof msg.token === 'string' && msg.token ? msg.token : null;
    const who = token ? await verifySession(this.env, token) : null;
    const account = who?.id ?? null;
    const g = this.game;

    let pid = this.pids.get(conn.id);
    if (this.banned.has(conn.id) || (pid && this.banned.has(pid)) || (account && this.banned.has(account))) {
      this.send(conn, { t: 'kicked' });
      return;
    }
    if (account) {
      const twin = [...g.s.players, ...g.s.spectators].find((p) => !p.left && !p.bot && p.account === account && p.id !== pid);
      if (twin) {
        for (const c of this.getConnections()) {
          if (c.id === conn.id || this.pids.get(c.id) !== twin.id) continue;
          this.pids.delete(c.id);
          this.send(c, { t: 'replaced' });
        }
        // si esta conexión ya tenía otro lugar (raro), ese se libera
        if (pid && g.member(pid)) g.leave(pid);
        pid = twin.id;
        this.pids.set(conn.id, pid);
      }
    }

    const isNew = !pid || !g.member(pid);
    // una sola sala a la vez: tu cuenta (o, sin cuenta, este navegador)
    const key = account ?? `g:${conn.id}`;
    if (isNew) {
      const other = await this.whereElse(key);
      if (other && msg.moveFrom !== other) {
        this.send(conn, { t: 'elsewhere', code: other });
        this.send(conn, { t: 'peek', room: this.peek() });
        return;
      }
      if (other) await this.callRoom(other, 'drop', key);
    }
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
    if (brandNew) {
      g.s.settings.isPublic = msg.pub === true;
      // radio: encendida en salas privadas (amigos); apagada en las públicas (desconocidos)
      g.s.settings.radio = msg.pub !== true;
      // el último fondo que eligió como anfitrión
      if (typeof msg.scene === 'string' && /^[a-z0-9-]{1,24}$/.test(msg.scene)) g.s.settings.scene = msg.scene;
    }
    // su calcetín favorito (el motor solo usa los que existen)
    const fav = typeof msg.fav === 'string' && /^[a-z0-9-]{1,24}$/.test(msg.fav) ? msg.fav : undefined;
    // sus medias legendarias (el motor solo usa las que existen)
    const legends = Array.isArray(msg.legends) ? msg.legends.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,24}$/.test(x)).slice(0, 24) : undefined;
    const p = g.join({ id: pid, name, avatar, cosmetics: cleanCosmetics(msg.cosmetics), layout, watch: isNew && msg.watch === true, fav, legends });
    // enlazada a su cuenta (para ver su perfil y agregarlo)
    p.account = account;
    if (isNew) {
      this.chatFrom.set(pid, this.chatSeq); // no ve lo que se habló antes de llegar
      this.system(`${p.name} llegó a la lavandería`);
      void this.seats({ op: 'set', key, code: g.s.code });
    }
    this.keyOf.set(pid, key);
    this.sendChat(conn, pid);
    this.update();
  }

  onMessage(conn: Connection, raw: WSMessage) {
    // los mensajes de radio traen audio: son los únicos que pueden ser grandes
    if (typeof raw !== 'string' || raw.length > (raw.startsWith('{"t":"radio"') ? RADIO_MAX_B64 + 400 : 8000)) return;
    let msg: ClientMsg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const g = this.game;

    if (msg.t === 'hello') {
      void this.hello(conn, msg);
      return;
    }
    if (msg.t === 'bugReport') {
      void this.bugReport(conn, msg.id);
      return;
    }

    const pid = this.pids.get(conn.id);
    if (!pid) return;
    const me = g.member(pid);
    if (!me) return;

    let res: { ok: boolean; error?: string } = { ok: true };
    const isPlay = ['ready', 'steal', 'pair', 'draw', 'end', 'arrangeReady'].includes(msg.t);

    switch (msg.t) {
      case 'settings':
        res = g.updateSettings(pid, msg.patch ?? {});
        break;
      case 'addBot':
        res = g.addBot(pid, msg.cosmetics ? cleanCosmetics(msg.cosmetics) : undefined);
        break;
      case 'seat':
        res = g.moveSeat(pid, String(msg.id), Number(msg.dir));
        break;
      case 'host': {
        res = g.giveHost(pid, String(msg.id));
        const to = g.member(String(msg.id));
        if (res.ok && to) this.system(`👑 ${to.name} ahora es el anfitrión`);
        break;
      }
      case 'kick': {
        const target = g.member(msg.id);
        res = g.kick(pid, msg.id);
        if (res.ok && target) {
          this.banned.add(target.id);
          if (target.account) this.banned.add(target.account);
          for (const c of this.getConnections()) {
            if (this.pids.get(c.id) !== target.id) continue;
            this.banned.add(c.id);
            this.pids.delete(c.id);
            this.send(c, { t: 'kicked' });
          }
          this.system(`${target.name} salió de la sala`);
        }
        break;
      }
      case 'start':
        res = g.requestStart(pid);
        break;
      case 'cancelStart':
        res = g.cancelStart(pid);
        break;
      case 'abort':
        res = g.abort(pid);
        if (res.ok) this.system('🛑 El anfitrión terminó la partida: todos de vuelta a la sala');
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
      case 'arrangeReady':
        res = g.arrangeReady(pid);
        break;
      case 'item':
        res = g.useItem(pid, {
          cards: Array.isArray(msg.cards) ? msg.cards.slice(0, 8).map(String) : undefined,
          target: typeof msg.target === 'string' ? msg.target : undefined,
          to: msg.to === 'player' || msg.to === 'pile' ? msg.to : undefined,
        });
        break;
      case 'grab':
        res = g.grabItem(pid);
        break;
      case 'hookPick':
        res = g.hookPick(pid, String(msg.card ?? ''));
        break;
      case 'offer':
        res = g.offerCard(pid, msg.index === null ? null : Number(msg.index), typeof msg.card === 'string' ? msg.card : null);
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
      case 'radio': {
        // solo quien juega (no los que miran), con la radio encendida y un mensaje a la vez
        if (!g.s.settings.radio || me.bot || !g.player(pid)) return;
        const ms = Math.round(Number(msg.ms));
        const mime = String(msg.mime ?? '').split(';')[0].trim();
        if (typeof msg.audio !== 'string' || !msg.audio || msg.audio.length > RADIO_MAX_B64) return;
        if (!/^[A-Za-z0-9+/=]+$/.test(msg.audio) || !RADIO_MIMES.includes(mime) || !(ms > 0)) return;
        const until = this.lastChat.get(`r:${pid}`) ?? 0;
        if (Date.now() < until) return;
        const dur = Math.min(ms, RADIO_MAX_MS);
        this.lastChat.set(`r:${pid}`, Date.now() + dur + 300);
        const out = JSON.stringify({ t: 'radio', from: pid, audio: msg.audio, mime, ms: dur } satisfies ServerMsg);
        for (const c of this.getConnections()) {
          const cp = this.pids.get(c.id);
          if (cp && cp !== pid && g.member(cp)) c.send(out);
        }
        return;
      }
      case 'radioRec': {
        // aviso de «está grabando»: el «on» va con freno; el «off» siempre pasa para que no quede el punto rojo
        if (!g.s.settings.radio || me.bot || !g.player(pid)) return;
        const on = msg.on === true;
        if (on) {
          const last = this.lastChat.get(`rr:${pid}`) ?? 0;
          if (Date.now() - last < 600) return;
          this.lastChat.set(`rr:${pid}`, Date.now());
        }
        const out = JSON.stringify({ t: 'radioRec', from: pid, on } satisfies ServerMsg);
        for (const c of this.getConnections()) {
          const cp = this.pids.get(c.id);
          if (cp && cp !== pid && g.member(cp)) c.send(out);
        }
        return;
      }
      case 'sit':
        res = g.sit(pid);
        if (res.ok) this.system(`${me.name} quiere jugar`);
        break;
      case 'leave': {
        g.leave(pid);
        this.system(`${me.name} se fue`);
        this.pids.delete(conn.id);
        const key = this.keyOf.get(pid);
        if (key) void this.seats({ op: 'clear', key, code: g.s.code });
        this.keyOf.delete(pid);
        break;
      }
      default:
        return;
    }

    if (res.ok && isPlay && !me.bot) {
      me.timeouts = 0;
      me.auto = false;
    }
    if (!res.ok && res.error) this.send(conn, { t: 'error', error: res.error });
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
    // sala vacía: el chat se borra
    if (![...this.getConnections()].some((c) => c.id !== conn.id && this.pids.has(c.id))) {
      this.chat = [];
      this.chatFrom.clear();
    }
    this.update();
  }

  private update() {
    this.watchPhase();
    this.broadcastState();
    this.schedule();
    void this.report();
    this.checkClosed();
  }

  /** Cuánto se espera a que vuelva alguien antes de cerrar una sala sin nadie conectado. */
  private grace() {
    const ph = this.game.s.phase;
    return ph === 'lobby' || ph === 'over' ? LOBBY_GRACE_MS : GRACE_MS;
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const g = this.game;
    const now = Date.now();
    const times: number[] = [];
    const wake = g.nextWakeup(this.grace());
    if (wake !== null) times.push(wake);
    const autos = g.pendingAuto();
    if (autos.length) {
      const robberStealing = g.s.phase === 'turn' && g.s.step === 'steal';
      // con el Gancho el bot "mira" el cesto un rato: así todos alcanzan a ver el cara a cara
      const hooking = g.s.phase === 'turn' && g.s.step === 'hook';
      // el bot que roba se toma su tiempo en cada paso (apunta, duda, roba): una pausa que varía un poco
      times.push(
        now +
          (g.s.phase === 'prep'
            ? 700
            : hooking
              ? 3200 + Math.floor(Math.random() * 1200)
              : robberStealing
                ? 1000 + Math.floor(Math.random() * 700)
                : 850),
      );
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
    const aim = g.s.aim;
    g.tick();
    if (g.s.round !== round) this.system(`¡Ronda ${g.s.round}! A buscar pares…`);
    if (paused && !g.s.pause) this.system('▶️ Se acabó la pausa: ¡a jugar!');
    const changedState = g.s.round !== round || (paused && !g.s.pause) || (counting && g.s.startAt === null);
    const expired = g.expireDisconnected(this.grace());
    if (expired) {
      this.system('Alguien no volvió: sus calcetines se repartieron');
      this.checkClosed();
    }
    for (const id of g.pendingAuto()) g.autoStep(id);
    this.watchPhase();
    // (un bot que apunta a otro calcetín no deja evento, pero los demás tienen que verlo)
    if (g.s.seq !== before || expired || changedState || g.s.aim !== aim) this.broadcastState();
    this.schedule();
    void this.report(true);
  }

  /** Publica la sala en la lista de salas públicas. */
  private async report(heartbeat = false) {
    const g = this.game;
    const humans = g.s.players.filter((p) => !p.bot && p.connected).length;
    const open = g.s.settings.isPublic && g.s.phase === 'lobby' && humans > 0 && g.s.players.length < g.s.settings.maxPlayers;
    // partida en curso de una sala pública con espectadores: sale en la portada para mirarla
    const watch = g.s.settings.isPublic && g.s.settings.spectate !== false && (g.s.phase === 'prep' || g.s.phase === 'turn') && humans > 0;
    const listed = open || watch;
    if (open) this.noticeOpen();
    const host = g.player(g.s.hostId)?.name ?? '';
    const watchers = g.s.spectators.filter((p) => p.watching && p.connected).length;
    const key = listed ? `${g.s.players.length}/${g.s.settings.maxPlayers}/${host}/${watch ? 'w' + watchers : 'o'}` : 'off';
    const now = Date.now();
    if (key === this.lastReportKey && !(heartbeat && listed && now - this.lastReport > HEARTBEAT_MS - 5000)) return;
    const summary: RoomSummary = {
      code: g.s.code,
      host,
      players: g.s.players.length,
      max: g.s.settings.maxPlayers,
      phase: g.s.phase,
      updatedAt: now,
      watch,
      watchers,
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
    if (req.method === 'POST' && url.pathname === '/discord') return this.discord(req);
    if (req.method === 'POST' && url.pathname === '/seat') return this.seat(req);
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
    // primero las salas abiertas (para jugar), luego las partidas que se pueden mirar
    const list = [...rooms.values()].sort((a, b) => Number(!!a.watch) - Number(!!b.watch) || b.players - a.players).slice(0, 30);
    return Response.json(list);
  }

  /** En qué sala está cada cuenta (o navegador): para que nadie esté en dos a la vez. */
  private async seat(req: Request): Promise<Response> {
    const b = (await req.json().catch(() => null)) as { op?: string; key?: string; code?: string } | null;
    const key = typeof b?.key === 'string' && b.key.length <= 80 ? `seat:${b.key}` : '';
    if (!key) return Response.json({ code: null });
    const cur = (await this.ctx.storage.get<string>(key)) ?? null;
    if (b?.op === 'set' && typeof b.code === 'string') await this.ctx.storage.put(key, b.code.slice(0, 8));
    else if (b?.op === 'clear' && cur === b.code) await this.ctx.storage.delete(key);
    return Response.json({ code: b?.op === 'get' ? cur : null });
  }

  // avisos de Discord de todas las salas: se limitan aquí para no saturar el canal
  private sent: number[] = [];
  private async discord(req: Request): Promise<Response> {
    const hook = this.env.DISCORD_WEBHOOK;
    const body = (await req.json().catch(() => null)) as DiscordReq | null;
    const content = typeof body?.content === 'string' ? body.content.slice(0, 1900) : '';
    const no = (why: string) => Response.json({ ok: false, why } satisfies DiscordRes & { why: string });
    if (!hook || !content || !body) return no('off');
    const now = Date.now();
    this.sent = this.sent.filter((t) => now - t < 60_000);
    if (this.sent.length >= DISCORD_MAX_PER_MIN) return no('limit');
    this.sent.push(now);
    const idOk = (v: unknown): v is string => typeof v === 'string' && /^\d{5,25}$/.test(v);
    // sin menciones: un nombre como «@everyone» no avisa a nadie
    const payload = { content, allowed_mentions: { parse: [] as string[] } };
    try {
      if (body.edit) {
        if (!idOk(body.edit) || !idOk(body.thread_id)) return no('bad');
        const r = await fetch(`${hook}/messages/${body.edit}?thread_id=${body.thread_id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        return Response.json({ ok: r.ok } satisfies DiscordRes);
      }
      if (body.thread_id) {
        if (!idOk(body.thread_id)) return no('bad');
        const r = await fetch(`${hook}?thread_id=${body.thread_id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        return Response.json({ ok: r.ok } satisfies DiscordRes);
      }
      if (body.thread_name) {
        // canal Foro: el mensaje abre una publicación nueva; ?wait=true devuelve su id
        const r = await fetch(`${hook}?wait=true`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, thread_name: String(body.thread_name).slice(0, 100) }),
        });
        if (r.ok) {
          const m = (await r.json().catch(() => null)) as { channel_id?: string } | null;
          if (m?.channel_id) return Response.json({ ok: true, thread: m.channel_id } satisfies DiscordRes);
        }
        // canal normal (no Foro): no se pueden abrir hilos; el aviso va suelto
        if (r.status !== 400) return no(`http ${r.status}`);
      }
      const r = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      return Response.json({ ok: r.ok, thread: '' } satisfies DiscordRes);
    } catch {
      return no('net');
    }
  }
}

// ------------------------------------------------------------------
// Centro social (una sola instancia): quién de tus amigos está conectado, invitaciones a
// salas y mensajes entre amigos. Los mensajes NO se guardan: se entregan en vivo a las
// pestañas abiertas del amigo y, si no está conectado, se avisa de que no llegó.
// Hiberna entre mensajes: no gasta mientras nadie habla.
// ------------------------------------------------------------------
type HubStatus = 'online' | 'lobby' | 'playing';
interface HubConn {
  uid: string;
  st: HubStatus;
}
type HubIn =
  | { t: 'auth'; token: string }
  | { t: 'where'; st: HubStatus }
  | { t: 'refresh'; token: string; nudge?: string }
  | { t: 'invite'; to: string; room: string }
  | { t: 'dm'; to: string; text: string }
  | { t: 'visit'; to: string };

const RANK: Record<HubStatus, number> = { online: 1, lobby: 2, playing: 3 };
const MAX_TABS = 6;

export class Hub extends Server<Env> {
  static options = { hibernate: true };
  private friendCache = new Map<string, Set<string>>();
  private rate = new Map<string, number>();

  private allow(key: string, ms: number) {
    const now = Date.now();
    if (now - (this.rate.get(key) ?? 0) < ms) return false;
    if (this.rate.size > 5000) this.rate.clear();
    this.rate.set(key, now);
    return true;
  }

  private connsOf(uid: string, skip?: string) {
    const out: Connection<HubConn>[] = [];
    for (const c of this.getConnections<HubConn>()) if (c.id !== skip && c.state?.uid === uid) out.push(c);
    return out;
  }

  private statusOf(uid: string, skip?: string): HubStatus | 'offline' {
    let best: HubStatus | 'offline' = 'offline';
    for (const c of this.connsOf(uid, skip)) if (best === 'offline' || RANK[c.state!.st] > RANK[best]) best = c.state!.st;
    return best;
  }

  private toUser(uid: string, msg: unknown, skip?: string) {
    const raw = JSON.stringify(msg);
    const conns = this.connsOf(uid, skip);
    for (const c of conns) c.send(raw);
    return conns.length;
  }

  private verify(token: string) {
    return verifySession(this.env, token);
  }

  /** Lee tus amigos de Supabase con TU sesión (las reglas RLS deciden qué se ve). */
  private async loadFriends(token: string, who: { id: string; friends?: string[] }) {
    let ids = who.friends;
    if (!ids) {
      try {
        const res = await fetch(`${this.env.SUPABASE_URL}/rest/v1/rpc/friends`, {
          method: 'POST',
          headers: { apikey: this.env.SUPABASE_KEY!, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: '{}',
        });
        if (res.ok) ids = ((await res.json()) as { id: string; state: string }[]).filter((r) => r.state === 'friend').map((r) => r.id);
      } catch {
        /* se queda con la lista anterior */
      }
    }
    const set = ids ? new Set(ids.filter((x) => UUID_RE.test(x))) : await this.friendsOf(who.id);
    this.friendCache.set(who.id, set);
    await this.ctx.storage.put(`fr:${who.id}`, [...set]);
    return set;
  }

  private async friendsOf(uid: string) {
    let s = this.friendCache.get(uid);
    if (!s) {
      s = new Set((await this.ctx.storage.get<string[]>(`fr:${uid}`)) ?? []);
      this.friendCache.set(uid, s);
    }
    return s;
  }

  /** Cuenta tu estado a tus amigos conectados. */
  private async announce(uid: string, skip?: string) {
    const st = this.statusOf(uid, skip);
    for (const f of await this.friendsOf(uid)) this.toUser(f, { t: 'presence', list: [{ id: uid, st }] });
  }

  private async snapshot(conn: Connection, uid: string) {
    const list = [...(await this.friendsOf(uid))].map((id) => ({ id, st: this.statusOf(id) }));
    conn.send(JSON.stringify({ t: 'presence', list, full: true }));
  }

  async onMessage(conn: Connection<HubConn>, raw: WSMessage) {
    if (typeof raw !== 'string' || raw.length > 6000) return;
    let msg: HubIn;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const me = conn.state?.uid;

    if (msg.t === 'auth') {
      if (me) return;
      const token = String(msg.token ?? '');
      const who = await this.verify(token);
      if (!who) {
        conn.send(JSON.stringify({ t: 'denied' }));
        return conn.close(4001, 'auth');
      }
      if (this.connsOf(who.id).length >= MAX_TABS) {
        conn.send(JSON.stringify({ t: 'denied', why: 'tabs' }));
        return conn.close(4002, 'tabs');
      }
      const before = this.statusOf(who.id);
      conn.setState({ uid: who.id, st: 'online' });
      await this.loadFriends(token, who);
      conn.send(JSON.stringify({ t: 'hi', id: who.id }));
      await this.snapshot(conn, who.id);
      if (this.statusOf(who.id) !== before) await this.announce(who.id);
      return;
    }
    if (!me) return;

    switch (msg.t) {
      case 'where': {
        if (!(msg.st in RANK)) return;
        const before = this.statusOf(me);
        conn.setState({ uid: me, st: msg.st });
        if (this.statusOf(me) !== before) await this.announce(me);
        return;
      }
      case 'refresh': {
        // tras aceptar, enviar o quitar una amistad: se vuelve a leer la lista y se avisa al otro
        if (!this.allow(`r:${conn.id}`, 800)) return;
        const token = String(msg.token ?? '');
        const who = await this.verify(token);
        if (!who || who.id !== me) return;
        const old = new Set(await this.friendsOf(me));
        const now = await this.loadFriends(token, who);
        const st = this.statusOf(me);
        for (const f of new Set([...old, ...now])) this.toUser(f, { t: 'presence', list: [{ id: me, st: now.has(f) ? st : 'offline' }] });
        for (const c of this.connsOf(me)) await this.snapshot(c, me);
        if (typeof msg.nudge === 'string' && UUID_RE.test(msg.nudge) && msg.nudge !== me && this.allow(`n:${me}:${msg.nudge}`, 800)) {
          this.toUser(msg.nudge, { t: 'changed' });
        }
        return;
      }
      case 'invite': {
        const room = String(msg.room ?? '').toUpperCase();
        if (!/^[A-Z0-9]{5}$/.test(room) || !(await this.friendsOf(me)).has(msg.to)) return;
        if (!this.allow(`i:${me}:${msg.to}`, 4000)) return conn.send(JSON.stringify({ t: 'slow', to: msg.to }));
        const n = this.toUser(msg.to, { t: 'invite', from: me, room, at: Date.now() });
        conn.send(JSON.stringify(n ? { t: 'sent', to: msg.to } : { t: 'offline', to: msg.to }));
        return;
      }
      case 'visit': {
        // alguien abrió tu ficha: se te avisa (una vez cada 10 minutos por persona; tu cliente decide si lo muestra)
        const to = String(msg.to ?? '');
        if (!/^[0-9a-f-]{36}$/i.test(to) || to === me) return;
        if (!this.allow(`v:${me}:${to}`, 10 * 60_000)) return;
        this.toUser(to, { t: 'visit', from: me, at: Date.now() });
        return;
      }
      case 'dm': {
        const text = clean(msg.text, 300);
        if (!text || !(await this.friendsOf(me)).has(msg.to)) return;
        if (!this.allow(`d:${me}`, 350)) return;
        const m = { t: 'dm', id: newId(), from: me, to: msg.to, text, at: Date.now() };
        if (!this.toUser(msg.to, m)) return conn.send(JSON.stringify({ t: 'offline', to: msg.to }));
        this.toUser(me, m); // también a tus otras pestañas
        return;
      }
    }
  }

  async onClose(conn: Connection<HubConn>) {
    const me = conn.state?.uid;
    if (!me) return;
    await this.announce(me, conn.id);
    if (!this.connsOf(me, conn.id).length) {
      this.friendCache.delete(me);
      await this.ctx.storage.delete(`fr:${me}`);
    }
  }

  async onError(conn: Connection<HubConn>) {
    await this.onClose(conn);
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
