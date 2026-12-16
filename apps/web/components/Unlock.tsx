'use client';

// «Qué lo desbloqueó»: el reto o la condición de una carta o un cosmético, con ✓ si ya se cumplió.

import { CHALLENGES, ROMAN, challengeState, prizeItems, type Challenge, type Prize } from '@/lib/challenges';
import type { Item } from '@/lib/cosmetics';
import { levelOf, owns, type Profile } from '@/lib/profile';
import { specialAt } from '@/lib/calcepedia';
import { useT, type T } from '@/lib/i18n';
import { ico } from '@/lib/icons';

/** El reto que da este premio (el primero que lo tenga). */
export const challengeFor = (pred: (p: Prize) => boolean): Challenge | undefined => CHALLENGES.find((c) => pred(c.prize));

/** «Al podio II: Sal de primero 5 veces». */
export function retoText(c: Challenge, t: T) {
  const what = c.goal === 1 && c.one ? t(c.one) : t(c.desc, { n: c.goal });
  return `${t(c.name)} ${ROMAN[c.tier]}: ${what}`;
}

function Line({ done, children }: { done: boolean; children: React.ReactNode }) {
  return <p className={`unlock-note ${done ? 'done' : ''}`}>{children}</p>;
}

/** Para un cosmético que se gana con un reto o al subir de nivel. */
export function ItemUnlock({ item, profile }: { item: Item; profile: Profile | null }) {
  const t = useT();
  const p = item.price;
  if (p.type === 'reward') {
    const c = challengeFor((pr) => prizeItems(pr).includes(item.id));
    if (!c) return null;
    const st = challengeState(profile, c);
    const done = st === 'claimed' || (!!profile && owns(profile, item));
    const have = profile ? Math.min(c.goal, c.progress(profile)) : 0;
    return (
      <Line done={done}>
        {done ? ico(t('✓ Lo ganaste con el reto «{reto}»', { reto: retoText(c, t) })) : ico(t('🏆 Se gana con el reto «{reto}»', { reto: retoText(c, t) }))}
        {!done && (
          <small className="muted">
            {' '}
            · {have}/{c.goal}
            {st === 'ready' ? ` · ${t('¡Ya puedes reclamarlo!')}` : ''}
          </small>
        )}
      </Line>
    );
  }
  if (p.type === 'level' && profile && levelOf(profile.xp).level >= p.level)
    return <Line done>{ico(t('✓ Desbloqueado al llegar a nivel {n}', { n: p.level }))}</Line>;
  return null;
}

/** Para la media especial de un calcetín: por reto o por pares guardados. */
export function SpecialUnlock({ kind, profile }: { kind: string; profile: Profile | null }) {
  const t = useT();
  const has = !!profile?.specials?.includes(kind);
  const n = profile?.socks?.[kind] ?? 0;
  const need = specialAt(kind);
  const c = challengeFor((pr) => pr.special === kind);
  const byReto = c && profile?.claimed?.includes(c.id);
  if (has)
    return (
      <Line done>
        {byReto ? ico(t('✓ Especial ganada con el reto «{reto}»', { reto: retoText(c!, t) })) : ico(t('✓ Especial desbloqueada al guardar {n} pares', { n: Math.max(need, Math.min(n, need)) }))}
      </Line>
    );
  return (
    <Line done={false}>
      {ico(t('🔒 Especial: guarda {n} pares', { n: need }))}
      {c && <> {t('o gana el reto «{reto}»', { reto: retoText(c, t) })}</>}
    </Line>
  );
}

/** Para una media legendaria. */
export function LegendUnlock({ kind, profile }: { kind: string; profile: Profile | null }) {
  const t = useT();
  const c = challengeFor((pr) => pr.sock === kind);
  if (!c) return null;
  const won = !!profile?.legends?.includes(kind);
  return (
    <Line done={won}>
      {won ? ico(t('✓ La ganaste con el reto «{reto}»', { reto: retoText(c, t) })) : ico(t('🏆 Se gana con el reto «{reto}»', { reto: retoText(c, t) }))}
    </Line>
  );
}

