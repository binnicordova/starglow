import { useEffect } from 'react';
import { create } from 'zustand';

import { PurchaseEvent, purchasesAvailable, restorePass, watchPassPurchases } from '../services/purchases';
import { useStarglow } from '../store/useStarglow';
import { track } from '../services/analytics';

/** Latest purchase outcome, in memory only, so the Pass screen can show pending or errors. */
export const usePurchaseEvents = create<{ last: PurchaseEvent | null }>(() => ({ last: null }));

/**
 * Keeps the cached `passOwned` flag in step with the store: a quiet ownership check at
 * startup (which also picks up purchases made on another install) and a listener for
 * purchase results. Does nothing in Expo Go.
 */
export function usePassSync() {
  const hydrated = useStarglow((s) => s.hydrated);

  useEffect(() => {
    if (!hydrated || !purchasesAvailable) return;
    const unsubscribe = watchPassPurchases((event) => {
      if (event.kind === 'owned') {
        if (!useStarglow.getState().passOwned) track('pass_purchased');
        useStarglow.getState().setPassOwned(true);
      }
      usePurchaseEvents.setState({ last: event });
    });
    restorePass()
      .then((owned) => {
        // Only ever grant here; a failed or empty store answer never takes the Pass away offline.
        if (owned) useStarglow.getState().setPassOwned(true);
      })
      .catch(() => {});
    return unsubscribe;
  }, [hydrated]);
}
