import { requireOptionalNativeModule } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { PASS_PRODUCT_ID } from '../config/monetization';
import { ownsPass } from '../domain/pass';

type Iap = typeof import('expo-iap');

/**
 * Purchases need the native store module, which Expo Go doesn't include. There the Pass
 * screen explains it instead of crashing; a development or store build uses `expo-iap`.
 * The execution environment alone isn't enough (some Expo Go builds don't report
 * `storeClient`), so also check that the `ExpoIap` native module is really there.
 */
function hasNativeIap(): boolean {
  try {
    return requireOptionalNativeModule('ExpoIap') != null;
  } catch {
    return false;
  }
}

export const purchasesAvailable =
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Platform.OS !== 'web' && hasNativeIap();

let iap: Iap | null = null;
let connected: Promise<boolean> | null = null;

function loadIap(): Iap | null {
  if (!purchasesAvailable) return null;
  if (!iap) {
    try {
      // Required lazily so Expo Go never evaluates the native module.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      iap = require('expo-iap') as Iap;
    } catch {
      return null;
    }
  }
  return iap;
}

async function connect(): Promise<Iap | null> {
  const mod = loadIap();
  if (!mod) return null;
  connected ??= mod.initConnection().then(
    () => true,
    () => {
      connected = null;
      return false;
    },
  );
  return (await connected) ? mod : null;
}

export interface PassProduct {
  price: string;
}

export async function loadPassProduct(): Promise<PassProduct | null> {
  const mod = await connect();
  if (!mod) return null;
  const products = (await mod.fetchProducts({ skus: [PASS_PRODUCT_ID], type: 'in-app' })) ?? [];
  const product = products.find((p) => p.id === PASS_PRODUCT_ID);
  return product ? { price: product.displayPrice } : null;
}

/** Opens the store sheet. The outcome arrives through `watchPassPurchases`. */
export async function buyPass(): Promise<void> {
  const mod = await connect();
  if (!mod) throw new Error('purchases-unavailable');
  await mod.requestPurchase({
    request: { apple: { sku: PASS_PRODUCT_ID }, google: { skus: [PASS_PRODUCT_ID] } },
    type: 'in-app',
  });
}

/** Asks the store what this account owns. Resolves `null` when the store can't be reached. */
export async function restorePass(): Promise<boolean | null> {
  const mod = await connect();
  if (!mod) return null;
  const purchases = await mod.getAvailablePurchases();
  const owned = ownsPass(purchases, PASS_PRODUCT_ID);
  // Acknowledge any Pass purchase left unfinished (Play refunds unacknowledged purchases).
  for (const purchase of purchases) {
    if (purchase.productId === PASS_PRODUCT_ID && purchase.purchaseState === 'purchased') {
      await mod.finishTransaction({ purchase, isConsumable: false }).catch(() => {});
    }
  }
  return owned;
}

export type PurchaseEvent = { kind: 'owned' } | { kind: 'pending' } | { kind: 'cancelled' } | { kind: 'error' };

/** Listens for purchase results for the app's lifetime. Returns an unsubscribe function. */
export function watchPassPurchases(onEvent: (event: PurchaseEvent) => void): () => void {
  const mod = loadIap();
  if (!mod) return () => {};
  // A missing or broken native module must never crash launch; purchases just stay off.
  try {
    const updated = mod.purchaseUpdatedListener((purchase) => {
      if (purchase.productId !== PASS_PRODUCT_ID) return;
      if (purchase.purchaseState === 'pending') {
        onEvent({ kind: 'pending' });
        return;
      }
      if (purchase.purchaseState !== 'purchased') return;
      mod
        .finishTransaction({ purchase, isConsumable: false })
        .catch(() => {})
        .finally(() => onEvent({ kind: 'owned' }));
    });
    let failed: { remove: () => void };
    try {
      failed = mod.purchaseErrorListener((error) => {
        onEvent({ kind: mod.isUserCancelledError(error) ? 'cancelled' : 'error' });
      });
    } catch (e) {
      updated.remove();
      throw e;
    }
    return () => {
      updated.remove();
      failed.remove();
    };
  } catch {
    return () => {};
  }
}
