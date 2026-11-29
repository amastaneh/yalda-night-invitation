import { Invitation } from '@/components/invitation';
import { notFound } from 'next/navigation';

export const dynamicParams = true;
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[0-9]{6}$/.test(slug)) notFound();
  return <Invitation invitationSlug={slug} />;
}
