'use client';

import { useEffect } from 'react';
import { useSettings } from '@/lib/settings';

export function ClientRoot({ children }: { children: React.ReactNode }) {
  const s = useSettings();
  useEffect(() => {
    document.documentElement.classList.toggle('reduced', s.reducedMotion);
    if (s.bigCards) document.documentElement.style.setProperty('--card-w', 'clamp(70px, 20vw, 88px)');
    else document.documentElement.style.removeProperty('--card-w');
  }, [s.reducedMotion, s.bigCards]);
  return <>{children}</>;
}
