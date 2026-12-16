import type { Metadata } from 'next';
import { Logros } from '@/components/pages/Logros';

// URL canónica sin parámetros (?tab=retos es la misma página)
export const metadata: Metadata = {
  alternates: { canonical: '/ranking' },
  title: 'Ranking y retos',
  description: 'El ranking de la lavandería, los retos con sus premios y la Calcepedia: la enciclopedia de los calcetines de ParesPeste.',
};

export default function Page() {
  return <Logros />;
}
