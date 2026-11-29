import { HostOverview } from '@/components/host-overview';
import hosting from '../../../../../config/hosting.json';

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ host: hosting.hostPath }];
}
export default function Page() {
  return <HostOverview accessKey={hosting.hostPath} guests={[]} siteUrl={hosting.siteUrl} />;
}
