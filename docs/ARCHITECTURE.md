# Architecture

A single-page React app. Firebase holds accounts and settings; a small server route (`worker/`, or `api/` on Vercel) serves the hadith proxy, the server time and error reports.

## How the app starts

`src/main.tsx` chooses one of three things by the address, and loads only that:

| Address | Loads | Touches Firebase |
|---|---|---|
| `/privacy`, `/terms` | `legal/LegalPage.tsx` | No |
| `/?demo=1` | `demo/DemoApp.tsx` | No |
| anything else | `App.tsx` | Yes |

`App.tsx` connects the account, the settings, the day's prayer times (`prayer-times/usePrayerSchedule.ts`) and the screen. The full-page states shown before the display (loading, errors, first location) are in `StatusScreens.tsx`.

## Folders

| Folder | Responsibility | Start reading at |
|---|---|---|
| `prayer-times/` | Times for a day (calculated or from AlAdhan), the prayer list, the countdown, the mosque's clock | `prayers.ts` |
| `display/` | The mosque screen: layout, theme, full-screen messages, hadith, wake lock, clock warning | `MosqueDisplay.tsx` |
| `announcements/` | Scheduled and janazah notices, Eid, Ramadan, pictures. Each has its rules, its settings editor and its display | `notices.ts` |
| `settings/` | What a mosque can configure: rules and upgrades, the Settings window (`SettingsModal.tsx`, one file per tab in `tabs/`), the setup wizard, backups, location | `settings.ts` |
| `account/` | Sign-in and sign-up (`createMosqueAccount.ts`), verification, privacy prompts, account deletion | `AuthScreen.tsx` |
| `screens/` | Screens reporting in, and showing which are online | `screens.ts` |
| `cloud/` | Firebase setup and every Firestore read and write | `accountStore.ts` |
| `shared/` | Small pieces used by several features: build options and links, formatting, updates, error handling | `links.ts` |
| `i18n/` | English text is the key; `ur.ts` holds the Urdu | `index.ts` |
| `types/` | Shared types and default settings | `index.ts` |

## Rules between folders

`tests-unit/architecture.test.mts` checks the first two.

1. Only `cloud/` imports `firebase/firestore`. Other code asks `cloud/` for what it needs, so document paths are written in one place.
2. The guest demo and the legal pages never import `cloud/` or Firebase.
3. Rules (what is valid, what shows when) live in plain `.ts` files without React, so unit tests can call them. Components (`.tsx`) draw them.
4. Dates on screen are the mosque's wall clock (`prayer-times/time.ts`), not the device's.
5. Stored settings are never trusted as they are: everything passes through `upgradeSettings` in `settings/settings.ts`.

## Where to make common changes

| Change | Files |
|---|---|
| Add a setting | `types/index.ts` (type and default), `settings/settings.ts` (cleaning in `upgradeSettings`), the matching tab in `settings/tabs/`, `i18n/ur.ts` |
| Change how the next prayer is chosen | `prayer-times/countdown.ts` |
| Change calculation | `prayer-times/calculate.ts`; run the year sweep and the AlAdhan comparison tests |
| Store something new for an account | `cloud/`, `firestore.rules`, account deletion in `cloud/accountStore.ts`, the privacy notice |
| Call a new outside service | `public/_headers` and `vercel.json` (otherwise the browser blocks it), the privacy notice |
| Add text people read | Wrap it in `t()` and add the Urdu to `i18n/ur.ts` |

## Tests

| Command | Covers |
|---|---|
| `npm test` | Rules, calculation, server routes (no browser) |
| `npm run test:e2e` | The built app in a browser, without Firebase |
| `npm run test:emulators` | Accounts and Firestore rules against local emulators (needs Java) |
| `npm run test:upgrade` | An installed older version moving to the new one |
