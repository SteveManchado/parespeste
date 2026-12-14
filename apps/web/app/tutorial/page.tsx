import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';
import { Tutorial } from '@/components/pages/Tutorial';

export const metadata: Metadata = {
  alternates: { canonical: '/tutorial' },
  title: 'Tutorial: aprende a jugar',
  description: 'Aprende a jugar ParesPeste paso a paso: guarda pares, roba a tu vecino, usa la lavadora y pásale La Peste a otro.',
};

export default function Page() {
  return (
    <>
      <TopNav />
      <main className="shell" style={{ maxWidth: 760 }}>
        <Tutorial />
      </main>
      <Footer />
    </>
  );
}
