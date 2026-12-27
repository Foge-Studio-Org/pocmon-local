# Pocmon — local build

A local-first version of the Pocmon student expense tracker. Local accounts
store data in this browser. Google accounts use Firebase Authentication and
Cloud Firestore to sync finance data across devices.

## Run it

```bash
npm install
npm run dev
```

Then open the URL it prints (http://localhost:8000).
Make sure to select the mobile view in inspect tab for better experience. 

## Sign in

The development server adds a test account with example data. Production builds
do not include it.

- **Email:** `test@example.com`
- **Password:** `pocmon-test`

You can also create your own local account from the **Sign up** tab — new
accounts get the interactive tour and start empty.

## Google sign-in and cloud sync

Google sign-in requires a Firebase project:

1. Create a Firebase project and register a web app.
2. Put the web app configuration values from Firebase project settings in `.env`.
   They are public: they are in Git and in the built site. Keep anything private,
   such as service-account credentials, out of this project.
3. In Firebase **Authentication → Sign-in method**, enable Google. Add the
   app's local and deployed hostnames under **Settings → Authorized domains**.
4. Create a **Cloud Firestore** database and apply the rules in `firestore.rules`
   with `npx firebase-tools deploy --only firestore:rules`. Publish them again whenever that
   file changes. To limit abuse, set a budget alert, and restrict the API key to
   your own domains in Google Cloud Console. Do not enforce App Check: the app has
   no App Check code, so cloud sync would stop working for everyone.
5. Restart the dev server.
6. If the auth domain is not `pocmon-3137f.firebaseapp.com`, change it in the
   `Content-Security-Policy` in `public/_headers` and `vercel.json` too, or Google sign-in is blocked.

Local accounts remain local. When a local user connects Google from Profile,
their data is imported automatically if the Firebase account has no data. If it
already has data, Pocmon asks whether to merge the local data or keep the cloud
data. Existing Supabase cloud records are not migrated automatically.

## Hosting

- **Cloudflare** is the main site: https://pocmon.pocmon-local.workers.dev. Settings are in `wrangler.jsonc`,
  `public/_headers` and `public/_redirects`. Workers Builds publishes `main`, with build command
  `npm test && npm run build` and deploy command `npx wrangler deploy`.
- **Vercel** is for testing: it builds every branch, and https://pocmon-app.vercel.app follows `main`.
  Its settings are in `vercel.json`. Change the security headers in both `public/_headers` and `vercel.json`.

## Where data lives

Local accounts and their finance data are saved in this browser under
`localStorage` keys prefixed with `moneywise.`. Google sign-in uses Firebase
Authentication, and that account's profile and finance data are stored in
Cloud Firestore and cached in the browser until they log out. Changes that could
not be uploaded stay in the browser and are merged into the newest cloud copy at
the next sync. Firestore rules restrict each account to its own documents. Clearing browser site data removes the local
cache, but does not remove cloud data.

## Android app

`android/` is the same app inside a native Android shell, made with
[Capacitor](https://capacitorjs.com). It runs from files in the app, so it opens without internet. Android
Studio is not needed. You need Java 21 and the Android SDK, with `JAVA_HOME` and `ANDROID_HOME` set.

```bash
npm run android              # build the web app and copy it into android/
cd android
./gradlew assembleRelease    # app/build/outputs/apk/release/app-release.apk
./gradlew bundleRelease      # app/build/outputs/bundle/release/app-release.aab, for Google Play
```

Run `npm run android` again after every change in `src/`. For each new release, raise `versionCode` and
`versionName` in `android/app/build.gradle`.

[PLAY-STORE.md](PLAY-STORE.md) has the steps and form answers for Google Play.

### Google sign-in on Android

Google refuses to sign anyone in until it knows the key that signed the app:

1. Run `./gradlew signingReport` in `android/` and copy the SHA-1 of the `release` variant.
2. In Firebase project settings, add an Android app with the package name `com.fogestudio.pocmon` and that SHA-1.
   Skip the `google-services.json` step: the app uses `VITE_GOOGLE_CLIENT_ID` from `.env`.
3. After the first upload to Google Play, also add the SHA-1 that Play Console shows under App signing.

### Release key

Without a release key, the APK is signed with the debug key of the computer that built it. Android only installs an
update signed with the same key, and changing the key means uninstalling, which deletes the entries of email accounts.
So make the release key before you give the app to anyone, and back it up:

```bash
cd android
keytool -genkeypair -keystore release.jks -alias pocmon -keyalg RSA -keysize 4096 -validity 10000
```

Then create `android/keystore.properties`. Git ignores both files:

```properties
storeFile=release.jks
storePassword=…
keyAlias=pocmon
keyPassword=…
```

## Notes

- The **Money Coach** analyzes locally stored finance data in the browser and
  does not call an AI API.
- Local accounts work offline. Google sign-in and cloud sync require an
  internet connection and Firebase configuration.
- The font and icons are part of the build. The website loads nothing from other
  sites when it opens, unless someone is signed in with Google. The Android app loads an ad from Google on Overview. On phones and in
  Safari, Google's sign-in code loads when the sign-in or Profile screen opens,
  because those browsers block a popup that opens late. Elsewhere it loads on the click.

## Scripts

- `npm run dev` — start the dev server (port 8000)
- `npm run build` — type-check and build to `dist/`
- `npm run preview` — serve the production build locally
- `npm run android` — build and copy the web app into the Android project
- `npm test` — check syncing, damaged saves, greetings and badges
