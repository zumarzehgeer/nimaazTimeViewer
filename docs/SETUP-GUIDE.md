# Setting up Nimaaz Time Viewer at your mosque

Nimaaz Time Viewer shows the day's prayer times, iqamah times, a countdown to the next prayer and your announcements on a screen in the mosque. It is free. This guide takes about 15 minutes.

The app is in early testing. **Check every time against your mosque's timetable before you rely on it.**

## Try it first

Open the [guest demo](https://nimaaztimeviewer.zumarzehgeer.workers.dev/demo). It uses sample times and needs no account. Use **Sample day** to see Friday (Jumu'ah) and the after-Isha countdown.

![The signup form, with the school of practice](images/signup-form.png)

## What you need

- A screen with a web browser: a smart TV, a TV with a streaming stick, a small PC or an old laptop. A tablet also works.
- Internet for the first setup. After that the screen keeps working through short outages using the times it has saved.
- An email address for the mosque account, ideally one that more than one committee member can reach.

## 1. Create the mosque account

1. Open [the app](https://nimaaztimeviewer.zumarzehgeer.workers.dev) and choose **Create account**.
2. Enter the mosque name.
3. Choose your **school of practice**: Hanafi, Ahl-e-Hadith / Salafi, Shafi'i, Maliki, Hanbali or Custom. This sets the Asr time: Hanafi uses the later Asr, the others use the standard one. You can change it later.
4. Type your town or area, press Enter or the magnifier button, and pick the right place. On the mosque screen itself you can press the target button (**Use my location**) instead.
5. Enter the email and a password, tick the box to agree to the terms and privacy notice, then **Create Account**.
6. Open the verification link emailed to you (check the spam folder), then press **I've verified** on the card on the screen.

Forgot the password later? Choose **Forgot password?** on the sign-in screen and a reset link is emailed. Changing the password signs the other devices out, so sign in again on every mosque screen straight away.

After the account is created, a short **setup** walks through the mosque, today's times, iqamah and Jumu'ah, and the screen. **Skip setup** leaves it at any point, and **Settings → General → Run setup again** brings it back. The sections below explain the same settings in more detail.

## 2. Check the times

Open **Settings** (the gear button) on the display.

- **General → School of Practice**: confirm the school and the Asr method.
- **General → Location**: confirm the place. Times are calculated from it. The **Mosque time zone** under it is filled in when you choose a location, so the screen shows the mosque's time even if its own clock is set to another zone; if it is empty or wrong, press **Use the location's time zone**.
- **General → Hijri Date**: if your area sights the new moon a day after Saudi Arabia, choose −1 day (or whatever matches your local date).
- **General → Calculation Method**: choose the method your area follows. If you are unsure, ask your imam which timetable the mosque uses and compare a few days.
- **General → Calculation Method → Where times come from**: *Calculated on this screen* (the choice for new accounts) works offline for any date; *Online* downloads times from AlAdhan a month at a time. Press **Compare today's times** to see both side by side.
- **Prayers → Adjust Calculated Times**: if a prayer is always a minute or two off your timetable, move it here, for example +2 for Maghrib.
- **Prayers → Manual Prayer Times**: if one prayer should always be at a fixed time, enter it by hand.

Compare every prayer, including Sunrise, with your printed timetable for at least two days.

## 3. Set the iqamah and Jumu'ah times

- **Prayers → Iqamah Offsets**: minutes between adhan and iqamah for each prayer, for example 15 for Fajr.
- **Prayers → Jumu'ah**: the Friday adhan time (left empty, it uses Dhuhr) and the minutes until iqamah. Jumu'ah appears on the display on Fridays only, listed under Dhuhr, and the countdown goes to it in place of Dhuhr. If your mosque holds more than one jamaat, choose **Add another Jumu'ah** (up to three more) and set each adhan and iqamah; the display numbers them by time.
- **Prayers → Scheduled Iqamah Changes**: when an iqamah time changes from a date (for example in a new season), schedule it in advance. From that day it replaces the usual iqamah, and the display announces it during the week before.
- **Prayers → Ramadan**: during Ramadan the display shows when sehri ends, iftar (Maghrib) and taraweeh, with a countdown to the next of sehri or iftar. It starts on its own from the Hijri date (including your Hijri offset), from Maghrib on the evening before the first fast. Set how many minutes before Fajr sehri ends (it counts from the calculated dawn, or from your typed Fajr adhan time if that is earlier), and a taraweeh time or the minutes after the Isha iqamah. Choose **Always** to check how it looks before Ramadan.
- **Prayers → Full-Screen Prayer Messages** (off until you turn it on): at each adhan the screen shows the prayer's name, then counts down to the iqamah, then asks people to silence their phones. You choose how many minutes the first and last messages stay. **Show prayer times** puts the message away until the next prayer.

## 4. Add announcements (optional)

**Notices → Announcements**: add short messages, such as a class or a fundraiser. They scroll across the display.

**Notices → Eid Prayer**: add the Eid date and each jamaat time (up to six), with an optional note such as where it is held. The display shows them from the number of days before you choose (7 by default) until the end of Eid day. Remember to press **Save Settings**.

**Notices → Scheduled and Janazah Notices**: add an announcement with a first and last day, so it starts and stops on its own. A **Janazah notice** shows prominently with the time and place until an hour after the prayer. Publish a name only with the family's agreement.

**Notices → Pictures**: add up to five pictures, such as a poster, each with an optional caption and last day. They take turns with the hadith. Pictures are saved as soon as you add or remove them. Adding one needs a connection. Do not upload pictures of people without their permission.

## 5. Hadith (optional)

**Hadith** can show a rotating hadith. It needs a free API key from [hadithapi.com](https://hadithapi.com). Choose the collections you want, or pin one hadith.

## Keep a copy of your settings

When everything is set up, open **Settings → Account → Backup → Download backup** and keep the file somewhere safe, such as a committee member's phone. To bring settings back, choose **Restore from file**, check them, then press **Save Settings**. The screen also keeps a few daily copies of recent settings until you sign out. Pictures and the hadith API key are not in the file.

## 6. Prepare the screen

- **Urdu (draft)**: **Settings → General → Language on This Screen** shows this screen in Urdu, right to left. The sign-in screen has the same switch. The translation is still being checked by readers, so please send corrections as feedback.

- Check that the screen's **clock** is correct, with automatic date and time turned on. A yellow bar appears at the top when the clock is more than two minutes off. If you set the mosque time zone (step 2), the screen's own time zone does not matter.
- Open the app in the browser and sign in. The screen stays signed in.
- Press the **full screen** button (beside the sun/moon button), or use **F11** on a PC or the browser's kiosk option on a TV.
- The app asks the browser to keep the screen on while it is open. Not every browser or TV allows this, so also turn off the screen's sleep or screen saver in the device's settings.
- The theme changes on its own: dark from Maghrib until Fajr. The sun/moon button keeps it light or dark instead; **Settings → General → Theme on This Screen** sets it back to automatic.
- Leave the app open: it updates itself, reloading at a quiet moment away from prayer times.

You can sign in on a phone as well and change settings there. The mosque screen updates on its own when it is online.

To check from your phone that the screen is still running, tick **This device is a mosque screen** on the screen itself (the last setup step, or **Settings → Account → Mosque Screens**) and give it a name. The same list on your phone then shows it as online, or when it was last seen. Nothing alerts you; look when you want to know.

## Problems

- **"Something went wrong on this screen"**: it reloads by itself after a minute, or press **Reload now**. If it keeps happening, send feedback.

- **"Prayer times could not be loaded"**: the screen is offline or the prayer-time service is busy. The app retries every 30 seconds; press **Try again now** to retry at once.
- **A time is wrong**: check the location, school and calculation method, or enter the time by hand. Please also [tell us](https://github.com/zumarzehgeer/nimaazTimeViewer/issues/new?template=feedback.yml), so it can be fixed for everyone.
- **The countdown is off by an hour or more**: set **Mosque time zone** in Settings → General → Location, or check the screen's clock.
- **A yellow bar says the clock is fast or slow**: open the device's date and time settings and turn on automatic time, or set it by hand. Every time on the display follows this clock.

## Feedback, privacy and leaving

- **Feedback** is on the sign-in screen, in **Settings → Account** and in the demo. It gives an email address, which needs no account, and a GitHub form. Posts on GitHub are public, so never include an email address, phone number or password there; never send a password by email either.
- The [privacy notice](https://nimaaztimeviewer.zumarzehgeer.workers.dev/privacy) explains what is stored.
- To leave, open **Settings → Account → Delete account…**. This deletes the account and all its data.
