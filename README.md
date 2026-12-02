# SafeGuard (Expo / React Native, Android)

Features: adult-content blocking, chat that rejects profanity, daily screen-time limit with a lock screen.

## Run
    npm install
    npm test            # filter tests
    npm run server      # chat server (needs Node 18+), then set CHAT_SERVER in App.js to http://<your-PC-LAN-IP>:3000
    npx expo start      # scan QR with Expo Go on the Android phone (same Wi-Fi)

## Build an APK
    npm i -g eas-cli && eas login && eas build -p android --profile preview

## How each feature works
- Adult blocking: (1) "Safe web" tab blocks URLs by domain/keyword list (src/filters.js). (2) "Block all" tab guides setting Android Private DNS to a family filter, which covers every browser and app.
- Clean chat: profanity filter (English, Arabic, Franco) runs in the app and again on the server. Edit BAD_WORDS to extend.
- Screen time: counts foreground time in the app, locks at the limit, PIN adds 15 minutes.

## Limits (be aware)
- The lock covers this app only. A real whole-phone lock needs a native Android Device Admin module (lockNow) or Accessibility/UsageStats service; that requires `npx expo prebuild` and Kotlin. That is phase 2.
- The chat server is in-memory and unauthenticated. Fine for demo, not production.
- Not tested on a device; filter logic is unit-tested.

## Web (npm)
    npm install
    npm run web          # dev server, opens the web app
    npm run start:web    # production build + server on http://localhost:8080

On web the Android-only parts (screen monitor, PIN lock) are off; chat, DNS guide and the iOS-style design work.

## Family controls and push
See SETUP-FAMILY.md (Firestore rules, FCM, Cloud Functions).
