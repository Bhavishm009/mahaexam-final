# Android releases

The website serves the current APK at `/download` and the release manifest at `/api/app/version`. The APK and manifest are committed under `apps/web/public/downloads`.

## Publish a release

1. Run `npm run mobile:release` on the Android build machine. The command advances the version when needed, builds the APK, and refreshes the download and manifest.
2. Run `npm run mobile:release:check`.
3. Commit the mobile changes, `app.json`, the APK and `version.json` together, then push and deploy the web app. CI checks that the APK and manifest match the mobile source.

If the native Android project is absent, generate it with `npm run mobile:prebuild` before building. Use the same release build environment used for previously distributed APKs so installed devices can accept updates.

## Update notifications

Open MahaExam, then choose App Updates and enable notifications. The app checks on launch and when it returns to the foreground. Android also schedules a background check with a requested minimum interval of 60 minutes. Android may delay or skip background work, especially after force stopping the app. A release notification opens App Updates, where the user can start installation.

These are device-side checks and local notifications. Immediate server-initiated push delivery requires a separately configured push provider and device registration. Older versions without the background checker can only check when opened.
