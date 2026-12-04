# Architecture

A single-page React app. Firebase holds accounts and settings; a small server route (`server/`) serves the hadith proxy, the server time and error reports.

## Project layout

| Folder or file | What it is |
|---|---|
| `src/` | The app |
| `server/` | The three `/api` routes, run by Cloudflare Workers |
| `public/` | Files served as they are: icons, the app manifest, security headers |
| `tests/` | Every test; see [tests/README.md](../tests/README.md) |
| `vite-plugins/` | Two small additions to the build: security headers for preview, and web analytics |
| `docs/` | Guides |
| `firestore.rules` | The database rules |
| `wrangler.jsonc` | Cloudflare deployment |

The other files in the root configure the tools and have to stay there.

`dist/`, `test-results/`, `node_modules/` and `.wrangler/` are generated and can be deleted at any time
(`npm ci` restores `node_modules/`).

## How the app starts

`src/main.tsx` chooses one of three things by the address, and loads only that:

| Address | Loads | Touches Firebase |
|---|---|---|
| `/privacy`, `/terms` | `legal/LegalPage.tsx` | No |
| `/demo` (and older `/?demo=1` links) | `demo/DemoApp.tsx` | No |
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

`tests/unit/architecture.test.mts` checks the first two.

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
| Add a form that saves settings | Save through `settings/mergeEdits.ts`; `settings/changes.ts` then sends only what changed, so changes made on another device are kept |
| Change calculation | `prayer-times/calculate.ts`; run the year sweep and the AlAdhan comparison tests |
| Store something new for an account | `cloud/`, `firestore.rules`, account deletion in `cloud/accountStore.ts`, the privacy notice |
| Call a new outside service | `public/_headers` (otherwise the browser blocks it), the privacy notice |
| Add text people read | Wrap it in `t()` and add the Urdu to `i18n/ur.ts` |

## Tests

[tests/README.md](../tests/README.md) describes each kind of test and how to run it.

## Dependency overrides

`package.json` pins three indirect packages to patched versions: `@grpc/grpc-js` (under Firestore), `glob` (under
Workbox) and `ws` (under Miniflare). Remove an override once its parent package ships a safe version itself. CI fails
on any moderate or worse `npm audit` finding.
