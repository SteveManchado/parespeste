import type { Metadata } from 'next';
import { Tienda } from '@/components/pages/Shop';

// URL canónica sin parámetros (?c=avatares, etc.: es la misma página)
export const metadata: Metadata = {
  alternates: { canonical: '/tienda' },
  title: 'Tienda',
  description: 'Avatares, dorsos, marcos, mesas y más para ParesPeste. Todo es visual: nunca da ventaja en el juego.',
};

export default function Page() {
  return <Tienda />;
}
