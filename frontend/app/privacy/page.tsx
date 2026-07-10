import Link from 'next/link';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-bold text-gray-900 mb-3">{title}</h2>
      <div className="text-sm text-gray-700 space-y-2">{children}</div>
    </section>
  );
}

export const metadata = { title: 'Privacy Policy — AllForAll' };

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
      <p className="text-sm text-gray-500 mb-8">Last updated: 3 July 2026</p>

      <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 mb-8 text-sm text-teal-800">
        <strong>Plain-language summary:</strong> We collect only what's needed to run the platform.
        We never sell your data. You can export or delete your data at any time from your dashboard.
      </div>

      <Section title="1. Who we are">
        <p>AllForAll (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) operates the crisis coordination platform at <strong>allforall.help</strong>.
        Contact us at <a href="mailto:talktous@allforall.help" className="text-teal-600 hover:underline">talktous@allforall.help</a>.</p>
      </Section>

      <Section title="2. What data we collect">
        <p><strong>Account information</strong> — your name, email address, role, organisation, and location (optional).</p>
        <p><strong>Profile data</strong> — for providers: skills, credentials, LinkedIn URL, licence number.</p>
        <p><strong>Activity data</strong> — applications, donations, help requests you post, deployments.</p>
        <p><strong>Technical data</strong> — IP address at time of registration (for consent records), and standard server logs.</p>
        <p>We do <strong>not</strong> collect payment card data. Monetary donations are tracked by status only; payment processing is handled by the recipient organisation.</p>
      </Section>

      <Section title="3. How we use your data">
        <p>To operate the platform — matching providers with needs, processing donations, sending impact receipts.</p>
        <p>To send transactional emails — account verification, password resets, volunteer application confirmations (including a summary of what you offered and which organisations were notified), donation receipts, and 7-day impact updates. All such emails carry the AllForAll logo and a legal footer with links to this policy and our Terms of Use.</p>
        <p>To ensure platform integrity — detecting abuse and rate-limiting suspicious activity.</p>
        <p>We do <strong>not</strong> use your data for advertising, profiling, or selling to third parties.</p>
      </Section>

      <Section title="4. Legal basis (GDPR)">
        <p><strong>Consent</strong> — you agreed to this policy at registration. You can withdraw consent by deleting your account.</p>
        <p><strong>Contractual necessity</strong> — processing needed to provide the service you signed up for.</p>
        <p><strong>Legitimate interest</strong> — security logging to prevent fraud and protect other users.</p>
      </Section>

      <Section title="5. Data sharing">
        <p>We share your data only with:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Receiving organisations</strong> — when you donate or volunteer, your name, email address, and the details of your offer are shared with the relevant humanitarian organisations so they can coordinate with you directly. AllForAll is not a party to that coordination.</li>
          <li><strong>Resend (email delivery)</strong> — used to send transactional emails. Data is not used for marketing.</li>
          <li><strong>Anthropic Claude API</strong> — used for AI crisis analysis. No personal data is included in AI prompts.</li>
          <li><strong>Law enforcement</strong> — only when legally required.</li>
        </ul>
      </Section>

      <Section title="6. Data retention">
        <p>Account data is retained while your account is active. On deletion, personal identifiers are erased and replaced with anonymised placeholders. Donation and audit records are retained for 7 years for financial compliance.</p>
      </Section>

      <Section title="7. Your rights">
        <p>Under GDPR you have the right to: access your data, correct inaccuracies, request deletion, portability, and object to processing.</p>
        <p>Exercise your rights from your <Link href="/dashboard" className="text-teal-600 hover:underline">dashboard settings</Link>, or email <a href="mailto:talktous@allforall.help" className="text-teal-600 hover:underline">talktous@allforall.help</a>.</p>
      </Section>

      <Section title="8. Cookies">
        <p>We use only a single session cookie for authentication (JWT). No tracking or advertising cookies.</p>
      </Section>

      <Section title="9. Security">
        <p>Passwords are stored using bcrypt. Data in transit is encrypted with TLS. Authentication tokens expire after 24 hours. Accounts are locked after 5 failed login attempts.</p>
        <p>To report a security vulnerability, see our <a href="/.well-known/security.txt" className="text-teal-600 hover:underline">security.txt</a>.</p>
      </Section>

      <Section title="10. Changes">
        <p>We will email registered users and update the &quot;Last updated&quot; date above if we make material changes to this policy.</p>
      </Section>

      <div className="mt-8 border-t border-gray-200 pt-6 text-xs text-gray-400">
        <Link href="/terms" className="hover:text-gray-600">Terms of Use</Link>
        {' · '}
        <Link href="/transparency" className="hover:text-gray-600">Transparency Report</Link>
        {' · '}
        <a href="mailto:talktous@allforall.help" className="hover:text-gray-600">talktous@allforall.help</a>
      </div>
    </div>
  );
}
