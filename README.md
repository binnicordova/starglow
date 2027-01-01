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
