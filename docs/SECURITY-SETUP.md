# Security settings in the Firebase and Google Cloud consoles

The code cannot change these. Do them in this order, and test sign-in after each.

## 1. Publish the database rules

Publish them again after any release that changes `firestore.rules`. The latest change (December 2026) stops a device
still signed in to a deleted account from writing settings, a profile or pictures back.

The rules in [`firestore.rules`](../firestore.rules) are tested against the local emulator by `npm run test:emulators`.

1. Make sure the live site is running the current version. Reload any mosque screen once.
2. Open the [Firebase console](https://console.firebase.google.com), choose the project, then **Firestore Database → Rules**.
3. **Copy the rules shown there into a file and keep it.** This is how you go back.
4. Replace everything with the contents of `firestore.rules` and choose **Publish**.
5. On the live site: sign in, change a setting, reload and check that it stayed. Add and remove a picture. Under
   **Settings → Account**, mark the device as a screen.

New rules can take about a minute to apply. If saving stops working, paste the old rules back, publish, and report
which step failed. The browser console shows `permission-denied` for a refused write.

What they do not do: they limit the shape and size of what an account stores, but not how often it writes, and not the
number of screen entries. App Check (step 4) addresses automated misuse.

## 2. Require longer passwords

Firebase console → **Authentication → Settings → Password policy**. Set the minimum length to 8 and the enforcement
mode to **Require**. Leave **Force upgrade on sign-in** off, so existing accounts with shorter passwords can still sign
in. The sign-up form already asks for 8; this setting also covers password resets.

On the same page, under **User actions**, check that **Email enumeration protection** is on.

## 3. Restrict the web API key

The key in the app is public by design. Restricting it stops other websites using it.

1. Open the [Google Cloud console](https://console.cloud.google.com/apis/credentials), choose the same project, and
   open the browser key (usually "Browser key (auto created by Firebase)").
2. Under **Application restrictions**, choose **Websites** and add:
   - `https://nimaaztimeviewer.zumarzehgeer.workers.dev/*`
   - `https://<project-id>.firebaseapp.com/*` (password reset and verification links open here)
   - the address of any other deployment you add
   - `http://localhost:5173/*` only if you develop against this project
3. Leave **API restrictions** as they are. Save, and wait five minutes.
4. Test sign-in on the live site, and open a password reset email's link.

If either fails, set the restriction back to **None** and save.

## 4. App Check

Follow [APP-CHECK.md](APP-CHECK.md). Watch for two weeks before enforcing, and avoid enforcing close to or during Ramadan.
