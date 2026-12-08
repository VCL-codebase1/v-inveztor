import { checkApiConnectivity } from '../../lib/api';

export function PlatformStatus({ connected }: { connected: boolean }) {
  return <p role="status">{connected ? 'API connected' : 'API unavailable'}</p>;
}

export async function ApiStatus() {
  return <PlatformStatus connected={await checkApiConnectivity()} />;
}
