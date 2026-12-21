import type { Metadata } from 'next';
import { Tutorial } from '@/components/pages/Tutorial';

export const metadata: Metadata = {
  alternates: { canonical: '/tutorial/arcade' },
  title: 'Tutorial del modo arcade',
  description: 'Aprende el modo arcade de ParesPeste: suavizantes que salen de la lavadora, cómo usarlos, cómo robarlos y qué hace cada uno.',
};

export default function Page() {
  return <Tutorial arcade />;
}
