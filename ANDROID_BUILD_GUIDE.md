# NotePad Studio — Android APK Build & Installation Guide

## 1. Project Inspection Summary

- **Framework**: React 19 + TypeScript + Vite (`apps/notepad-web`) inside a `pnpm` monorepo (not React Native CLI or Expo)
- **Android Runtime**: Capacitor 7 (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`)
- **Application ID / Package**: `com.notepadstudio.app`
- **App Name**: `NotePad Studio`
- **Native Plugins Included**: `@capacitor-community/sqlite`, `@capacitor/app`, `@capacitor/filesystem`, `@capacitor/preferences`, `@capacitor/share`
- **Environment Verified**:
  - Node.js `v22.17.0`, npm `11.11.0`, pnpm `9.15.9`
  - Android SDK (`C:\Users\sampa\AppData\Local\Android\Sdk`, `platforms/android-35`, `build-tools/35.0.1`, `platform-tools/adb.exe`)
  - Gradle `8.11.1` with automatic JDK 21 toolchain provisioning (`org.gradle.toolchains.foojay-resolver-convention`)

---

## 2. Android Build Configuration

- `apps/notepad-web/capacitor.config.ts`: Configures `appId: 'com.notepadstudio.app'`, `appName: 'NotePad Studio'`, `webDir: 'dist'`, and `CapacitorSQLite`.
- `apps/notepad-web/android/variables.gradle`: `minSdkVersion = 23`, `compileSdkVersion = 35`, `targetSdkVersion = 35`.
- `apps/notepad-web/android/local.properties`: Points `sdk.dir` to `C:\Users\sampa\AppData\Local\Android\Sdk` (gitignored).
- `apps/notepad-web/android/settings.gradle`: Enables `org.gradle.toolchains.foojay-resolver-convention` (`0.9.0`) so Gradle resolves JDK 21 for Capacitor Android plugins automatically.
- `apps/notepad-web/android/app/src/main/AndroidManifest.xml`: Includes `INTERNET`, `READ_EXTERNAL_STORAGE` (`maxSdkVersion="32"`), and `WRITE_EXTERNAL_STORAGE` (`maxSdkVersion="32"`).

---

## 3. APK Output & Reusable Commands

### Generated Debug APK
- **Path**: `apps/notepad-web/android/app/build/outputs/apk/debug/app-debug.apk`
- **Usage**: Direct standalone installation and testing on physical Android devices (signed with Android debug key). Does **not** require a laptop connection after installation.

### Reusable Build Script (Run Anytime After Changes)
```powershell
pnpm android:apk
```
This runs `notepad-web` build (`tsc --noEmit && vite build`), `cap sync android`, and `gradlew.bat assembleDebug`.

### Debug vs. Release APK
- **Debug APK (`pnpm android:apk`)**: Signed automatically with the local Android debug keystore; fast to build and ideal for direct phone installation & testing.
- **Release APK (`pnpm android:apk:release`)**: Produces `apps/notepad-web/android/app/build/outputs/apk/release/app-release-unsigned.apk` unless a `signingConfigs.release` block and private keystore (never committed to Git) are configured in `apps/notepad-web/android/app/build.gradle`.

---

## 4. Installing on a Physical Android Phone

### Option A — File Transfer (No USB Debugging Needed)
1. Copy `apps/notepad-web/android/app/build/outputs/apk/debug/app-debug.apk` to your phone (USB, Google Drive, or messaging).
2. Open the `.apk` file in your phone's **Files / File Manager** app.
3. If prompted, tap **Settings** and allow **Install unknown apps** for your file manager.
4. Tap **Install**, then **Open** to launch **NotePad Studio**.

### Option B — Via USB + ADB
```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r "apps\notepad-web\android\app\build\outputs\apk\debug\app-debug.apk"
```

---

## 5. Physical-Device Testing Checklist

- [ ] Create a new note via the `+` button (verify `Title` placeholder and clean writing canvas)
- [ ] Edit an existing note and return to the notes list
- [ ] Delete a note via the editor `⋮` / `+` menu
- [ ] Save notes and verify persistence after force-closing and reopening the app
- [ ] Test empty note validation / untitled note fallback
- [ ] Test long text content and smooth scrolling
- [ ] Test mobile responsiveness across `Notes`, `To-do`, and `Me` tabs + `Folders` drawer
- [ ] Test offline functionality with Wi-Fi and mobile data turned off
- [ ] Verify Android hardware Back button navigation (closes popups, drawer, or returns from editor)
- [ ] Verify app stability across theme switches (`Mica Light`, `Obsidian Dark`, `Sepia Paper`, `Midnight Nord`)

---

## 6. Troubleshooting

- **"App not installed" / signature conflict**: Uninstall any older copy of `com.notepadstudio.app` first (`adb uninstall com.notepadstudio.app`) before installing a differently signed APK.
- **"SDK location not found"**: Ensure `apps/notepad-web/android/local.properties` contains `sdk.dir=C:\\Users\\<user>\\AppData\\Local\\Android\\Sdk`.
- **Java toolchain errors**: Ensure internet access on the first Gradle run so `foojay-resolver-convention` caches JDK 21 in `~/.gradle/jdks/`.
- **Web edits not appearing in APK**: Always use `pnpm android:apk` (not `gradlew.bat assembleDebug` alone) so Vite rebuilds `dist/` and `cap sync android` copies the latest assets into `android/app/src/main/assets/public`.
