import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';
import { Terms } from '@/components/pages/Legal';

export const metadata: Metadata = { title: 'Términos' };

export default function Page() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <Terms />
      </main>
      <Footer />
    </>
  );
}
