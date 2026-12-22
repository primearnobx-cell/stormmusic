# STORM MUSIC — Mobile App (APK + IPA) + Backend + Admin Panel

**Made by JAYED ARNOB**  
Package Name / Bundle ID: `arnob.storm.music`  
Firebase Project: `arnob-music`

## Project Structure
- `mobile/` — React Native (Expo) app for Android (`.apk`) & iOS (`.ipa`)
- `backend/` — Node.js YouTube & YouTube Music search, stream, and download API
- `admin-panel/` — Web Admin Panel (Firebase Auth + Firestore) for extending user time (1-month trial control) and viewing bug reports with screenshots

---

## 1. Start the YT/YT Music Backend
```powershell
cd backend
npm.cmd start
# Runs on http://localhost:4000
```

## 2. Start the Web Admin Panel
```powershell
cd admin-panel
npm.cmd start
# Open http://localhost:5173
```
Sign in with your Firebase Admin email/password (create an account in Firebase Console -> Authentication -> Users, or register via the app).

---

## 3. Build Android `.apk` and iOS `.ipa`
This Windows machine has Node.js installed, while compiling native `.apk` (Android SDK) and `.ipa` (macOS/Xcode) binaries is easiest via **Expo EAS Cloud Build**:

```powershell
cd mobile
npm.cmd install -g eas-cli
eas login
# Build Android APK:
eas build --platform android --profile preview
# Build iOS IPA:
eas build --platform ios --profile preview
```

---

## 4. Recommended Firestore & Storage Rules
In Firebase Console (`arnob-music`), ensure:
- **Authentication**: Enable `Email/Password` sign-in provider.
- **Firestore Database**: Create database and allow authenticated read/write for `users/{uid}` and `bug_reports/{id}` (and admin access for your admin UID).
- **Storage**: Allow authenticated uploads to `bug_screenshots/`.
