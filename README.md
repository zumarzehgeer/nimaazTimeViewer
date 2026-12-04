# Nimaaz Time Viewer

A React and TypeScript prayer-time display for a mosque screen, with configurable adhan/iqamah times, a next-prayer countdown, announcements, account-synced settings and a draft Urdu interface.

**[Try the synthetic guest demo](https://nimaaztimeviewer.zumarzehgeer.workers.dev/?demo=1)** · [Mosque setup guide](docs/SETUP-GUIDE.md) · [Send feedback](https://github.com/zumarzehgeer/nimaazTimeViewer/issues/new?template=feedback.yml) · [Local guest setup](#try-the-guest-demo-locally) · [Account application](https://nimaaztimeviewer.zumarzehgeer.workers.dev) · [Code tour](#code-tour)

The guest demo uses synthetic prayer times and an example clock. It needs no account, Firebase configuration or prayer-provider connection. Switch between weekday, Friday and overnight scenarios; try the theme toggle or change the sample display name and iqamah offset. Changes remain in memory and reset on reload. The account application still requires sign-in.

Guest mode and the account application are available from the same Cloudflare Workers deployment. The guest URL above opens synthetic data without an account; Account sign-in opens the separate authenticated flow. The implementation and its validation are merged into the default branch.

![Nimaaz guest demo on desktop](docs/nimaaz-guest-desktop.png)

Setting it up at a mosque? Follow the [setup guide](docs/SETUP-GUIDE.md): it covers the account, school of practice, checking times, iqamah, and preparing the screen. Every feature is free. The app is in early testing, so check times against your mosque's timetable.

## Try the guest demo locally

With Node 24, run `npm ci` and `npm run dev`, then open the URL printed by Vite with `?demo=1` appended. No `.env` file is needed for the demo. Account mode needs the Firebase setup below.

## Features in the implementation

- Location search and Aladhan prayer-time calculation methods.
- Optional on-device calculation (Settings → General → Calculation Method) with the `adhan` library: works offline for any date and matches AlAdhan to within a minute (see below). A button compares today's times from both.
- Configurable iqamah offsets, manual time overrides and a separate Friday Jumu'ah entry, with up to three further jamaats.
- Per-prayer minute adjustments, iqamah changes scheduled from a date (announced in the week before), a Hijri date offset of −2 to +2 days, and the mosque's own time zone for the clock and times.
- Countdown to the next congregational prayer, including tomorrow's schedule.
- Announcements that start and end on set dates, janazah notices, and up to five picture announcements stored with the account (no paid file storage).
- Optional full-screen messages at the adhan, a countdown to the iqamah and a reminder to silence phones.
- A setup wizard for new accounts (mosque, today's times, iqamah, screen), re-runnable from Settings, and Settings laid out for small phones.
- Screen status: a device marked as the mosque screen reports every 15 minutes, and Settings → Account shows which screens are online.
- Built but off until Firestore rules are deployed: [signing a TV in from a phone](docs/TV-PAIRING.md) and [several managers per mosque](docs/MANAGERS.md).
- A draft Urdu interface with right-to-left layout, chosen per screen; `?demo=1&lang=ur` previews it. It has not been approved by a native reader.
- Mosque name, announcements, Hijri date/holiday information and optional rotating hadith content.
- Ramadan mode (Settings → Prayers → Ramadan): sehri end, iftar and taraweeh with a countdown, shown automatically during Ramadan by the Hijri date, from Maghrib on the eve of the first fast.
- Eid prayer announcements (Settings → Notices → Eid Prayer) with up to six jamaat times and a note, shown from a chosen day until the end of Eid.
- A theme for each screen: automatic (dark from Maghrib until Fajr), always light or always dark.
- Keeps the screen awake with the Screen Wake Lock API where the browser supports it, and a full screen button.
- Warns when the screen's clock is more than two minutes off, using the server's time from `/api/time`; offline, it still flags a date before 2026.
- An open display checks for a new version every hour and reloads at a quiet moment, at least 15 minutes from any adhan or iqamah and never with Settings open.
- Firebase email/password authentication and per-user Firestore settings.
- Email verification: new accounts are sent a link, and unverified accounts are prompted without being blocked.
- Consent at sign-up, and a one-time notice to existing accounts when the privacy notice changes ([privacy review checklist](docs/PRIVACY-REVIEW.md)).
- Settings backup (Settings → Account): download and restore a file, or restore one of up to five daily copies kept on the screen.
- A screen that fails to draw or load says so and reloads itself. Anonymous error reports and Firebase App Check are available but off until configured.
- Password reset, and self-service account deletion (Settings → Account) that removes every document the account owns.
- Privacy notice and terms of use at `/privacy` and `/terms`, linked from sign-up, sign-in and Settings.
- Feedback links (sign-in, Settings → Account, demo) open a public GitHub issue form that warns against posting personal details.
- Optional "Support this app" dialog: a UPI QR code with no fixed amount, shown only when configured.
- Browser-local settings, Firestore IndexedDB persistence and cached monthly prayer calendars.
- PWA manifest and service-worker caching of the application shell.

The display and demo share prayer-list, Friday-selection and countdown calculations. Account-backed features require a configured development project.

## Stack

| Layer | Technology |
|---|---|
| UI | React 18, TypeScript, Tailwind CSS, Tabler icons |
| Build | Vite, vite-plugin-pwa |
| Accounts and persistence | Firebase Authentication, Cloud Firestore |
| Dates and schedules | date-fns, Aladhan API |
| Location search | OpenStreetMap Nominatim |
| Optional hadith | hadithapi.com through a Vite/Cloudflare Worker proxy |

## Run locally

The production build was verified with Node 24 on 14 November 2026. Use npm with the committed lockfile.

```bash
git clone https://github.com/zumarzehgeer/nimaazTimeViewer.git
cd nimaazTimeViewer
npm ci
```

Copy `.env.example` to `.env.local` and fill in the web-app configuration from a **separate development Firebase project**. In PowerShell:

```powershell
Copy-Item .env.example .env.local
```

In Bash, use `cp .env.example .env.local`. Then:

```bash
npm run dev
```

Open the URL printed by Vite. On Windows, use `npm.cmd` if PowerShell execution policy blocks npm's script.

### Firebase prerequisites

1. Register a web app in your development Firebase project and populate all six `VITE_FIREBASE_*` values from its configuration.
2. Enable email/password sign-in in Firebase Authentication and authorize the development hostname if required.
3. Create a Cloud Firestore database. Review the proposed owner-only `firestore.rules` against your requirements and the paths below. Those rules are tested locally; they have not been read from or deployed to the existing live project. No production rule deployment is performed by the commands in this README.
4. Start the app and use a disposable development account and synthetic mosque details. Choose a location and verify the display/settings in that isolated project.

Firebase web-app configuration is embedded in the browser bundle; it is not a service-account credential or a substitute for Firestore rules. Never put Firebase Admin credentials or private service-account keys in `VITE_*` variables.

### Configuration

| Variable | Firebase web-app field |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

Optional, off when unset:

| Variable | Effect |
|---|---|
| `VITE_CONTACT_EMAIL` | Contact address on the privacy and terms pages. Unset, they point to GitHub issues and warn against posting personal details there. |
| `VITE_OPERATOR_NAME` | Names who is responsible for the data on the privacy notice. Unset, it says "the developer of Nimaaz Time Viewer". |
| `VITE_SUPPORT_UPI_ID` | Shows "Support this app" (sign-in, Settings → Account, demo) with a UPI QR code for voluntary support of the developer. Unset, no support option appears. Never shown on the mosque display. |
| `VITE_SUPPORT_NAME` | Optional payee name in that UPI request. |
| `VITE_RECAPTCHA_SITE_KEY` | Turns on Firebase App Check with that reCAPTCHA Enterprise key, and adds it to the privacy notice. Follow [docs/APP-CHECK.md](docs/APP-CHECK.md), which also covers a separate development project. |
| `VITE_ERROR_REPORTS` | `true` sends anonymous error reports (message, code location and page path, with emails, keys and account ids removed) to `/api/errors`, which writes them to the Cloudflare Worker log, and says so on the privacy notice. |
| `VITE_TV_PAIRING` | `true` adds "Sign in with a phone" to the sign-in screen. Needs Firestore rules deployed first, and has a risk to understand: [docs/TV-PAIRING.md](docs/TV-PAIRING.md). |
| `VITE_MANAGERS` | `true` lets an owner list other accounts that may manage the mosque. Needs Firestore rules deployed first: [docs/MANAGERS.md](docs/MANAGERS.md). |
| `VITE_CF_ANALYTICS_TOKEN` | Site token from Cloudflare Web Analytics (no cookies). Adds the beacon to `index.html` at build time and a "Visit statistics" section to the privacy notice. Unset, no analytics. |

Missing `VITE_FIREBASE_API_KEY` causes the application to stop at runtime with a configuration message. A successful build alone does not validate Firebase configuration, sign-in or database access.

Hadith content is optional and configured in application settings. Its current API key is supplied by the browser to `/api/hadith`; do not use a privileged credential. The Vite development proxy handles that endpoint locally. In production, `worker/index.js` serves it on Cloudflare Workers (`api/hadith.js` is the Vercel equivalent); a static host must provide an equivalent endpoint for that feature.

### Deploy to Cloudflare Workers

`wrangler.jsonc` serves the built `dist/` assets and sends `/api/*` requests to `worker/index.js`. In Cloudflare Workers Builds, use:

| Setting | Value |
|---|---|
| Project name | `nimaaztimeviewer` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` |
| Build variables | The six `VITE_FIREBASE_*` values above |

The Firebase values are read at build time, so they must be build variables, and changing them requires a new build. `.node-version` selects Node 24. To run the built app together with the Worker locally, use `npm run preview:worker`.

### Retiring the previous Vercel address

The new address is a separate browser origin: users sign in again, and installed apps and open screens keep using the old one. After verifying the new deployment, set the build variable `VITE_MOVED_TO=https://nimaaztimeviewer.zumarzehgeer.workers.dev` **on Vercel only** and redeploy there. That build replaces the old service worker with a self-removing one and redirects visitors. Never set it on Cloudflare. A screen picks up the change when its browser next checks for a worker update, typically on reload, so a screen that is never reloaded may need a manual visit. Keep the old deployment online until every screen has moved.

## Code tour

| Entry point | Responsibility |
|---|---|
| `src/App.tsx` | Auth/setup/display states, schedule composition and theme coordination |
| `src/demo/DemoApp.tsx` | Isolated synthetic demonstration and in-memory display controls |
| `src/lib/prayers.ts`, `src/lib/countdown.ts` | Prayer list (adjustments, manual times, iqamah offsets, scheduled changes) and next-adhan calculation |
| `src/components/MosqueDisplay.tsx` | Main display composition |
| `src/components/SettingsModal.tsx` | Display and schedule configuration |
| `src/components/AuthScreen.tsx` | Email/password account flows |
| `src/components/DeleteAccount.tsx`, `src/hooks/useAuth.ts` | Password-confirmed account deletion |
| `src/pages/LegalPage.tsx`, `src/lib/links.ts` | Privacy and terms pages, chosen by path in `src/main.tsx` without loading Firebase |
| `src/hooks/useCountdown.ts` | Next-prayer selection and countdown |
| `src/lib/settings.ts` | Settings rules: defaults, upgrades of stored settings, school presets, calculation inputs |
| `src/lib/accountStore.ts`, `src/hooks/useSettings.ts` | Where settings are stored, loading state and debounced cloud saves |
| `src/components/LocationPicker.tsx` | Location search on request and device location |
| `src/hooks/usePrayerCache.ts` | Monthly calendar caching and refresh/fallback behavior |
| `src/services/aladhan.ts` | Prayer calendars and Hijri-related requests |
| `src/lib/calculate.ts` | On-device prayer times and Umm al-Qura Hijri dates, set up to match AlAdhan |
| `src/lib/time.ts` | The mosque's wall clock in its time zone |
| `src/lib/ramadan.ts`, `src/components/RamadanPanel.tsx` | When Ramadan times show, sehri/iftar/taraweeh and the countdown |
| `src/lib/eid.ts`, `src/components/EidSchedule.tsx`, `src/components/EidBanner.tsx` | Eid prayer announcements: rules, editor and display |
| `src/lib/clock.ts`, `src/components/ClockWarning.tsx` | Device clock check against `/api/time` |
| `src/lib/updates.ts`, `src/hooks/useUpdateReady.ts` | Hourly update checks and choosing a quiet moment to reload |
| `src/hooks/useEmailVerification.ts`, `src/hooks/usePrivacyNotice.ts`, `src/lib/privacyVersion.ts` | Account prompts: email verification and the updated privacy notice |
| `src/lib/backup.ts`, `src/components/SettingsBackup.tsx` | Backup files, daily copies and restore |
| `src/lib/notices.ts`, `src/components/NoticeSchedule.tsx`, `src/components/JanazahBanner.tsx` | Scheduled and janazah notices |
| `src/lib/alerts.ts`, `src/components/PrayerAlertScreen.tsx` | Full-screen messages around each prayer |
| `src/lib/pictures.ts`, `src/lib/pictureFile.ts`, `src/components/PictureManager.tsx` | Picture announcements: limits, resizing and editor |
| `src/components/SetupWizard.tsx` | First-run setup steps |
| `src/lib/screens.ts`, `src/hooks/useScreenHeartbeat.ts`, `src/components/ScreenStatus.tsx` | Mosque screens reporting in, and their status |
| `src/lib/pairing.ts`, `src/components/PairWithPhone.tsx`, `src/components/PairApproval.tsx` | Signing a TV in from a phone |
| `src/lib/managers.ts`, `src/hooks/useManagedMosque.ts`, `src/components/ManagersSettings.tsx` | Several managers per mosque |
| `src/i18n/` | Interface languages: English text is the key, `ur.ts` holds the Urdu; a unit test fails on a missing entry |
| `src/components/ErrorBoundary.tsx`, `src/errorReporting.ts`, `src/lib/errorReport.ts` | Recovery from a failed screen and scrubbed error reports |
| `src/lib/appCheck.ts` | Optional Firebase App Check |
| `src/lib/theme.ts`, `src/hooks/useWakeLock.ts`, `src/components/FullscreenButton.tsx` | Theme mode, screen wake lock and full screen |
| `src/services/geocoding.ts` | Nominatim lookups, cached and limited to one request per second |
| `src/services/hadith.ts` | Hadith selection and proxy requests |
| `src/firebase.ts` | Firebase initialization and persistent multi-tab cache |
| `vite.config.ts`, `worker/index.js`, `api/hadith.js`, `api/time.js`, `api/errors.js` | PWA caching, the hadith proxy, server time and error log on Cloudflare and Vercel |

### Data flow and storage

After sign-in, the user's settings are read from Firestore and overlaid on defaults. Local changes update the screen/localStorage immediately, with Firestore writes debounced by 500 ms. The prayer cache reads stored monthly calendars and requests missing or stale calendar data; uncached daily values can fall back to the prayer-time API.

Firestore paths used by the source:

```text
users/{uid}/profile/info
users/{uid}/config/mosque
users/{uid}/prayerCache/{YYYY-MM}
users/{uid}/media/{pictureId}
users/{uid}/screens/{screenId}
users/{uid}/managers/{email}     (only with VITE_MANAGERS)
pairings/{random id}             (only with VITE_TV_PAIRING, a few minutes)
```

The browser also stores settings and their daily copies, the screen's theme and language choices, its screen name if marked as a mosque screen, dismissed prompts and failed-month bookkeeping. Offline operation depends on previously populated caches and an existing session; a first visit without connectivity cannot be assumed to work.

## Build and checks

```bash
npm run build
npm test
npx playwright install chromium
npm run test:e2e
npm run test:upgrade
npm run preview
```

The build performs TypeScript checking and creates `dist/`. Preview serves the static build without an API; `npm run preview:worker` includes the Cloudflare Worker. Node's test runner covers schedule boundaries and overrides. The browser-test command first creates a test-only build with synthetic Firebase configuration, then runs desktop and mobile Chromium cases, including isolated guest behavior, controls and focus, and configured sign-in-shell caching with offline navigation into guest mode. Firebase/provider requests are blocked in the account-shell test; no credentials are entered. CI separately builds without Firebase configuration before these browser checks. The separate [local account suite](docs/ACCOUNT-VALIDATION.md) uses official Auth/Firestore emulators for owner-only rules and account behavior, with synthetic/blocked providers. See the dated [validation and dependency record](docs/VALIDATION.md).

## On-device calculation and AlAdhan

`tests-unit/calculate.test.mts` compares the on-device times with AlAdhan's published calendars in `tests-unit/fixtures/aladhan-reference.json`: a full 2027 year for Srinagar (Karachi method, standard and Hanafi Asr) and one or two months each for MWL, ISNA, Umm al-Qura (including Ramadan), Egyptian, Tehran, Lisbon, Jordan and Moonsighting. Every time is within one minute of AlAdhan, and the Hijri dates are identical. Refresh the reference with `node scripts/fetch-aladhan-reference.mjs`.

To match AlAdhan rather than adhan's own defaults, `src/lib/calculate.ts`:

- uses AlAdhan's method angles, without adhan's extra minutes (adhan adds one to Dhuhr for Karachi, for example), and AlAdhan's Lisbon and Jordan Maghrib offsets;
- chooses the automatic method the way AlAdhan does, by the nearest method reference location;
- measures midnight and the night thirds from sunset to sunrise, for every method (AlAdhan's default);
- computes Asr from a model fitted to AlAdhan's output, because adhan's Asr differs from it by up to two minutes in a seasonal pattern.

Remaining one-minute differences come from rounding and the two libraries' astronomical formulas. Compare with your local printed timetable before relying on either source.

## Current limitations

- The app has not reached version 1.0. The [version 1.0 checklist](docs/RELEASE-V1.md) lists what is still unproven, and the [changelog](CHANGELOG.md) what has changed.
- Guest mode uses synthetic data and omits cloud synchronization and live optional content; account mode remains gated by authentication.
- Proposed Firestore rules and local emulator tests are versioned. The [readiness record](docs/RELEASE-READINESS.md) compares their ownership boundary with observed deployed rules; the stricter candidate is not deployed by this work.
- Without a mosque time zone in Settings, the clock and countdown use the screen's own time zone. Set it (Settings → General → Location) when they may differ.
- Offline fallback can reuse stale calendar data, including previous-year data when available. Treat this as approximate fallback behavior and confirm schedules against local mosque guidance.
- Public APIs, fonts and optional content depend on network access and provider availability. Cached assets do not guarantee complete offline operation.
- Hosted Firebase operations and every historical worker remain unvalidated. A reconstructed prior-registration upgrade and signup rollback/retry are tested; emulator coverage is not full production parity.
- `npm audit` reported no known vulnerabilities on 4 December 2026, with the scoped overrides in `package.json` in place. That describes published advisories on that day only. The [validation record](docs/VALIDATION.md) holds the earlier findings.

## Attribution

Prayer times and calendar metadata come from Aladhan; location lookup uses OpenStreetMap Nominatim; optional hadith content comes from hadithapi.com. Third-party packages retain their respective licenses.

## License

No license has been chosen for this project, so all rights are reserved: the source is public to read, but no permission to copy, change or redistribute it is granted. Open an issue to ask.
