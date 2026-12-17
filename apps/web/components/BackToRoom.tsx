'use client';

// «Volver a tu sala»: mientras sigues dentro de una sala (por ejemplo, saliste a la tienda o al Armario),
// un botón flotante te lleva de vuelta desde cualquier página. En la portada ya hay uno propio.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { ico } from '@/lib/icons';
import { lastRoom } from '@/lib/lastRoom';

export function BackToRoom() {
  const path = usePathname() ?? '';
  const t = useT();
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setCode(lastRoom());
    read();
    // otra pestaña entró o salió de una sala
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, [path]);

  const hidden = !code || path === '/' || path.startsWith('/sala') || path.startsWith('/tutorial');
  if (hidden) return null;
  return (
    <Link href={`/sala/${code}`} className="back-to-room" aria-label={t('Volver a la sala {code}', { code })}>
      <span className="btr-ico" aria-hidden>
        {ico('🧺')}
      </span>
      <span className="btr-txt">
        <small>{t('Sigues en una sala')}</small>
        <b>{t('Volver a la sala {code}', { code })}</b>
      </span>
    </Link>
  );
}
