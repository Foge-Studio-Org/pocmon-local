# Publishing Pocmon on Google Play

The answers below describe version 1.7. Update them, and the Privacy Policy, whenever the app starts to
collect or send something new.

## Order of work

1. Open a Play Console account. A personal account made after 13 November 2023 needs a closed test with at
   least 12 testers opted in for 14 days in a row: [CLOSED-TESTING.md](CLOSED-TESTING.md) has the plan. An organisation account needs a D-U-N-S number.
2. Put the website live first, because Google opens the links below.
3. Upload `android/app/build/outputs/bundle/release/app-release.aab` to a testing track.
   Version 1.7 shows only test ads, which is right for testing. Production needs a build with your own ad IDs.
4. In Play Console, copy the SHA-1 of the **app signing key** (under App signing) into Firebase, Project
   settings, the Android app. Keep the SHA-1 that is already there. **Until this is done, Google sign-in
   fails for everyone who installs from Play.**
5. Install from the testing track and check: Google sign-in, an entry that syncs to the website, download and
   restore, notifications, and deleting an account.
6. Once the app is public, set `PLAY_STORE_URL` in `src/components/HomePage.tsx` to
   `https://play.google.com/store/apps/details?id=com.fogestudio.pocmon`. The website's Google Play button is
   hidden until then.

## Store listing

The text, icon, feature graphic and screenshots are in [store-listing](store-listing/listing.md).

## Ads

The Android app shows one Google AdMob banner, at the top of Overview, Transactions and Budgets. It is hidden while
a form, pop-up or the keyboard is in use. `src/utils/banner.ts` holds the rules. It uses Google's test IDs until you
replace them, so it earns nothing yet. Never tap real ads yourself: Google closes accounts for it.

1. Open an AdMob account at `https://admob.google.com` with payment details.
2. Add an Android app, "not listed yet", and one **Banner** ad unit. Put the two IDs in
   `android/app/src/main/res/values/strings.xml`: `admob_app_id` has a `~`, `admob_banner_id` has a `/`.
3. In AdMob, open **Blocking controls** and block sensitive categories such as loans, get-rich-quick,
   gambling, dating and cryptocurrency.
4. Save the line that AdMob gives you as `public/app-ads.txt`, and publish the website. The store listing's
   developer website must be the same address, `https://pocmon.pocmon-local.workers.dev`.
5. Raise the version, build and upload. Once the app is public, link it to its Play listing in AdMob and wait
   for Google's review. Ads are limited until then.

Keep `AgeRestrictedTreatment.CHILD` in `PocmonPlugin.java` for as long as under-18s can use the app.

Back up `android/release.jks` and `android/keystore.properties` somewhere off the computer that builds the app.

## Permissions

What version 1.6 ends up with. Pocmon itself asks only for the internet; the rest come from its libraries.

| Permission | Why it is there |
|---|---|
| Internet, network state | Google sign-in, cloud sync and ads |
| Notifications | Budget and savings alerts. The person is asked first |
| Run at startup, keep awake | The notifications library and Android's background work library |
| Foreground service | Android's background work library, which the ads software needs |
| Biometric, fingerprint | Google sign-in's library. Pocmon does not read fingerprints |

The advertising ID, ad tracking and exact alarm permissions are removed. There is no location, contacts, camera,
microphone, storage or SMS permission.

## Links

| Field | Address |
|---|---|
| Privacy policy | `https://pocmon.pocmon-local.workers.dev/privacy` |
| Account deletion | `https://pocmon.pocmon-local.workers.dev/delete-account` |

## App access

Choose that some features need sign-in, and give these instructions. A ready-made email login would not work,
because an email account exists only on the phone that made it.

> No login is needed from us. On the first screen, choose Sign up and enter any name, email address, password
> of 8 or more characters and country, then tick the box and choose Create account. Then enter any adult date of birth and confirm it. The account is kept on the
> device and opens every feature. "Continue with Google" is optional and adds cloud sync.

## Data safety

Only data that leaves the phone counts as collected. Two things send data: a Google account, which people
can choose not to use, and the ads, which everyone gets.

- Does the app collect or share the required data types? **Yes**
- Is all of it encrypted in transit? **Yes**
- Can people create an account? **Yes**, with a username and password, and with OAuth
- Can people ask for their data to be deleted? **Yes**, with the account deletion link above
- Is any of it processed ephemerally? **No**

**From Google accounts:** collected, **not shared** (Firebase only processes it for us), and **optional**.

| Data type | What it is in Pocmon | Purpose |
|---|---|---|
| Name | From Google, editable in Profile | App functionality, Account management |
| Email address | From Google | App functionality, Account management |
| User IDs | Firebase account ID | App functionality, Account management |
| Other info | Date of birth, asked before first use, and country | App functionality |
| Other financial info | Money received and spent, budget, targets and limits | App functionality |
| Other user-generated content | Notes on entries and names of targets | App functionality |

**From the ads:** collected **and shared**, and **required**. This is what Google says its ads SDK does.

| Data type | What it is | Purpose |
|---|---|---|
| Approximate location | The general area that an IP address shows | Advertising or marketing, Analytics, Fraud prevention |
| App interactions | Opening the app, seeing or tapping an ad | Advertising or marketing, Analytics, Fraud prevention |
| Crash logs, Diagnostics | Faults and speed of the ads SDK | Advertising or marketing, Analytics, Fraud prevention |
| Device or other IDs | App set ID. The advertising ID is switched off | Advertising or marketing, Analytics, Fraud prevention |

To check while filling in the form:

- **IP address.** Firebase Authentication logs it to prevent abuse, and the Privacy Policy says so. The ads
  SDK is what makes approximate location necessary.
- **Photos.** Google sign-in gives us the web address of the profile photo, not the photo, and Pocmon does not
  show it. No photo type is ticked.

## Other forms

| Form | Answer |
|---|---|
| Ads | Yes, contains ads |
| Advertising ID | No. The permission is removed in `AndroidManifest.xml` |
| Ads shown to children | Only from a Families self-certified SDK: `com.google.android.gms:play-services-ads` |
| Financial features | "My app doesn't provide any financial features". Pocmon has no bank link, payments, loans or investing |
| Content rating | Utility or similar. No violence, sexual content, gambling, purchases, or contact between users |
| Government app, health, news | No |
| Category | Finance |

**Money Coach and "Financial advice".** The financial features form has a Financial advice option. Money Coach
only sums up the person's own entries and suggests everyday spending habits, and it does not discuss
investments, loans or products. Describe it in the listing as spending tips, not financial advice.

## Target audience

Choose **13-15, 16-17, and 18 and over**. Google may treat the first two groups as children in some countries,
so its Families policy applies. Pocmon asks everyone for a date of birth before first use, and refuses under-13s.
Google wants that question to be neutral: do not preset a date, or say on the sign-up screens which age is needed.
Everyone is still treated as a child for ads, which is stricter than Google asks.

**Before May 2027:** India's data protection law starts to require verified consent from a parent before the data
of anyone under 18 is processed. The tick box at sign-up will not be enough. Get legal advice before then. The
simplest ways out are to accept only over-18s, or to offer under-18s only the email account and no ads.

## Upkeep

There is no server to run, but the app cannot be left alone completely:

- **Once a year:** Google Play requires a newer Android target, or it stops accepting updates and later hides the
  app from people with newer phones. The app now targets API 37, which covers the August 2027 deadline.
- **When Google asks:** new policy forms, and updates to the ads and sign-in software.
- **By law:** answer deletion and parents' requests within a month.
- **Firebase and AdMob:** set a budget alert, and look at both every month or so.
