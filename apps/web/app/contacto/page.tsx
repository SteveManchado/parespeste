import type { Metadata } from 'next';
import { Footer, TopNav } from '@/components/bits';
import { Contact } from '@/components/pages/Legal';
import { CONTACT_EMAIL } from '@/lib/config';

export const metadata: Metadata = { title: 'Contacto', alternates: { canonical: '/contacto' } };

export default function Page() {
  return (
    <>
      <TopNav />
      <main className="shell">
        <Contact email={CONTACT_EMAIL} />
      </main>
      <Footer />
    </>
  );
}
