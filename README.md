# Starglow: 75 Day Challenge

A zero-friction 75-day self-care challenge. Each finished day lights a star; at Day 75 your stars form a personal constellation you name and share. No login, no account: everything is stored on the device.

## Run it (Expo Go)

```sh
npm ci
npx expo start          # scan the QR code with Expo Go
```

Daily reminders are local notifications (`expo-notifications`, no push, no server), so they work in Expo Go.

Features that need native code outside Expo Go (in-app purchases via `expo-iap`) need a development build: `eas build --profile development`.

## Checks (same as CI)

```sh
npm run typecheck && npm run lint && npm run format:check && npm test && npm run doctor
```

## Contributing

One concern per PR against `main`. `main` is protected: green `ci` check, resolved conversations, the Code Reviewer's approval comment, squash auto-merge.
