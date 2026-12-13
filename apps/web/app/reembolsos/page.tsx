import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';
import { Refunds } from '@/components/pages/Legal';

export const metadata: Metadata = { title: 'Reembolsos' };

export default function Page() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <Refunds />
      </main>
      <Footer />
    </>
  );
}
