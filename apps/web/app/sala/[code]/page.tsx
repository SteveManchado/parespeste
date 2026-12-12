import type { Metadata } from 'next';
import { RoomClient } from '@/components/RoomClient';
import { normalizeCode } from '@/lib/config';

export const metadata: Metadata = { title: 'Sala', robots: { index: false } };

export default async function SalaPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <RoomClient code={normalizeCode(code)} />;
}
