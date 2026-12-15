'use client';

import Link from 'next/link';
import { PESTE_ID } from '@pp/engine';
import { Sock } from '@/components/Sock';
import { useT } from '@/lib/i18n';

import { ico } from '@/lib/icons';
/** Página 404: un calcetín sin pareja, como la dirección que buscabas. */
export function NotFound() {
  const t = useT();
  return (
    <section className="panel nf">
      <div className="nf-art" aria-hidden>
        <span className="nf-num">4</span>
        <span className="nf-sock">
          <Sock kind={PESTE_ID} size={120} />
        </span>
        <span className="nf-num">4</span>
      </div>
      <h1 className="page-title">{t('Este calcetín se quedó sin pareja')}</h1>
      <p className="muted">{t('La página que buscas no está en el cesto: quizá se la tragó la lavadora o el enlace está mal escrito')}</p>
      <div className="nf-actions">
        <Link href="/" className="btn big">
          {ico(t('🎮 Ir a jugar'))}
        </Link>
        <Link href="/reglas" className="btn ghost">
          {ico(t('📖 Cómo jugar'))}
        </Link>
      </div>
    </section>
  );
}
