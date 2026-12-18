import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GhazalView } from '@/components/ghazal-view';
import { findGhazal } from '../../../../../../packages/shared/src/party';
import { number } from '../../../../../../packages/shared/src/format';

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ number: string }>;
}): Promise<Metadata> {
  const { number: raw } = await params;
  if (!/^[0-9]{1,4}$/.test(raw)) return {};
  const entry = findGhazal(Number(raw));
  if (!entry) return {};
  return {
    title: `غزل ${number(entry.ghazal)} حافظ · دورهمی یلدا`,
    description: entry.poem.join(' / '),
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ from?: string; lang?: string }>;
}) {
  const { number: raw } = await params;
  if (!/^[0-9]{1,4}$/.test(raw)) notFound();
  const entry = findGhazal(Number(raw));
  if (!entry) notFound();
  const query = await searchParams;
  const fromSlug =
    typeof query.from === 'string' && /^[0-9]{6}$/.test(query.from) ? query.from : undefined;
  const locale = query.lang === 'en' ? 'en' : 'fa';
  return <GhazalView entry={entry} fromSlug={fromSlug} locale={locale} />;
}
