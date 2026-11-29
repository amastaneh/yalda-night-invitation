import { redirect } from 'next/navigation';
import hosting from '../../../../../config/hosting.json';

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ host: hosting.legacyHostPath }];
}
export default function Page() {
  redirect('/admin/');
}
