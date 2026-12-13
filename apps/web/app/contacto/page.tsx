import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';
import { Contact } from '@/components/pages/Legal';

export const metadata: Metadata = { title: 'Contacto', alternates: { canonical: '/contacto' } };

export default function Page() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <>
      <TopNav />
      <main className="shell">
        <Contact email={email} />
      </main>
      <Footer />
    </>
  );
}
