# Tests

| Folder | What it checks | Command | Needs |
|---|---|---|---|
| `unit/` | Calculation, the countdown, settings rules, server routes and the rules between source folders | `npm test` | Node 24 |
| `browser/` | The built app in desktop and phone browsers, without Firebase | `npm run test:e2e` | `npx playwright install chromium` |
| `upgrade/` | A screen running an older version moves to the new one | `npm run test:upgrade` | `npx playwright install chromium` |
| `rules/`, `accounts/` | The database rules, and sign-up, sign-in, sync and deletion against local Firebase emulators | `npm run test:emulators` | Java 21 |

All of them run on every push (`.github/workflows/build.yml`). `npm test` runs `npm run lint` first (ESLint, for mistakes the type check does not look for).

- `build-test-app.mjs` builds the app with made-up Firebase settings for the browser, upgrade and account tests.
- Set `PLAYWRIGHT_CHANNEL=chrome` to run the browser tests in an installed Chrome.
- Output goes to `test-results/`, which git ignores.

## Emulator tests

`npm run test:emulators` downloads the Firebase CLI on first use and runs the Authentication and Firestore emulators on
`127.0.0.1:9099` and `127.0.0.1:8080` as the made-up project `demo-nimaaz`. It needs no Firebase login and never touches
the live project. Use made-up details only.

## Reference times

`unit/calculate.test.mts` compares the on-device calculation with AlAdhan calendars saved in `unit/fixtures/`.
Refresh them with `node tests/unit/fixtures/fetch-aladhan-reference.mjs`.
