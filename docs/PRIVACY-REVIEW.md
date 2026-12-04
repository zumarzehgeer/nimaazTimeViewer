# Privacy review: India's data protection rules

Prepared 4 December 2026 from the Digital Personal Data Protection Act, 2023 and secondary commentary on the Digital
Personal Data Protection Rules, 2025. The main obligations apply from about **13 May 2027** (18 months after
notification). **This is an engineering checklist, not legal advice.** Have someone qualified check it against the
official gazette text before that date.

| Obligation | What the app does | Still open |
|---|---|---|
| Itemised notice in plain language: data, purpose (Act s.5, Rule 3) | `/privacy` lists what is stored, why, and who receives it | Confirm the notice is sufficient on its own, as Rule 3 requires |
| Who the Data Fiduciary is | Named on `/privacy`; `VITE_OPERATOR_NAME` sets a name | Decide the name to publish |
| Consent that is a clear affirmative act (s.6) | Unticked checkbox at sign-up; version and time stored in the account's profile | |
| Notice to people whose data was collected earlier (s.5(2)) | Signed-in accounts are shown the update once; the display of it is recorded | Accounts that never open the app again are not reached. Consider an email |
| Withdrawing consent, erasure (s.6(4), s.12) | Settings → Account → Delete account | |
| Access and correction (s.11, s.12) | Settings shows and edits the data; other requests by contact | Phone number and sign-up location cannot be edited in the app |
| Grievance redressal and its time limit (s.13) | Notice promises an answer within 90 days | **Set `VITE_CONTACT_EMAIL`.** Without it the only contact is a public GitHub issue, which is not adequate |
| Nomination (s.14) | By request to the contact | Needs the private contact |
| Complaint to the Data Protection Board (Rule 3) | Described in the notice | Add the Board's complaint link once published |
| Children (s.9) | Sign-up requires confirming 18 or older | |
| Security safeguards and breach intimation (s.8, Rules 6 and 7) | Owner-only database rules proposed, encrypted transport | Deploy the stricter rules; write a breach response procedure |
| Languages (s.5(3)) | English | Offer Urdu or another Eighth Schedule language (plan Phase 5) |
| Retention (s.8(7)) | Kept until the account is deleted | Decide whether to remove long-inactive accounts |
| Processors and transfer outside India | Services listed in the notice | Review Google and Cloudflare data processing terms |

## When the notice changes

Edit `src/legal/LegalPage.tsx`, then `PRIVACY_VERSION` and `PRIVACY_UPDATED` in `src/account/privacyVersion.ts`. Signed-in
accounts are shown the update again.
