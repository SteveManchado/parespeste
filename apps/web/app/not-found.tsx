import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';
import { NotFound } from '@/components/pages/NotFound';

export const metadata: Metadata = { title: 'Página no encontrada', robots: { index: false } };

export default function NotFoundPage() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <NotFound />
      </main>
      <Footer />
    </>
  );
}
