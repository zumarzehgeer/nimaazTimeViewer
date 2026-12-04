# Version 1.0 checklist

Version 1.0 is released when every row below is met. Last reviewed 4 December 2026: **not ready**.

| Criterion | Status | What counts as met |
|---|---|---|
| No wrong time reported for 30 days | Not met | See [Wrong-time reports](#wrong-time-reports). The earliest possible date is 3 January 2027, because countdown, Asr and sehri faults were fixed on 4 December 2026. |
| At least 4 mosques in regular use | Not measured | Four mosques confirm that a screen has been in daily use for two weeks or more. |
| A non-technical person has set it up alone | Not tried | Someone follows the [setup guide](SETUP-GUIDE.md) and the setup wizard without help, up to a working screen. Note where they hesitate and how long it takes. |
| Account deletion works | Met: passes in emulators, and tried on the live site on 4 December 2026 | Check again before release if account code changes. |
| Privacy page works | Live, with the operator name and contact address | The text has had the review in [PRIVACY-REVIEW.md](PRIVACY-REVIEW.md). |
| Backup restore works | Met: passes in emulators, and tried on the live site on 4 December 2026 | Check again before release if backup code changes. |
| All automated checks pass | Check at release | The `build` and `account-emulators` jobs pass on the commit to be released, and its deployment succeeds. |

## Wrong-time reports

Reports arrive through the app's feedback link as GitHub issues, or directly from a mosque.

1. Record every report as an issue, including those received in person or by message. Leave out personal details.
2. Compare the reported time with the mosque's printed timetable and its settings (calculation source, method, school, adjustments, iqamah changes, time zone).
3. If the app showed a wrong time, add the `wrong-time` label. A difference that comes from the mosque's own settings, or from a timetable that follows another method, does not count, but note what made it confusing.
4. The 30 days restart on the day a fix for a `wrong-time` issue is deployed.

To list them: `gh issue list --label wrong-time --state all`.

Silence only counts while mosques are using the app. Do not start counting towards release until at least one mosque has a screen running.

## Not covered by automated checks

- A comparison of calculated times with local printed timetables.
- A screen left running for 24 hours, and a test on an Android TV box.
- Review of the Urdu text by a native reader.
- Synchronisation between devices against the live Firebase project. Sign-up and password reset were tried on the live site on 4 December 2026.

## On release

1. Confirm every row above and update this page.
2. Add the version and date to the [changelog](../CHANGELOG.md), and tag the commit `v1.0.0`.
3. Post a second update that says what changed because of feedback.
