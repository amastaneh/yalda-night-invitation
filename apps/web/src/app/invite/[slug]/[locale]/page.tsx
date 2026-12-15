import { Invitation } from '@/components/invitation';
import { notFound } from 'next/navigation';

export const dynamicParams = true;

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  if (!/^[0-9]{6}$/.test(slug) || (locale !== 'en' && locale !== 'fa')) notFound();
  return <Invitation invitationSlug={slug} locale={locale} />;
}
