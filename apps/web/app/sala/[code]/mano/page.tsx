import type { Metadata } from 'next';
import { StreamHand } from '@/components/StreamHand';
import { normalizeCode } from '@/lib/config';

export const metadata: Metadata = { title: 'Tu mano', robots: { index: false } };

export default async function ManoPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <StreamHand code={normalizeCode(code)} />;
}
