import type { Metadata } from 'next';
import { Tutorial } from '@/components/pages/Tutorial';

export const metadata: Metadata = {
  alternates: { canonical: '/tutorial' },
  title: 'Tutorial: aprende a jugar',
  description: 'Aprende a jugar ParesPeste con una partida guiada contra dos bots: guarda pares, roba a tu vecino, usa la lavadora y pásale La Peste a otro.',
};

export default function Page() {
  // la partida del tutorial ocupa toda la pantalla, como una sala
  return <Tutorial />;
}
