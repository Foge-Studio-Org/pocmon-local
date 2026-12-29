# Closed testing and applying for production

Google asks this of personal Play Console accounts made after 13 November 2023: at least **12 testers, opted in
for 14 days in a row**, before you can apply for production. See
[Google's rules](https://support.google.com/googleplay/android-developer/answer/14151465).

Keep testers' names and email addresses out of this repository. It is public.

## Before day 1

- [ ] Play Console account open and verified, and the forms in [PLAY-STORE.md](PLAY-STORE.md) filled in
- [ ] 18 to 20 people with Android 8 or newer who agree to stay for the full 14 days. The extra people cover
      dropouts: someone who leaves and comes back starts their 14 days again
- [ ] Their Google account addresses added to the closed testing track's email list
- [ ] The app bundle uploaded to **closed** testing. Internal testing does not count
- [ ] The SHA-1 of Play's app signing key added to Firebase, or Google sign-in fails for testers

Use the build with Google's test ads for this. They earn nothing, and cannot get the AdMob account into trouble.

## During the 14 days

- [ ] Send everyone the opt-in link and the test script below
- [ ] Day 1: check that Play Console shows at least 12 opted in. The count starts when the 12th joins
- [ ] Every few days: check the number, ask what went wrong, and write down each problem and its fix
- [ ] Publish at least one update with fixes. Uploading a new version does not restart the 14 days

Google can ask for more testing if people opt in but do not use the app, so ask them to open it on most days.

## Test script for testers

1. Install Pocmon from the link and create an account, with an email address or with Google.
2. Add some money you received and three things you spent on. Edit one and delete one.
3. Set a budget for the month, and add something to save for. Delete the target, then undo it.
4. Open Money Coach and tap five questions. Do the answers match your entries?
5. Allow notifications when Pocmon asks. Spend close to your budget and see if a warning appears.
6. Look at the ad at the top of Overview, Transactions and Budgets. It should say it is a test ad, must not cover
   anything, and should go away while you type or a pop-up is open.
7. Close the app and open it again. Is everything still there?
8. Turn on aeroplane mode, add an entry, then turn it off. Is the entry still there?
9. In Profile, download your data. If you are happy to lose the account, delete it too.
10. Use it for your real spending on most days, and tell us what confused you.

Ask for the phone model, the Android version and a screenshot with each problem.

## Notes for the application

Google asks about the closed test, the app and whether it is ready. Its wording can change. Fill these in from
what really happened: do not guess or make anything up.

| Topic | Notes |
|---|---|
| How testers were found | |
| How many opted in, and for how long | |
| What they used, and how often | |
| How feedback was collected | |
| Main feedback | |
| Problems found, and the version that fixed each | |
| Who the app is for | Students aged 13 and over who manage pocket money or part-time pay |
| What makes it useful | A daily amount to spend, worked out from a monthly limit, with no bank login |
| Why it is ready | |

## After approval

Production needs a new build with the real AdMob IDs. The steps are under **Ads** in [PLAY-STORE.md](PLAY-STORE.md).
