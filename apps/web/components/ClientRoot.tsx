'use client';

import { useEffect } from 'react';
import { useSettings } from '@/lib/settings';
import { pickUiSet, UI_SETS } from '@/lib/uiSets';
import { useT } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { SocialBoot } from './Social';
import { ProfileHost } from './ProfileCard';
import { BugReportHost } from './BugReport';
import { ConfirmHost } from './Confirm';
import { BackToRoom } from './BackToRoom';
import { installBugTrail } from '@/lib/bugReport';
import { installScrollHints } from '@/lib/scrollHints';

export function ClientRoot({ children }: { children: React.ReactNode }) {
  const s = useSettings();
  const t = useT();
  useAuth(); // arranca la sesión (si hay cuentas) y sincroniza el perfil
  useEffect(() => installBugTrail(), []);
  useEffect(() => installScrollHints(), []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('reduced', s.reducedMotion);
    root.classList.toggle('big-cards', s.bigCards);
    if (s.bigCards) root.style.setProperty('--card-w', 'clamp(70px, 20vw, 88px)');
    else root.style.removeProperty('--card-w');
  }, [s.reducedMotion, s.bigCards]);

  // tema día / noche (auto sigue al sistema)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const night = s.theme === 'night' || (s.theme === 'auto' && mq.matches);
      document.documentElement.dataset.theme = night ? 'night' : 'day';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#16131f' : '#fff6ea');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [s.theme]);

  // set de interfaz (el de temporada se activa solo en su fecha)
  useEffect(() => {
    document.documentElement.dataset.set = pickUiSet(UI_SETS, s.uiSet, new Date());
  }, [s.uiSet]);

  // idioma
  useEffect(() => {
    document.documentElement.lang = t.lang;
    document.documentElement.style.setProperty('--new-label', JSON.stringify(t('¡Nuevo!')));
  }, [t.lang]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {children}
      <SocialBoot />
      <ProfileHost />
      <BugReportHost />
      <ConfirmHost />
      <BackToRoom />
    </>
  );
}
