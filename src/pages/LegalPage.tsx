import type { ReactNode } from 'react'
import { PRIVACY_UPDATED } from '../lib/privacyVersion'
import { ANALYTICS_ENABLED, APP_CHECK_SITE_KEY, CONTACT_EMAIL, ERROR_REPORTS_ENABLED, TV_PAIRING_ENABLED, MANAGERS_ENABLED, OPERATOR_NAME, ISSUES_URL, PRIVACY_URL, SUPPORT_UPI_ID, TERMS_URL, type LegalPageName } from '../lib/links'

const UPDATED = PRIVACY_UPDATED

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <div className="mt-2 space-y-3 text-slate-700 leading-relaxed">{children}</div>
    </section>
  )
}

const link = 'text-indigo-700 underline underline-offset-2'

function Contact() {
  if (CONTACT_EMAIL) {
    return <p>Questions or requests: <a className={link} href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
  }
  return (
    <p>
      Questions: open an issue on the project's <a className={link} href={ISSUES_URL} rel="noopener noreferrer" target="_blank">GitHub page</a>.
      Issues are public, so never include your email address, phone number or password in one.
    </p>
  )
}

function Privacy() {
  return (
    <>
      <p className="text-slate-700 leading-relaxed">
        Nimaaz Time Viewer shows prayer times on a mosque screen. This notice explains what it stores, who else receives data
        when you use it, and how to remove your data. It has no advertising and sells no data.
      </p>

      <Section title="Who is responsible">
        <p>
          {OPERATOR_NAME || 'The developer of Nimaaz Time Viewer'} decides how account data is used, and is the "Data
          Fiduciary" under India's Digital Personal Data Protection Act, 2023.
        </p>
      </Section>

      <Section title="What your mosque account stores">
        <ul className="list-disc pl-5 space-y-1">
          <li>Your email address and password, held by Firebase Authentication (Google). We never see your password.</li>
          <li>The mosque name, location, phone number (if you give one) and the date the account was created.</li>
          <li>Display settings: school of practice, calculation method, iqamah times and announcements.</li>
          <li>Pictures you upload as announcements.</li>
          <li>If you mark a device as a mosque screen: the name you give it and when it last reported that it was running.</li>
          <li>The hadith API key, if you choose to add one.</li>
          <li>Cached monthly prayer times, so the screen keeps working without internet.</li>
          <li>Which version of this notice you agreed to or were shown, and when.</li>
          {MANAGERS_ENABLED && <li>If you add managers: their email addresses. A manager can see and change your mosque's settings, pictures and screen list, but not your profile.</li>}
          {TV_PAIRING_ENABLED && <li>If you sign a screen in with your phone: your email and password, encrypted so that only that screen can read them, held for a few minutes at most.</li>}
        </ul>
        <p>
          These are stored in Google Cloud Firestore, linked to your account. Google's servers may be outside your country.
          A copy is also kept in this browser (local storage and IndexedDB) so the display works offline, with up to five
          earlier versions of your settings so they can be restored.
        </p>
      </Section>

      <Section title="Why it is used">
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Email and password</strong>: to sign you in, verify the address, reset a forgotten password and protect the account.</li>
          <li><strong>Mosque name and location</strong>: to show the mosque's name and calculate its prayer times.</li>
          <li><strong>Phone number</strong> (optional): so the developer can reach the mosque about its account. Leave it empty if you prefer.</li>
          <li><strong>Display settings and announcements</strong>: to show your screen as you set it up, on every device you sign in on.</li>
        </ul>
        <p>
          You give consent for this when you create the account. The data is not used for advertising or profiling, and is not
          sold. Please do not put other people's private details in announcements.
        </p>
      </Section>

      <Section title="Services that receive data">
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Firebase (Google)</strong>: sign-in and the account data above.</li>
          {APP_CHECK_SITE_KEY && (
            <li><strong>Google reCAPTCHA</strong>: checks that requests come from this app, using information about your browser and device and your IP address.</li>
          )}
          <li><strong>AlAdhan</strong> (api.aladhan.com): the mosque's coordinates, dates and calculation settings, to calculate prayer times and Hijri dates.</li>
          <li><strong>OpenStreetMap Nominatim</strong>: the place names you search for, or your device's coordinates when you press "Use my location".</li>
          <li><strong>HadithAPI</strong> (hadithapi.com): only if you turn hadith on. Requests pass through our server with your API key.</li>
          <li><strong>Google Fonts</strong>: fonts are loaded from Google, which receives your IP address.</li>
          <li><strong>Cloudflare</strong>: hosts the app; like any web host it processes IP addresses to deliver pages.</li>
        </ul>
        <p>Your browser asks before sharing your device's location; it is used once to fill in the mosque location and is not tracked.</p>
        {SUPPORT_UPI_ID && (
          <p>
            "Support this app" shows a UPI QR code. Any payment happens in your own UPI app; this app never receives your
            payment details. The developer receives the details UPI shares with any payee, such as your name and UPI ID.
          </p>
        )}
      </Section>

      {ANALYTICS_ENABLED && (
        <Section title="Visit statistics">
          <p>
            Cloudflare Web Analytics counts visits to the site. It uses no cookies or local storage and does not identify or
            follow you across sites. It records the page visited, the referring site, browser and device type, country and
            how quickly the page loaded.
          </p>
        </Section>
      )}

      {ERROR_REPORTS_ENABLED && (
        <Section title="Error reports">
          <p>
            If the app fails, it sends the error message, the place in the code and the page path to our server, where it is
            kept for a short time in Cloudflare's logs so the fault can be fixed. Email addresses, keys and account
            identifiers are removed first. The guest demo sends none.
          </p>
        </Section>
      )}

      <Section title="The guest demo">
        <p>The demo needs no account and stores nothing in the cloud. It uses sample data and does not contact Firebase{ANALYTICS_ENABLED ? ' (visits are still counted as described above)' : ''}.</p>
      </Section>

      <Section title="Deleting your data">
        <p>
          Sign in, open <strong>Settings → Account</strong> and choose <strong>Delete account</strong>. After you confirm your
          password, the account, its settings, its profile, its pictures, its screen list and its cached prayer times are deleted straight away. Signing out
          removes the settings copy from this browser.
        </p>
      </Section>

      <Section title="How long it is kept, and how it is protected">
        <p>
          Account data is kept until you delete the account. Google may keep copies in its own backups and logs for a limited
          time after that. Data travels over encrypted connections, and the database rules let an account read only its own
          data. No system is perfectly secure; if a breach affects your data, we will tell you and the Data Protection Board
          of India as the law requires.
        </p>
      </Section>

      <Section title="Your rights">
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>See</strong> your data: your settings are all shown in Settings. Ask for a summary of anything else.</li>
          <li><strong>Correct or complete</strong> it: change it in Settings, or ask for help.</li>
          <li><strong>Erase</strong> it, or <strong>withdraw consent</strong>: delete the account (below). The app cannot run an account without this data.</li>
          <li><strong>Nominate</strong> someone to use these rights for you if you die or become unable to: tell us using the contact below.</li>
          <li><strong>Complain</strong>: raise it with us first; we answer within 90 days at the latest. If you are not satisfied, you can complain to the Data Protection Board of India.</li>
        </ul>
      </Section>

      <Section title="Children">
        <p>The app is meant for mosque staff and volunteers. Accounts are not intended for children under 18.</p>
      </Section>

      <Section title="Changes and contact">
        <p>If this notice changes, the date above will change too.</p>
        <Contact />
      </Section>
    </>
  )
}

function Terms() {
  return (
    <>
      <p className="text-slate-700 leading-relaxed">
        These plain-language terms apply when you use Nimaaz Time Viewer. By creating an account you agree to them.
      </p>

      <Section title="A free service">
        <p>The app is free. It may change, pause or stop. If it stops, we will try to give notice on this site first.</p>
      </Section>

      {SUPPORT_UPI_ID && (
        <Section title="Voluntary support">
          <p>
            You can choose to support the developer by UPI. Support is a voluntary gift to the developer, not a donation to
            a mosque or charity, not zakat and not tax-deductible. It buys no service, feature or priority, and it is not
            refundable except where the law requires.
          </p>
        </Section>
      )}

      <Section title="Check the prayer times">
        <p>
          Prayer times are calculated from the location, method and school you choose, or entered by you. Calculations can
          differ from your local timetable. Before relying on them, check them against the times your mosque or scholars
          follow, and adjust the settings or enter times by hand.
        </p>
      </Section>

      <Section title="Your account and content">
        <ul className="list-disc pl-5 space-y-1">
          <li>Keep your password safe. You are responsible for what is shown on screens signed in to your account.</li>
          <li>Announcements you add are yours. Do not use the display for unlawful, hateful or misleading content.</li>
          <li>Do not try to break, overload or misuse the service or other people's accounts.</li>
        </ul>
        <p>Accounts that break these terms may be suspended or removed.</p>
      </Section>

      <Section title="No warranty">
        <p>
          The app is provided "as is", without warranties of any kind. To the extent the law allows, we are not liable for
          losses arising from its use, including missed or mistimed prayers, outages or lost data.
        </p>
      </Section>

      <Section title="Privacy">
        <p>The <a className={link} href={PRIVACY_URL}>privacy notice</a> explains what data is stored and how to delete it.</p>
      </Section>

      <Section title="Contact">
        <Contact />
      </Section>
    </>
  )
}

export default function LegalPage({ page }: { page: LegalPageName }) {
  const title = page === 'privacy' ? 'Privacy notice' : 'Terms of use'
  document.title = `${title} · Nimaaz Time Viewer`

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <main className="mx-auto max-w-2xl rounded-2xl bg-white p-6 sm:p-10 shadow-sm">
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <a className={link} href={import.meta.env.BASE_URL}>Open Nimaaz Time Viewer</a>
          {page === 'privacy'
            ? <a className={link} href={TERMS_URL}>Terms of use</a>
            : <a className={link} href={PRIVACY_URL}>Privacy notice</a>}
        </nav>
        <h1 className="mt-6 text-3xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">Last updated {UPDATED}</p>
        <div className="mt-6">{page === 'privacy' ? <Privacy /> : <Terms />}</div>
      </main>
    </div>
  )
}
