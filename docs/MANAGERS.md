# Several managers per mosque

Off unless the build sets `VITE_MANAGERS=true`. It needs Firestore rules that are **not deployed by this project's automation**, so turn it on only after the steps below.

## How it works

A mosque stays where it always was, in its owner's documents under `users/{ownerUid}`. The owner lists other people's email addresses at `users/{ownerUid}/managers/{email}`. Each manager signs in with their own account, verifies that address and opens the mosque's link (`/?mosque={ownerUid}`). The app on their device then shows and changes the mosque instead of their own account.

The implementation plan expected a new `mosques/{id}` data model and a migration of every account. Listing managers inside the owner's documents avoids both: existing accounts are untouched, and turning the feature off leaves nothing to migrate back.

| | Owner | Manager |
|---|---|---|
| Settings, prayer cache, pictures, screen list | read and change | read and change |
| Profile (email, phone number) | read and change | no access |
| List of managers | read and change | can only see and remove their own entry |
| Delete the mosque's account | yes | no |

Settings include the hadith API key, so managers can read it.

## Limits

- The owner's account is still the one that holds the mosque. If the owner deletes it, the mosque goes with it, and ownership cannot be handed over.
- A manager needs an account of their own. Signing up asks for a mosque, as it does for everyone; a manager can enter the mosque they help with and skip the setup steps.
- A manager manages one other mosque at a time on a device. **Settings → Account → Stop managing** returns to their own.
- If two people save at the same moment, the later save wins.
- Each check of a manager's access in the security rules costs one extra document read.

## Turning it on

1. Update the live project's Firestore rules (Firebase console → Firestore → Rules) so that they contain the `manages` function, the `managers` block and the `manages(uid)` conditions from `firestore.rules`. That file is also a stricter proposal for the rest of the account, so publishing it whole replaces the live rules: compare first, and test with an existing account.
2. In Cloudflare Workers Builds, add the build variable `VITE_MANAGERS` = `true` and rebuild.
3. Try it with two accounts: add the second under **Settings → Account → Managers**, then open the link with it.

To turn it off, remove the build variable and the added rules.
