# Changelog

## Unreleased (towards 1.0)

What is left before 1.0 is listed in the [version 1.0 checklist](docs/RELEASE-V1.md).

### Prayer times
- School presets, on-device calculation as an option, per-prayer minute adjustments, a Hijri date offset, the mosque's own time zone and iqamah changes scheduled from a date.
- Fixed: far north in summer, the countdown skipped an Isha or Maghrib that fell after midnight.
- Fixed: far north in midwinter, the on-device calculation could leave out Asr.
- Fixed: countdowns could be an hour out around a clock change.

### Appearance
- One design system ([docs/design-system.html](docs/design-system.html)) across the mosque screen, settings, setup, sign-in, legal pages, demo, dialogs and error screens, in both themes.
- Text meets contrast guidance on every background, every control has a name, keyboard focus is always visible and reduced-motion settings are respected.
- Fixed: prayer names and times no longer wrap, and small TVs no longer drop the night times when there is room for them.
- Fixed: Eid, Ramadan and janazah panels left empty space beside them or were cut off, prayer cards spilled over on narrow phones and in Urdu, and the minute adjustments in Settings were cramped.
- Fixed: on the guest demo the information card could run under the screen buttons, and the buttons sat below the bottom of the window when the page opened.
- Fixed: account prompts no longer cover the prayer times, and the loading message is readable on every background.

### Mosque screen
- Less empty space: the prayer cards fill the screen's height, the gap between the two columns is narrower and the next-prayer box sits closer to the clock.
- Calmer prayer column: the times are a step smaller and lighter, and the next prayer's glow is softer, so attention is spread across the whole screen.
- The hadith stands on the background without a box, centred, in text that grows to use the room it has.
- The theme, full screen and settings buttons sit beside the mosque name and show only when the pointer is around the name.
- Ramadan mode, Eid announcements, multiple Jumu'ah congregations, dated and janazah notices, pictures, and full-screen adhan, iqamah and silence messages.
- Keeps the screen awake, full screen button, clock warning, theme choice and automatic loading of new versions at a quiet moment.
- Draft Urdu interface.

### Setting up and accounts
- Setup wizard, password reset, email verification prompt, settings backup and restore, account deletion, privacy notice and terms.
- Settings usable on a small phone.
- A list showing when each mosque screen was last seen.
- Fixed: two problems on older browsers, when marking a screen and in the height of Settings.

### Guest demo, after the review of 7 December 2026
- A sample hadith with its Arabic shows on every sample day. The short explanation moved into the header, where phones see it too, and says how to show the screen buttons.
- The Ramadan sample's day now leads to the sample Eid, and its Hijri date moves on after midnight.
- The header has a Privacy link. The header, the sample settings, the ticker and the sample mosque's details follow the Urdu interface, and "synthetic" is now "sample", in the README too.
- The demo keeps a visitor's screen awake only in full screen.
- Fixed: the adhan sample covered the demo controls, and putting the alert away was forgotten after opening Settings. The alert now starts below the demo header.
- While the full-screen prayer alert shows, on the demo and on mosque screens, the buttons it covers can no longer be reached with Tab.
- Fixed: on mosque screens, a prayer alert put away came back after Settings was opened and closed. An alert that begins while Settings is open now waits for it to close.

### Fixed after the review of all mosque-screen and demo changes, 7 December 2026
- A prayer alert takes the focus when it is left nowhere, so a TV remote can put it away; the clock warning above it stays usable.
- Typing in Settings or another dialog no longer brings up the screen buttons, and on touch screens a tap leaves no hover behind to keep them in view.
- A hadith with more text below fades at its last line, so it reads as continuing rather than cut off; in a short space the fade stays light, so the line is still readable. On a phone its text is larger.
- Prayer cards are all the same height in Urdu, and a very long one-word mosque name wraps instead of running into the clock.
- The hadith finds its text size in about 7 measurements instead of up to 26, for slower TV sticks.
- In the demo, a drag between the backdrop and the sample settings no longer closes them, and the header says how to show the screen buttons on a computer.
- Fixed: the sample settings now close on a click outside, the iqamah offset field can be cleared to type a new number, and older `?demo=1` links with other options are passed on in older browsers too.

### Fixed after a further review of the whole application, 5 December 2026
- Prayer cards were still cut off with several Jumu'ah times or on 800x480 screens. The column now tightens until everything fits: one line a card, then without Midnight and Last Third.
- More than two janazah notices take turns, and panels never cover the screen buttons.
- Setup and Settings stay open while online times are fetched, and Settings can be opened from the "times could not be loaded" screen.
- **Run setup again** now runs only on the device that asked, not on every screen signed in to the account.
- Save asks about a notice, Eid or iqamah change typed but not added, and keeps an announcement still in its box.
- A failed account deletion can be tried again without reloading, and deletion removes cached months from 2020.
- The clock was still an hour out during an hour the screen's own clocks skip.
- A late janazah notice stays its hour past midnight. Lailat-ul-Qadr, Miraj and Bara'at are announced for the evening they begin.
- A long hadith carries on where it was after a picture's turn.
- Settings says when a scheduled change is replacing an iqamah. Sign-in and sign-up fields have names for screen readers.
- The privacy notice now says that sign-up details are corrected on request. The demo lists the same cards as a mosque screen.

### Fixed after testing the running app, 5 December 2026
- On 1366x768, 1280x720 and 1024x600 screens the top and bottom prayer cards were cut off, and on TVs reporting 960x540 most prayers were off the screen.
- Ramadan, Eid and janazah panels now sit side by side where there is room; where there is still too little for the hadith, it is left out. The screen buttons no longer cover anything.
- **Jumu'ah is shown on Fridays only.**
- Settings asks before discarding unsaved edits, closes with Escape, refuses an empty mosque name, and questions a typed iqamah that is before its adhan.
- Online times follow a chosen mosque time zone, as calculated times already did.
- Arabic hadith text is easier to read, and the blessing symbol no longer overlaps lines on an Urdu screen.
- Signing out no longer logs errors, and sign-up asks for missing fields in the order they appear.

### Fixed after the review of the whole codebase, 4 December 2026
- **Typing a negative minute adjustment saved it as positive.** If you typed one before this release, check it under Settings → Prayers.
- In setup, a value changed and then changed back kept the changed value.
- A save from a screen that had been offline could undo changes made elsewhere; only what changed is now sent.
- After an error, settings, pictures and the screen list are asked for again instead of staying old until a reload.
- A deleted account could be given settings or pictures again by a device still signed in. This needs the new database rules published.
- A pinned or current hadith that failed to load is tried again, and keeping hadith no longer fills the browser's storage until rotation stops.
- Adding a notice beyond the limit silently removed a current one.
- The mosque clock was an hour out for an hour when the device's own clocks sprang forward.
- The sync bar could stay on screen; long announcements scrolled too fast; two devices could put a picture in the same place. Adding a picture now needs a connection.
- The next special day now comes from a short list of widely marked days.

### Fixed after the second review of 4 December 2026
- On the first location screen, finding the time zone erased the location just chosen.
- Choosing a location no longer drops the time zone before a new one is found, and Settings and setup wait for it before saving.
- A screen inside the Arctic Circle calculating on the device could fail to draw in midsummer.
- The feedback and support dialogs kept pulling the keyboard back to Close.
- At `/demo`, errors could be reported if reporting is turned on, and "Account sign-in" could lead back to the demo.
- A screen set to the Saudi time zone for a mosque elsewhere was given the Umm al-Qura method.

### Upkeep
- ESLint runs on every push; repeated time formats, time arithmetic and settings lists are written once.
- The app is split into smaller files, so a release downloads less again.

### Time zone and calculation
- Choosing a location fills in the mosque's time zone.
- New accounts calculate prayer times on the device; existing accounts keep their setting.
- Fixed: on-device times for the Turkey, Dubai and Morocco methods were 3 to 7 minutes from AlAdhan's, and Saudi cities such as Riyadh were given a neighbouring country's method.
- Asr follows AlAdhan's current figures more closely.

### Holidays, feedback and the demo
- Fixed: with a Hijri offset of −1 or more, a holiday could be skipped on the mosque's own day. Special days are now worked out on the device from the mosque's Hijri date.
- Feedback can be sent by email where a contact address is set, without a GitHub account.
- The demo's address is `/demo`, so its visits are counted apart; older `?demo=1` links still work.

### Error messages
- Sign-in asks for a missing email or password, and says when an account is disabled or the web address is not allowed, instead of "Something went wrong".
- Prayer-time failures are described in the app's language; a failed hadith preview says whether the key, the number, the service or the connection is at fault.

### Fixed after the review of 4 December 2026
- Sehri could end too late where a mosque had typed a Fajr adhan time after dawn.
- A newly set up screen could ignore later versions until reloaded by hand.
- A stalled connection could keep saved prayer times off the screen.
- A refused save went unnoticed, and saving Settings could undo a change made on another device meanwhile.
- Iqamah minutes had different limits in different places; some stored settings were used unchecked; the holiday countdown and Hijri preview followed the device's clock; some text had no Urdu; a settings load error did not retry.
- A screen still signed in could add documents to a deleted account (needs the current database rules).

### Optional, off unless configured
- A support dialog, web analytics, error reports and Firebase App Check.

### Removed
- Signing a TV in from a phone and several managers per mosque. Both had been built but never switched on.
- The Vercel deployment. The app is hosted on Cloudflare only.
