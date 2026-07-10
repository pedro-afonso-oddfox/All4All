import Link from 'next/link';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-bold text-gray-900 mb-3">{title}</h2>
      <div className="text-sm text-gray-700 space-y-2">{children}</div>
    </section>
  );
}

export const metadata = { title: 'Terms of Use — AllForAll' };

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Terms of Use</h1>
      <p className="text-sm text-gray-500 mb-8">Last updated: 3 July 2026</p>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8 text-sm text-amber-800">
        By creating an account or using AllForAll, you agree to these terms. Please read them carefully.
      </div>

      <Section title="1. About AllForAll">
        <p>AllForAll is a humanitarian crisis coordination platform. We provide technology to connect responders, affected communities, and donors. We do <strong>not</strong> ourselves provide emergency services, medical care, or humanitarian aid.</p>
      </Section>

      <Section title="2. Eligibility">
        <p>You must be 18 years or older to create an account. By registering, you confirm this and that you have the legal capacity to enter into these terms.</p>
      </Section>

      <Section title="3. Acceptable use">
        <p>You may use AllForAll only for genuine humanitarian or crisis response purposes. You may not:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Post false information about crises, your credentials, or your organisation.</li>
          <li>Use the platform to solicit donations for fraudulent purposes.</li>
          <li>Harvest user data, reverse-engineer the platform, or conduct automated attacks.</li>
          <li>Impersonate another person, organisation, or government body.</li>
          <li>Use the platform in violation of applicable humanitarian law or sanctions.</li>
        </ul>
      </Section>

      <Section title="4. Donations">
        <p>AllForAll charges <strong>0% platform fee</strong>. Donations go directly to the coordinating organisation. We do not hold, process, or guarantee funds. The recipient organisation is solely responsible for how donated resources are used.</p>
        <p>Donations recorded as &quot;Pledged&quot; are commitments — fulfilment depends on the donor and recipient organisation completing the transfer independently.</p>
      </Section>

      <Section title="5. Providers and credentials">
        <p>Providers who list credentials do so at their own responsibility. AllForAll offers tiered verification (Self-reported / Platform-verified / Partner-verified) but does not independently verify every credential. Coordinators must exercise their own due diligence.</p>
      </Section>

      <Section title="6. AI-generated content">
        <p>Some features use AI (Anthropic Claude) to generate crisis briefs, trust scores, and summaries. This content is for informational purposes only and should not be the sole basis for life-safety decisions. Always verify critical information through official channels.</p>
      </Section>

      <Section title="7. Account termination">
        <p>We may suspend or terminate accounts that violate these terms, post false information, or harm other users. You may delete your account at any time from your dashboard, which will trigger GDPR erasure of personal data.</p>
      </Section>

      <Section title="8. Limitation of liability">
        <p>AllForAll provides the platform &quot;as is&quot;. To the maximum extent permitted by law, we are not liable for: losses arising from use of the platform, actions of third-party organisations, inaccuracies in AI-generated content, or disruptions in service.</p>
      </Section>

      <Section title="9. Governing law">
        <p>These terms are governed by the laws of the European Union and the member state of our registered entity. Disputes will be resolved in the courts of that jurisdiction.</p>
      </Section>

      <Section title="10. Communications">
        <p>By using AllForAll, you agree to receive transactional emails in connection with your account activity. These include: account verification, password resets, volunteer application confirmations, donation receipts, and 7-day impact updates. These are not marketing emails — they are sent only in direct response to your actions on the platform.</p>
        <p><strong>Logistics are handled directly.</strong> When you submit a volunteer offer or donation, AllForAll notifies the relevant humanitarian organisations on your behalf. From that point, <strong>all coordination, scheduling, and field logistics happen directly between you and those organisations</strong>. AllForAll is not a party to those arrangements and bears no responsibility for how they are fulfilled.</p>
        <p>All outgoing emails carry the AllForAll logo, a transactional notice, and links to our Privacy Policy and these Terms.</p>
      </Section>

      <Section title="11. Changes">
        <p>We will notify users by email of material changes to these terms. Continued use after 30 days of notice constitutes acceptance of the updated terms.</p>
      </Section>

      <div className="mt-8 border-t border-gray-200 pt-6 text-xs text-gray-400">
        <Link href="/privacy" className="hover:text-gray-600">Privacy Policy</Link>
        {' · '}
        <Link href="/transparency" className="hover:text-gray-600">Transparency Report</Link>
        {' · '}
        <a href="mailto:talktous@allforall.help" className="hover:text-gray-600">talktous@allforall.help</a>
      </div>
    </div>
  );
}
