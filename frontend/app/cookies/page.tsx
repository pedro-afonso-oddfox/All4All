import Link from 'next/link';

export const metadata = { title: 'Cookie Policy — AllForAll' };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-bold text-gray-900 mb-3">{title}</h2>
      <div className="text-sm text-gray-700 space-y-2">{children}</div>
    </section>
  );
}

function CookieTable({ rows }: {
  rows: { name: string; purpose: string; duration: string; type: string }[];
}) {
  return (
    <div className="overflow-x-auto mt-3">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="bg-gray-50 text-left">
            <th className="border border-gray-200 px-3 py-2 font-semibold text-gray-600">Name</th>
            <th className="border border-gray-200 px-3 py-2 font-semibold text-gray-600">Purpose</th>
            <th className="border border-gray-200 px-3 py-2 font-semibold text-gray-600">Duration</th>
            <th className="border border-gray-200 px-3 py-2 font-semibold text-gray-600">Category</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="hover:bg-gray-50">
              <td className="border border-gray-200 px-3 py-2 font-mono text-gray-800">{r.name}</td>
              <td className="border border-gray-200 px-3 py-2 text-gray-600">{r.purpose}</td>
              <td className="border border-gray-200 px-3 py-2 text-gray-500">{r.duration}</td>
              <td className="border border-gray-200 px-3 py-2">
                <span className={`px-2 py-0.5 rounded-full font-semibold ${
                  r.type === 'Strictly necessary'
                    ? 'bg-teal-50 text-teal-700'
                    : r.type === 'Functional'
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {r.type}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CookiesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Cookie Policy</h1>
      <p className="text-sm text-gray-500 mb-8">Last updated: 1 July 2026</p>

      <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-8 text-sm text-teal-800">
        <strong>Short version:</strong> We use no advertising or tracking cookies whatsoever.
        We use a small number of strictly necessary cookies to keep the platform working.
        Your authentication token is stored in your browser&apos;s{' '}
        <code className="bg-teal-100 px-1 rounded text-xs">localStorage</code>, not a cookie.
      </div>

      <Section title="1. What are cookies?">
        <p>
          Cookies are small text files that a website stores on your device when you visit.
          They are widely used to make websites work correctly, remember your preferences,
          and — on some sites — track you across the web for advertising purposes.
        </p>
        <p>
          AllForAll is a crisis coordination platform, not an advertising business.
          We have no interest in tracking you beyond what is strictly needed to run the service.
        </p>
      </Section>

      <Section title="2. Cookies we use">
        <p>
          AllForAll uses only <strong>strictly necessary</strong> and <strong>functional</strong> cookies.
          We do not use analytics, performance, or advertising cookies.
        </p>

        <CookieTable rows={[
          {
            name: '__Host-next',
            purpose: 'Next.js internal routing and server-side rendering. Required for the app to function.',
            duration: 'Session',
            type: 'Strictly necessary',
          },
          {
            name: 'afa_csrf',
            purpose: 'Cross-site request forgery protection token for form submissions.',
            duration: 'Session',
            type: 'Strictly necessary',
          },
          {
            name: 'afa_theme',
            purpose: 'Stores your UI preference (e.g. reduced-motion). Set only if you change a preference.',
            duration: '1 year',
            type: 'Functional',
          },
        ]} />

        <p className="mt-3 text-xs text-gray-500">
          * Your login session uses a JWT (JSON Web Token) stored in{' '}
          <code className="bg-gray-100 px-1 rounded">localStorage</code> — not a cookie.
          It expires automatically after 24 hours.
        </p>
      </Section>

      <Section title="3. What we do NOT use">
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Analytics cookies</strong> — no Google Analytics, Mixpanel, Amplitude, or similar.</li>
          <li><strong>Advertising cookies</strong> — no retargeting pixels, no ad network scripts.</li>
          <li><strong>Social media trackers</strong> — no Facebook Pixel, Twitter/X tracking, or LinkedIn Insight.</li>
          <li><strong>Third-party tracking</strong> — we load no third-party scripts that set cookies on your device.</li>
          <li><strong>Fingerprinting</strong> — we do not use canvas, font, or other fingerprinting techniques.</li>
        </ul>
      </Section>

      <Section title="4. Legal basis (GDPR)">
        <p>
          Strictly necessary cookies are used on the basis of <strong>legitimate interest</strong> — they are
          required for the platform to function and cannot be disabled without breaking the site.
          No consent banner is displayed for these cookies, which is permitted under GDPR Recital 47
          and the ePrivacy Directive for technically necessary cookies.
        </p>
        <p>
          Functional cookies (theme preference) are set only in response to an explicit action you take
          in the UI, which counts as implied consent under the ePrivacy Directive.
        </p>
      </Section>

      <Section title="5. How to manage or delete cookies">
        <p>
          You can control cookies through your browser settings. Blocking strictly necessary cookies
          will prevent the platform from working correctly. Below are links to cookie management
          instructions for major browsers:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Chrome</strong> — Settings → Privacy and security → Cookies</li>
          <li><strong>Firefox</strong> — Settings → Privacy &amp; Security → Cookies and Site Data</li>
          <li><strong>Safari</strong> — Preferences → Privacy → Manage Website Data</li>
          <li><strong>Edge</strong> — Settings → Cookies and site permissions</li>
        </ul>
        <p>
          To clear your AllForAll session, simply log out — this removes the JWT from localStorage.
          Remaining browser cookies can be cleared from your browser&apos;s developer tools under
          Application → Storage.
        </p>
      </Section>

      <Section title="6. Changes to this policy">
        <p>
          If we ever add new cookies we will update this page and the &quot;Last updated&quot; date above.
          We will also notify registered users by email if the change is material.
        </p>
      </Section>

      <Section title="7. Contact">
        <p>
          Questions about this policy? Email{' '}
          <a href="mailto:talktous@allforall.help" className="text-teal-600 hover:underline">
            talktous@allforall.help
          </a>{' '}
          or see our full{' '}
          <Link href="/privacy" className="text-teal-600 hover:underline">Privacy Policy</Link>.
        </p>
      </Section>

      <div className="mt-8 border-t border-gray-200 pt-6 text-xs text-gray-400">
        <Link href="/privacy" className="hover:text-gray-600">Privacy Policy</Link>
        {' · '}
        <Link href="/terms" className="hover:text-gray-600">Terms of Use</Link>
        {' · '}
        <Link href="/transparency" className="hover:text-gray-600">Transparency Report</Link>
        {' · '}
        <a href="mailto:talktous@allforall.help" className="hover:text-gray-600">talktous@allforall.help</a>
      </div>
    </div>
  );
}
