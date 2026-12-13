import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';
import { Privacy } from '@/components/pages/Legal';

export const metadata: Metadata = { title: 'Privacidad', alternates: { canonical: '/privacidad' } };

export default function Page() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <Privacy />
      </main>
      <Footer />
    </>
  );
}
