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

A sample account is pre-loaded with example data:

- **Email:** `vishalkannan4448@gmail.com`
- **Password:** `vishal2010`

You can also create your own local account from the **Sign up** tab — new
accounts get the interactive tour and start empty.

## Google sign-in and cloud sync

Google sign-in requires a Firebase project:

1. Create a Firebase project and register a web app.
2. Copy `.env.example` to `.env.local` and fill in the web app configuration
   values from Firebase project settings. These are public client configuration
   values; never put service-account credentials in the app.
3. In Firebase **Authentication → Sign-in method**, enable Google. Add the
   app's local and deployed hostnames under **Settings → Authorized domains**.
4. Create a **Cloud Firestore** database and apply the rules in `firestore.rules`
   using the Firebase Console or Firebase CLI.
5. Restart the dev server.

Local accounts remain local. When a local user connects Google from Profile,
their data is imported automatically if the Firebase account has no data. If it
already has data, Pocmon asks whether to merge the local data or keep the cloud
data. Existing Supabase cloud records are not migrated automatically.

## Where data lives

Local accounts and their finance data are saved in this browser under
`localStorage` keys prefixed with `moneywise.`. Google sign-in uses Firebase
Authentication, and that account's profile and finance data are stored in
Cloud Firestore and cached in the browser. Firestore rules restrict each
account to its own documents. Clearing browser site data removes the local
cache, but does not remove cloud data.

## Notes

- The **Money Coach** analyzes locally stored finance data in the browser and
  does not call an AI API.
- Local accounts work offline. Google sign-in and cloud sync require an
  internet connection and Firebase configuration.
- Fonts and icons load from Google Fonts with built-in fallbacks, so the app
  still works without them.

## Scripts

- `npm run dev` — start the dev server (port 8000)
- `npm run build` — type-check and build to `dist/`
- `npm run preview` — serve the production build locally
