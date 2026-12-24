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
   using the Firebase Console or Firebase CLI. Publish them again whenever that
   file changes. To limit abuse, set a budget alert, and restrict the API key to
   your own domains in Google Cloud Console. Do not enforce App Check: the app has
   no App Check code, so cloud sync would stop working for everyone.
5. Restart the dev server.
6. If the auth domain is not `pocmon-3137f.firebaseapp.com`, change it in the
   `Content-Security-Policy` in `vercel.json` too, or Google sign-in is blocked.

Local accounts remain local. When a local user connects Google from Profile,
their data is imported automatically if the Firebase account has no data. If it
already has data, Pocmon asks whether to merge the local data or keep the cloud
data. Existing Supabase cloud records are not migrated automatically.

## Where data lives

Local accounts and their finance data are saved in this browser under
`localStorage` keys prefixed with `moneywise.`. Google sign-in uses Firebase
Authentication, and that account's profile and finance data are stored in
Cloud Firestore and cached in the browser until they log out. Changes that could
not be uploaded stay in the browser and are merged into the newest cloud copy at
the next sync. Firestore rules restrict each account to its own documents. Clearing browser site data removes the local
cache, but does not remove cloud data.

## Notes

- The **Money Coach** analyzes locally stored finance data in the browser and
  does not call an AI API.
- Local accounts work offline. Google sign-in and cloud sync require an
  internet connection and Firebase configuration.
- The font and icons are part of the build. The app loads nothing from other
  sites until someone uses Google sign-in.

## Scripts

- `npm run dev` — start the dev server (port 8000)
- `npm run build` — type-check and build to `dist/`
- `npm run preview` — serve the production build locally
- `npm test` — check syncing, damaged saves, greetings and badges
