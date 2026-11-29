import { HostOverview } from '@/components/host-overview';
import hosting from '../../../../../config/hosting.json';
export default function Page() {
  return <HostOverview accessKey={hosting.hostPath} guests={[]} siteUrl={hosting.siteUrl} />;
}
