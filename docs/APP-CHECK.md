# App Check and a separate development project

Both are optional and need your Firebase and Google Cloud consoles. Nothing changes until you do these steps.

## A separate development project

Local development should not touch the live accounts.

1. Create a second Firebase project, for example `nimaaz-dev`. Enable email/password sign-in and create a Firestore database.
2. Deploy the rules to **that project only**: `npx firebase-tools deploy --only firestore:rules --project <dev-project-id>`.
3. Register a web app and put its six values in `.env.development.local` (ignored by git). `npm run dev` uses that file in
   place of `.env`; builds do not read it.

## App Check

App Check lets Firebase refuse requests that do not come from this app.

1. In Google Cloud, create a **reCAPTCHA Enterprise** website key for `nimaaztimeviewer.zumarzehgeer.workers.dev`.
   Check the current free quota first: beyond it, assessments are billed.
2. In Firebase → App Check, register the web app with that key. A token time-to-live longer than the default uses fewer
   assessments.
3. Set `VITE_RECAPTCHA_SITE_KEY` in the Cloudflare build variables and deploy. The privacy notice gains a line about
   reCAPTCHA; also raise `PRIVACY_VERSION` in `src/account/privacyVersion.ts` so accounts are told.
4. **Monitor, do not enforce.** For at least two weeks, watch App Check's metrics for Firestore and Authentication.
5. Enforce only when nearly all requests are verified. Screens that have not reloaded the new version, and browsers that
   block reCAPTCHA, are refused after enforcement. If a screen stops loading, turn enforcement off.

For development, create a debug token in Firebase → App Check → Manage debug tokens, and set it as
`VITE_APPCHECK_DEBUG_TOKEN` in `.env.development.local`. It is read only by `npm run dev`. Never put it in a build.
