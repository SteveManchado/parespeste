import type { Metadata } from 'next';
import { Ideas } from '@/components/pages/Ideas';

export const metadata: Metadata = {
  alternates: { canonical: '/ideas' },
  title: 'Ideas de la comunidad',
  description: 'Propón mejoras para ParesPeste y apoya las ideas de otros jugadores. Las más apoyadas pasan primero por la lavadora.',
};

export default function Page() {
  return <Ideas />;
}
