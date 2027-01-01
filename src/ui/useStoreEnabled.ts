import { purchasesAvailable } from '../services/purchases';
import { useRemoteConfig } from '../services/analytics';

/** True when store purchases can run: a native build and the `purchases_enabled` kill switch on. */
export function useStoreEnabled(): boolean {
  const enabled = useRemoteConfig((r) => r.purchases_enabled);
  return purchasesAvailable && enabled;
}
