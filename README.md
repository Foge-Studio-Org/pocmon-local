# Pocmon — local build

A fully local, offline-first version of the Pocmon student expense tracker.
No backend, no database, no API keys: your account and all finance data are
stored in the browser's `localStorage` on this machine.

## Run it

```bash
npm install
npm run dev
```

Then open the URL it prints (http://localhost:8000).

## Sign in

A sample account is pre-loaded with example data:

- **Email:** `vishalkannan4448@gmail.com`
- **Password:** `vishal2010`

You can also create your own local account from the **Sign up** tab — new
accounts get the interactive tour and start empty.

## Where data lives

Everything is saved in this browser under `localStorage` keys prefixed with
`moneywise.` (users, the current session, and per-user finance data). Clearing
the browser's site data resets the app. Nothing ever leaves your machine.

## Notes

- The **Money Coach** runs a small Python script in the browser via Pyodide,
  which downloads once from a CDN the first time you open that page — so that
  one feature needs an internet connection on first use. Everything else works
  offline.
- Fonts and icons load from Google Fonts with built-in fallbacks, so the app
  still works without them.

## Scripts

- `npm run dev` — start the dev server (port 8000)
- `npm run build` — type-check and build to `dist/`
- `npm run preview` — serve the production build locally
