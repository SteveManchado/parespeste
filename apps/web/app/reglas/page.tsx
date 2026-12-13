import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';
import { Rules } from '@/components/pages/Rules';

export const metadata: Metadata = {
  alternates: { canonical: '/reglas' },
  title: 'Cómo jugar',
  description: 'Reglas de ParesPeste: junta pares de calcetines, roba a tus vecinos y no te quedes con La Peste.',
};

export default function Page() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <Rules />
      </main>
      <Footer />
    </>
  );
}
