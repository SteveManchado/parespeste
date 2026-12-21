'use client';

// Ideas de la comunidad: cualquiera propone una mejora y los demás la apoyan con su voto.
// Cada idea dice quién la propuso; cuando se hace, se le agradece en la misma tarjeta.
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Avatar, Footer, TopNav } from '@/components/bits';
import { askConfirm } from '@/components/Confirm';
import { openProfile } from '@/components/ProfileCard';
import { authEnabled, useAuth } from '@/lib/auth';
import { getItem } from '@/lib/cosmetics';
import { Rich, useT } from '@/lib/i18n';
import { ico } from '@/lib/icons';
import { IDEA_KINDS, IDEA_STATUS, deleteIdea, listIdeas, postIdea, voteIdea, type Idea, type IdeaKind } from '@/lib/ideas';

type Tab = 'top' | 'new' | 'done';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'top', label: 'Más apoyadas', icon: '🔥' },
  { key: 'new', label: 'Nuevas', icon: '🆕' },
  { key: 'done', label: 'Hechas', icon: '✅' },
];

export function Ideas() {
  const t = useT();
  const auth = useAuth();
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('top');
  const [writing, setWriting] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null);
  const [note, setNote] = useState<{ text: string; tone: 'good' | 'bad' } | null>(null);

  const load = async () => {
    const r = await listIdeas();
    if ('error' in r) setFailed(true);
    else {
      setFailed(false);
      setIdeas(r.ideas);
    }
  };
  useEffect(() => {
    if (!auth.ready) return;
    void load();
  }, [auth.ready, auth.user?.id]);

  const shown = useMemo(() => {
    const list = ideas ?? [];
    if (tab === 'done') return list.filter((i) => i.status === 'hecha');
    if (tab === 'new') return [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
    return list
      .filter((i) => i.status !== 'hecha' && i.status !== 'descartada')
      .sort((a, b) => b.votes - a.votes || b.created_at.localeCompare(a.created_at));
  }, [ideas, tab]);

  const say = (text: string, tone: 'good' | 'bad' = 'bad') => {
    setNote({ text, tone });
    setTimeout(() => setNote((n) => (n?.text === text ? null : n)), 4000);
  };

  const vote = async (idea: Idea) => {
    if (!auth.user) return say(t('Entra con tu cuenta para apoyar ideas'));
    const up = !idea.voted;
    // se ve al momento; si falla, vuelve atrás
    setIdeas((l) => l?.map((i) => (i.id === idea.id ? { ...i, voted: up, votes: i.votes + (up ? 1 : -1) } : i)) ?? l);
    const r = await voteIdea(idea.id, up);
    if ('error' in r) {
      setIdeas((l) => l?.map((i) => (i.id === idea.id ? idea : i)) ?? l);
      say(t(r.error));
    } else setIdeas((l) => l?.map((i) => (i.id === idea.id ? { ...i, votes: r.votes } : i)) ?? l);
  };

  const remove = async (idea: Idea) => {
    const ok = await askConfirm(t('¿Borrar tu idea «{title}»? Se pierden sus votos', { title: idea.title }), { icon: '🗑️', yes: t('Borrar'), no: t('Mejor no') });
    if (!ok) return;
    if (await deleteIdea(idea.id)) setIdeas((l) => l?.filter((i) => i.id !== idea.id) ?? l);
    else say(t('No se pudo borrar: puede que el equipo ya la esté mirando'));
  };

  return (
    <>
      <TopNav />
      <main className="shell ideas-page">
        <h1 className="page-title">{ico(t('💡 Ideas de la comunidad'))}</h1>
        <p className="muted ideas-intro">
          <Rich text={t('Propón mejoras para ParesPeste y **apoya** las que te gusten. Las más apoyadas pasan primero por la lavadora, y cada idea lleva el nombre de quien la tuvo')} />
        </p>

        {!authEnabled ? (
          <p className="panel muted ideas-empty">{t('Las ideas necesitan cuentas: aún no están activas')}</p>
        ) : (
          <>
            <section className="panel ideas-new">
              {writing ? (
                <IdeaForm
                  onCancel={() => setWriting(false)}
                  onDone={async (id) => {
                    setWriting(false);
                    setTab('new');
                    setFresh(id);
                    say(t('¡Gracias! Tu idea ya está publicada'), 'good');
                    await load();
                  }}
                  onError={(e) => say(t(e))}
                />
              ) : auth.user ? (
                <div className="ideas-cta">
                  <span>{ico(t('🧠 ¿Se te ocurre algo para el juego?'))}</span>
                  <button type="button" className="btn" onClick={() => setWriting(true)}>
                    {ico(t('💡 Proponer una idea'))}
                  </button>
                </div>
              ) : (
                <div className="ideas-cta">
                  <span>{t('Entra con tu cuenta para proponer y apoyar ideas')}</span>
                  <Link className="btn" href="/cuenta">
                    {t('Entrar')}
                  </Link>
                </div>
              )}
            </section>

            {note && <p className={`ideas-note ${note.tone}`} role="status">{ico(note.text)}</p>}

            <nav className="chips ideas-tabs" role="tablist" aria-label={t('Ideas de la comunidad')}>
              {TABS.map((x) => (
                <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} className={`chip ${tab === x.key ? 'on' : ''}`} onClick={() => setTab(x.key)}>
                  {ico(x.icon)} {t(x.label)}
                </button>
              ))}
            </nav>

            {failed ? (
              <p className="panel muted ideas-empty">{t('No se pudieron cargar las ideas. Prueba de nuevo en un rato')}</p>
            ) : ideas === null ? (
              <p className="muted ideas-empty">{t('Cargando…')}</p>
            ) : shown.length === 0 ? (
              <p className="panel muted ideas-empty">
                {tab === 'done' ? t('Todavía no hay ideas hechas. ¡Apoya las que quieras ver en el juego!') : t('Todavía no hay ideas. ¡Sé el primero en proponer una!')}
              </p>
            ) : (
              <ul className="ideas-list">
                {shown.map((i) => (
                  <IdeaCard key={i.id} idea={i} fresh={fresh === i.id} onVote={() => vote(i)} onDelete={() => remove(i)} />
                ))}
              </ul>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}

function IdeaForm({ onCancel, onDone, onError }: { onCancel: () => void; onDone: (id: number) => void; onError: (e: string) => void }) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [kind, setKind] = useState<IdeaKind>('idea');
  const [busy, setBusy] = useState(false);
  const ok = title.trim().length >= 4 && !busy;
  return (
    <form
      className="idea-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ok) return;
        setBusy(true);
        const r = await postIdea(title.trim(), body.trim(), kind);
        setBusy(false);
        if ('error' in r) onError(r.error);
        else onDone(r.id);
      }}
    >
      <h2>{ico(t('💡 Tu idea'))}</h2>
      <label>
        <span>{t('Título')}</span>
        <input value={title} maxLength={80} placeholder={t('Por ejemplo: guardar mis formas de ordenar')} onChange={(e) => setTitle(e.target.value)} autoFocus />
      </label>
      <label>
        <span>
          {t('Cuéntala')} <small className="muted">{t('(opcional)')}</small>
        </span>
        <textarea value={body} maxLength={600} rows={4} placeholder={t('¿Qué te gustaría y por qué?')} onChange={(e) => setBody(e.target.value)} />
        <small className="muted idea-count">{body.length}/600</small>
      </label>
      <div className="chips idea-kinds" role="radiogroup" aria-label={t('Tipo')}>
        {IDEA_KINDS.map((k) => (
          <button key={k.key} type="button" role="radio" aria-checked={kind === k.key} className={`chip ${kind === k.key ? 'on' : ''}`} onClick={() => setKind(k.key)}>
            {ico(k.icon)} {t(k.label)}
          </button>
        ))}
      </div>
      <p className="muted small">{t('Puedes proponer hasta 3 ideas al día. Se ven con tu nombre')}</p>
      <div className="actions">
        <button type="button" className="btn ghost" onClick={onCancel}>
          {t('Cancelar')}
        </button>
        <button type="submit" className="btn" disabled={!ok}>
          {busy ? t('Enviando…') : t('Publicar idea')}
        </button>
      </div>
    </form>
  );
}

function IdeaCard({ idea, fresh, onVote, onDelete }: { idea: Idea; fresh: boolean; onVote: () => void; onDelete: () => void }) {
  const t = useT();
  const st = IDEA_STATUS[idea.status];
  const kind = IDEA_KINDS.find((k) => k.key === idea.kind) ?? IDEA_KINDS[0];
  const emoji = (idea.author_avatar && getItem(idea.author_avatar)?.emoji) || '🧦';
  const frame = idea.author_frame ? idea.author_frame.split(':')[1] : undefined;
  const name = idea.author_name ?? t('Alguien de la comunidad');
  const when = new Date(idea.created_at).toLocaleDateString(t.lang, { day: 'numeric', month: 'short', year: 'numeric' });
  const closed = idea.status === 'descartada';
  const who = (
    <>
      <Avatar emoji={emoji} frame={frame} size={26} />
      <b>{name}</b>
      {idea.mine && <span className="muted">{t('(tú)')}</span>}
    </>
  );
  return (
    <li className={`idea-card s-${idea.status} ${fresh ? 'fresh' : ''}`}>
      <button
        type="button"
        className={`idea-vote ${idea.voted ? 'on' : ''}`}
        aria-pressed={idea.voted}
        disabled={closed}
        title={idea.voted ? t('Quitar mi apoyo') : t('Apoyar esta idea')}
        onClick={onVote}
      >
        <span className="iv-arrow" aria-hidden>
          ▲
        </span>
        <b>{idea.votes}</b>
        <small>{idea.voted ? t('Apoyada') : t('Apoyar')}</small>
      </button>
      <div className="idea-body">
        <div className="idea-tags">
          <span className={`idea-status s-${idea.status}`}>{ico(`${st.icon} ${t(st.label)}`)}</span>
          <span className="idea-kind">{ico(`${kind.icon} ${t(kind.label)}`)}</span>
        </div>
        <h3>{idea.title}</h3>
        {idea.body && <p className="idea-text">{idea.body}</p>}
        {idea.status === 'hecha' && <p className="idea-thanks">{ico(t('🙌 ¡Gracias, {name}! Esta idea ya está en el juego', { name }))}</p>}
        {idea.note && (
          <p className="idea-team">
            <b>{ico(t('🧺 El equipo:'))}</b> {idea.note}
          </p>
        )}
        <div className="idea-foot">
          {idea.author_uid ? (
            <button
              type="button"
              className="idea-who open"
              title={t('Ver perfil de {name}', { name })}
              onClick={() => openProfile({ name, avatar: emoji, frame: frame ?? 'none', account: idea.author_uid, you: idea.mine })}
            >
              {who}
            </button>
          ) : (
            <span className="idea-who">{who}</span>
          )}
          <small className="muted">{when}</small>
          {idea.mine && idea.status === 'nueva' && (
            <button type="button" className="link-btn idea-del" onClick={onDelete}>
              {t('Borrar')}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
