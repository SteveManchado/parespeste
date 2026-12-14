import type { Metadata } from 'next';
import { Home } from '@/components/pages/Home';

// la portada es un componente de cliente: los metadatos (URL canónica) van aquí
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function Page() {
  return <Home />;
}
