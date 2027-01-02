import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { EventName, EventParams, REMOTE_DEFAULTS, RemoteValues } from '../config/analytics';
import { PASS_PRODUCT_ID } from '../config/monetization';
import { cleanParams, eventEnabled, readRemote, withFunnelParams } from '../domain/analytics';

type FirebaseApp = typeof import('@react-native-firebase/app');
type Analytics = typeof import('@react-native-firebase/analytics');
type RemoteConfig = typeof import('@react-native-firebase/remote-config');

/**
 * Firebase needs native code and a google-services.json, so it only runs in a development or
 * store build made with GOOGLE_SERVICES_JSON set (see app.config.js). In Expo Go, on web and
 * in tests `track()` does nothing and Remote Config keeps its in-app defaults.
 */
const nativeBuild = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Platform.OS !== 'web';

let mods: { app: FirebaseApp; analytics: Analytics; remote: RemoteConfig } | null | undefined;

function load() {
  if (mods !== undefined) return mods;
  mods = null;
  if (!nativeBuild) return mods;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const app = require('@react-native-firebase/app') as FirebaseApp;
    if (app.getApps().length === 0) return mods; // not configured in this build
    mods = {
      app,
      analytics: require('@react-native-firebase/analytics') as Analytics,
      remote: require('@react-native-firebase/remote-config') as RemoteConfig,
    };
    /* eslint-enable @typescript-eslint/no-require-imports */
  } catch {
    mods = null;
  }
  return mods;
}

/** Current Remote Config values; defaults until a fetch succeeds. */
export const useRemoteConfig = create<RemoteValues>(() => ({ ...REMOTE_DEFAULTS }) as RemoteValues);

/** Logs one event from the AIN-180 plan. Never throws and never blocks the UI. */
export function track(name: EventName, params?: EventParams): void {
  if (!eventEnabled(name, useRemoteConfig.getState())) return;
  const m = load();
  if (!m) return;
  try {
    const full = withFunnelParams(name, params ?? {}, {
      productId: PASS_PRODUCT_ID,
      appVersion: Constants.expoConfig?.version ?? 'unknown',
    });
    m.analytics.logEvent(m.analytics.getAnalytics(), name as string, cleanParams(name, full));
  } catch {
    // Analytics must never affect the app.
  }
}

/** Fetches Remote Config once at startup. Cached values apply right away, fresh ones next launch. */
export async function initRemoteConfig(): Promise<void> {
  const m = load();
  if (!m) return;
  try {
    const rc = m.remote.getRemoteConfig();
    rc.defaultConfig = { ...REMOTE_DEFAULTS };
    rc.settings = { minimumFetchIntervalMillis: 6 * 60 * 60 * 1000, fetchTimeoutMillis: 10_000 };
    const read = () => useRemoteConfig.setState(readRemote((key) => m.remote.getValue(rc, key)));
    read();
    await m.remote.fetchAndActivate(rc);
    read();
  } catch {
    // Offline or not configured: keep defaults.
  }
}

let offerPlacement = 'direct';
/** The placement of the Pass screen the user is on, so purchase results carry it too. */
export function setOfferPlacement(placement: string): void {
  offerPlacement = placement;
}
export function getOfferPlacement(): string {
  return offerPlacement;
}
