# Starglow: 75 Day Challenge

A zero-friction 75-day self-care challenge. Each finished day lights a star; at Day 75 your stars form a personal constellation you name and share. No login, no account: everything is stored on the device.

## Run it (Expo Go)

```sh
npm ci
npx expo start --go     # scan the QR code with Expo Go (--go: expo-dev-client is installed, so plain start opens the dev client)
```

Daily reminders are local notifications (`expo-notifications`, no push, no server), so they work in Expo Go.

Features that need native code outside Expo Go (the Starglow Pass, bought through `expo-iap`) need a development build: `eas build --profile development --platform android`, then `npx expo start --dev-client`. In Expo Go the Pass screen explains that purchases need the store build, and everything else works.

To test the Pass, create the one-time product `starglow_pass` in Play Console and install the build from a testing track with a license-tester account.

## Checks (same as CI)

```sh
npm run typecheck && npm run lint && npm run format:check && npm test && npm run doctor
```

## Contributing

One concern per PR against `main`. `main` is protected: green `ci` check, resolved conversations, the Code Reviewer's approval comment, squash auto-merge.

## Analytics, Remote Config and OTA updates

- **Events:** every event goes through `track()` in `src/services/analytics.ts`. The event names and allowed params are in `src/config/analytics.ts` (AIN-180 plan); anything else is dropped, so notes, habit text and constellation names never leave the phone. `track()` does nothing in Expo Go, on web, in tests, and in any build without Firebase.
- **Firebase** (Analytics + Remote Config) is added only when the build has `GOOGLE_SERVICES_JSON` set to a `google-services.json` path, e.g. an EAS file environment variable. The file is never committed. `firebase.json` turns off ad ID, SSAID and ad personalization signals, and `app.json` blocks the `AD_ID` permission.
- **Pass funnel** (shared with Trophy Lake): `offer_view` (placement `today_card` or `pass_screen`) > `offer_tap` > `purchase_start` > `purchase_success` | `purchase_fail` (reason) > `restore_success`.
- **Remote Config keys** (defaults in `REMOTE_DEFAULTS`): `purchases_enabled` (kill switch: hides the offer card and Buy/Restore and makes no store calls; an owned Pass stays owned), `analytics_enabled`, `analytics_disabled_events`, `sky_themes`, `pass_offer_milestones`.
- **EAS Update:** `runtimeVersion` follows the app version and production builds use the `production` channel (`eas.json`). Publishing an update (`eas update --channel production`) is the Release Engineer's step.
