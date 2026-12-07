# Nimaaz Time Viewer

A React and TypeScript prayer-time display for a mosque screen, with configurable adhan/iqamah times, a next-prayer countdown, announcements, account-synced settings and a draft Urdu interface.

**[Try the guest demo](https://nimaaztimeviewer.zumarzehgeer.workers.dev/demo)** · [Mosque setup guide](docs/SETUP-GUIDE.md) · [Send feedback](https://github.com/zumarzehgeer/nimaazTimeViewer/issues/new?template=feedback.yml) · [Local guest setup](#try-the-guest-demo-locally) · [Account application](https://nimaaztimeviewer.zumarzehgeer.workers.dev) · [Code tour](#code-tour)

The guest demo uses sample prayer times, a sample clock and a sample hadith. It needs no account, Firebase configuration or prayer-provider connection. Switch between sample days, such as a Friday, Ramadan, Eid and the adhan alert; try the theme toggle or change the sample display name and iqamah offset. Changes remain in memory and reset on reload. The account application still requires sign-in.

Guest mode and the account application are available from the same Cloudflare Workers deployment. The guest URL above opens sample data without an account; Account sign-in opens the separate authenticated flow. The implementation and its validation are merged into the default branch.

![Nimaaz guest demo on desktop](docs/images/nimaaz-guest-desktop.png)

Setting it up at a mosque? Follow the [setup guide](docs/SETUP-GUIDE.md): it covers the account, school of practice, checking times, iqamah, and preparing the screen. Every feature is free. The app is in early testing, so check times against your mosque's timetable.

## Try the guest demo locally

With Node 24, run `npm ci` and `npm run dev`, then open the URL printed by Vite with `demo` appended. No `.env` file is needed for the demo. Account mode needs the Firebase setup below.

## Features in the implementation

- Location search and Aladhan prayer-time calculation methods.
- Times calculated on the device with the `adhan` library, the default for new accounts: works offline for any date and is usually within a minute of AlAdhan (see below). AlAdhan online remains a choice in Settings → General → Calculation Method, and older accounts stay on it until they switch.
- Configurable iqamah offsets, manual time overrides and a separate Friday Jumu'ah entry, with up to three further jamaats.
- Per-prayer minute adjustments, iqamah changes scheduled from a date (announced in the week before), a Hijri date offset of −2 to +2 days, and the mosque's own time zone for the clock and times.
- Countdown to the next congregational prayer, including tomorrow's schedule.
- Announcements that start and end on set dates, janazah notices, and up to five picture announcements stored with the account (no paid file storage).
- Optional full-screen messages at the adhan, a countdown to the iqamah and a reminder to silence phones.
- A setup wizard for new accounts (mosque, today's times, iqamah, screen), re-runnable from Settings, and Settings laid out for small phones.
- Screen status: a device marked as the mosque screen reports every 15 minutes, and Settings → Account shows which screens are online.
- A draft Urdu interface with right-to-left layout, chosen per screen; `/demo?lang=ur` previews it. It has not been approved by a native reader.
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
- Feedback (sign-in, Settings → Account, demo): by email where the build has a contact address, otherwise or also through a public GitHub issue form that warns against posting personal details.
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
| Dates and schedules | date-fns, Aladhan API, adhan (on-device calculation) |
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
3. Create a Cloud Firestore database. Publish `firestore.rules` to it ([docs/APP-CHECK.md](docs/APP-CHECK.md) shows the command for a development project). No other command in this README deploys rules.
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
| `VITE_CONTACT_EMAIL` | Contact address on the privacy and terms pages and in Feedback. Unset, they point to GitHub issues and warn against posting personal details there. |
| `VITE_OPERATOR_NAME` | Names who is responsible for the data on the privacy notice. Unset, it says "the developer of Nimaaz Time Viewer". |
| `VITE_SUPPORT_UPI_ID` | Shows "Support this app" (sign-in, Settings → Account, demo) with a UPI QR code for voluntary support of the developer. Unset, no support option appears. Never shown on the mosque display. |
| `VITE_SUPPORT_NAME` | Optional payee name in that UPI request. |
| `VITE_RECAPTCHA_SITE_KEY` | Turns on Firebase App Check with that reCAPTCHA Enterprise key, and adds it to the privacy notice. Follow [docs/APP-CHECK.md](docs/APP-CHECK.md), which also covers a separate development project. |
| `VITE_ERROR_REPORTS` | `true` sends anonymous error reports (message, code location and page path, with emails, keys and account ids removed) to `/api/errors`, which writes them to the Cloudflare Worker log, and says so on the privacy notice. |
| `VITE_CF_ANALYTICS_TOKEN` | Site token from Cloudflare Web Analytics (no cookies). Adds the beacon to `index.html` at build time and a "Visit statistics" section to the privacy notice. Unset, no analytics. |

Missing `VITE_FIREBASE_API_KEY` causes the application to stop at runtime with a configuration message. A successful build alone does not validate Firebase configuration, sign-in or database access.

Hadith content is optional and configured in application settings. Its current API key is supplied by the browser to `/api/hadith`; do not use a privileged credential. The Vite development proxy handles that endpoint locally. In production, `server/index.js` serves it on Cloudflare Workers; a static host must provide an equivalent endpoint for that feature.

### Deploy to Cloudflare Workers

`wrangler.jsonc` serves the built `dist/` assets and sends `/api/*` requests to `server/index.js`. In Cloudflare Workers Builds, use:

| Setting | Value |
|---|---|
| Project name | `nimaaztimeviewer` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` |
| Build variables | The six `VITE_FIREBASE_*` values above |

The Firebase values are read at build time, so they must be build variables, and changing them requires a new build. `.node-version` selects Node 24. To run the built app together with the Worker locally, use `npm run preview:worker`.

## Code tour

The source is grouped by feature. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) describes each folder, the rules between them and where to make common changes; [docs/GLOSSARY.md](docs/GLOSSARY.md) explains the words the code uses.

| Folder | What is in it |
|---|---|
| `src/prayer-times/` | Calculating and fetching prayer times, the prayer list, the countdown and the mosque's clock |
| `src/display/` | The mosque screen |
| `src/announcements/` | Notices, janazah, Eid, Ramadan and pictures |
| `src/settings/` | Settings rules, the Settings window, the setup wizard and backups |
| `src/account/` | Sign-in, sign-up, verification, privacy prompts and account deletion |
| `src/screens/` | Screen status ("last seen") |
| `src/cloud/` | Everything that talks to Firestore |
| `src/shared/` | Small pieces used across features |
| `src/legal/`, `src/demo/`, `src/i18n/`, `src/types/` | Legal pages, the guest demo, languages and shared types |
| `server/` | The `/api` routes on Cloudflare |
| `tests/` | Every test, described in [tests/README.md](tests/README.md) |

### Data flow and storage

After sign-in, the user's settings are read from Firestore and overlaid on defaults. Local changes update the screen/localStorage immediately, with Firestore writes debounced by 500 ms. The prayer cache reads stored monthly calendars and requests missing or stale calendar data; uncached daily values can fall back to the prayer-time API.

Firestore paths used by the source:

```text
users/{uid}/profile/info
users/{uid}/config/mosque
users/{uid}/prayerCache/{YYYY-MM}
users/{uid}/media/{picture-1 … picture-5}
users/{uid}/screens/{screenId}
```

The browser also stores settings and their daily copies, the screen's theme and language choices, its screen name if marked as a mosque screen, and dismissed prompts. Offline operation depends on previously populated caches and an existing session; a first visit without connectivity cannot be assumed to work.

## Build and checks

```bash
npm run build
npm test
npx playwright install chromium
npm run test:e2e
npm run test:upgrade
npm run preview
```

The build checks types and creates `dist/`. Preview serves the static build without an API; `npm run preview:worker` includes the Cloudflare Worker. [tests/README.md](tests/README.md) describes the tests, including the ones that need Firebase's local emulators.

## On-device calculation and AlAdhan

`tests/unit/calculate.test.mts` compares the on-device times with AlAdhan's published calendars in `tests/unit/fixtures/aladhan-reference.json`: a full 2027 year for Srinagar (Karachi method, standard and Hanafi Asr) and one or two months each for MWL, ISNA, Umm al-Qura (including Ramadan), Egyptian, Tehran, Lisbon, Jordan and Moonsighting. Every stored time is within one minute of AlAdhan, and the Hijri dates are identical. A wider check on 4 December 2026 (two months of 2027 for each of 30 cities, 10,950 times) matched to the minute on 95% and was never more than a minute out. AlAdhan can change: its Asr figures moved by up to two minutes between two fetches that day. Refresh the reference with `node tests/unit/fixtures/fetch-aladhan-reference.mjs`.

To match AlAdhan rather than adhan's own defaults, `src/prayer-times/calculate.ts`:

- uses AlAdhan's method angles, without adhan's extra minutes (adhan adds one to Dhuhr for Karachi, for example), and with the fixed minutes AlAdhan adds for Turkey, Dubai, Morocco, Lisbon and Jordan;
- chooses the automatic method the way AlAdhan does, by the nearest method reference location, with Umm al-Qura throughout Saudi Arabia;
- measures midnight and the night thirds from sunset to sunrise, for every method (AlAdhan's default);
- computes Asr from a model fitted to AlAdhan's output, because adhan's Asr differs from it in a seasonal pattern.

Remaining one-minute differences come from rounding and the two libraries' astronomical formulas. Compare with your local printed timetable before relying on either source.

## Security

- Database rules and the console settings that code cannot change: [docs/SECURITY-SETUP.md](docs/SECURITY-SETUP.md).
- Pages are served with a content security policy and related headers from `public/_headers`. A new outside service must be added there, or the browser will block it; browser tests run under the same policy.
- The app uses email and password sign-in only. Adding pop-up or redirect sign-in needs `getAuth` or a resolver in `src/cloud/firebase.ts`.
- Signing out removes the browser's offline copy of the account's documents, once queued changes have been sent.

## Current limitations

- The app has not reached version 1.0. The [version 1.0 checklist](docs/RELEASE-V1.md) lists what is still unproven, and the [changelog](CHANGELOG.md) what has changed.
- Guest mode uses sample data, including a fixed sample hadith, and omits cloud synchronization and live optional content; account mode remains gated by authentication.
- Firestore rules and local emulator tests are versioned. Merging code does not publish them: see [docs/SECURITY-SETUP.md](docs/SECURITY-SETUP.md).
- Without a mosque time zone in Settings, the clock and countdown use the screen's own time zone. Set it (Settings → General → Location) when they may differ.
- Offline fallback can reuse stale calendar data, including previous-year data when available. Treat this as approximate fallback behavior and confirm schedules against local mosque guidance.
- Public APIs, fonts and optional content depend on network access and provider availability. Cached assets do not guarantee complete offline operation.
- Hosted Firebase operations and every historical worker remain unvalidated. A reconstructed prior-registration upgrade and signup rollback/retry are tested; emulator coverage is not full production parity.
- `npm audit` reported no known vulnerabilities on 4 December 2026, with the scoped overrides in `package.json` in place. That describes published advisories on that day only.

## Attribution

Prayer times and calendar metadata come from Aladhan; location lookup uses OpenStreetMap Nominatim; optional hadith content comes from hadithapi.com. Third-party packages retain their respective licenses.

## License

No license has been chosen for this project, so all rights are reserved: the source is public to read, but no permission to copy, change or redistribute it is granted. Open an issue to ask.
