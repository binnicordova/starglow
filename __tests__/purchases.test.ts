// Expo Go on some devices reports a non-`storeClient` environment but has no `ExpoIap` module.
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { executionEnvironment: 'bare' },
  ExecutionEnvironment: { StoreClient: 'storeClient', Bare: 'bare' },
}));

const mockNative = { present: false };
jest.mock('expo', () => ({
  requireOptionalNativeModule: (name: string) => (mockNative.present && name === 'ExpoIap' ? {} : null),
}));

const mockIap = {
  purchaseUpdatedListener: jest.fn(() => {
    throw new Error("Cannot find native module 'ExpoIap'");
  }),
  purchaseErrorListener: jest.fn(() => ({ remove: jest.fn() })),
  isUserCancelledError: jest.fn(() => false),
  finishTransaction: jest.fn(),
};
jest.mock('expo-iap', () => mockIap);

function load(): typeof import('../src/services/purchases') {
  let mod!: typeof import('../src/services/purchases');
  jest.isolateModules(() => {
    mod = require('../src/services/purchases');
  });
  return mod;
}

describe('purchases without the ExpoIap native module', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reports purchases unavailable and never touches expo-iap', async () => {
    mockNative.present = false;
    const p = load();
    expect(p.purchasesAvailable).toBe(false);
    const unsubscribe = p.watchPassPurchases(jest.fn());
    expect(() => unsubscribe()).not.toThrow();
    expect(mockIap.purchaseUpdatedListener).not.toHaveBeenCalled();
    await expect(p.restorePass()).resolves.toBeNull();
    await expect(p.loadPassProduct()).resolves.toBeNull();
  });

  it('returns a no-op unsubscribe when the listener throws', () => {
    mockNative.present = true;
    const p = load();
    expect(p.purchasesAvailable).toBe(true);
    let unsubscribe: () => void = () => {};
    expect(() => {
      unsubscribe = p.watchPassPurchases(jest.fn());
    }).not.toThrow();
    expect(mockIap.purchaseUpdatedListener).toHaveBeenCalled();
    expect(() => unsubscribe()).not.toThrow();
  });
});
