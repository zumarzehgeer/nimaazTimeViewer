# Signing a TV in from a phone

Off unless the build sets `VITE_TV_PAIRING=true`. It needs Firestore rules that are **not deployed by this project's automation**, so turn it on only after the steps below.

## What happens

1. On the TV's sign-in screen, **Sign in with a phone** makes a one-time key pair in the browser and shows a QR code and a six-character code. It writes an empty document at `pairings/{random id}`.
2. The phone's camera opens the link in the QR code. The TV's public key is in the part after `#`, which browsers do not send to any server.
3. On the phone, the manager signs in, types the six-character code from the TV and their password.
4. The phone encrypts the email and password to the TV's key (ECDH P-256, HKDF, AES-GCM) and writes the result to the pairing document.
5. The TV decrypts it, deletes the document and signs in. A code lasts five minutes.

Firestore only ever holds the encrypted message, which only that TV can read.

## The risk to understand before turning it on

The screen that shows the QR code receives the account's password. **Someone who sends a manager their own pairing link and code, and persuades them to enter the password, gets the account.** The phone warns against this, but cannot prevent it; the same weakness exists in most "sign in on your TV" features, and here it is a password rather than a limited token. If your managers could be targeted this way, leave pairing off.

A design that avoids sending the password needs a server holding a Firebase service account to issue sign-in tokens. This project does not hold one.

Anyone can create a pairing document without signing in, which is what lets a signed-out TV wait. That can be abused to use up the free write allowance. [App Check](APP-CHECK.md) limits this to requests from the app.

## Turning it on

1. Add the `pairings` block from `firestore.rules` to the live project's rules (Firebase console → Firestore → Rules). The other blocks in that file are a stricter proposal; review them separately. Publishing the whole file replaces the live rules.
2. In Cloudflare Workers Builds, add the build variable `VITE_TV_PAIRING` = `true` and rebuild.
3. Try it: sign out on one device, choose **Sign in with a phone**, and scan with a signed-in phone.

Expired documents that a TV could not delete (for example after a power cut) are unreadable after ten minutes and can be removed in the console, or with a Firestore TTL policy on `createdAt`.

To turn it off, remove the build variable and the rules block.
