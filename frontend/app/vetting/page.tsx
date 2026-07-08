import Link from 'next/link';

export const metadata = { title: 'How we vet organisations — AllForAll' };

const TIERS = [
  {
    name: 'Self-reported',
    badge: 'bg-gray-100 text-gray-700',
    icon: '📋',
    description: 'The organisation provided information about themselves. We have not independently verified it.',
    checks: [
      'Name and description supplied by the organisation',
      'Organisation type declared by the organisation',
      'LinkedIn and website links checked for basic validity',
    ],
    suitable: 'Browsing, connecting — exercise your own due diligence before sending resources.',
  },
  {
    name: 'Platform verified',
    badge: 'bg-blue-100 text-blue-700',
    icon: '✅',
    description: 'We have completed basic verification checks against public registries.',
    checks: [
      'Legal registration number cross-checked with national charity/NGO registry',
      'Active status confirmed in the registry at time of verification',
      'Domain ownership aligns with stated organisation',
      'No active sanctions or fraud alerts in OFAC/UN lists',
    ],
    suitable: 'Standard donations and deployments. Suitable for most use cases.',
  },
  {
    name: 'Partner verified',
    badge: 'bg-teal-100 text-teal-700',
    icon: '🤝',
    description: 'Verified by a trusted humanitarian partner network (OCHA, ICRC, UN agencies, etc.).',
    checks: [
      'All Platform Verified checks passed',
      'Confirmed active partnership or membership with a tier-1 humanitarian body',
      'Field presence verified by partner organisation',
      'Financial accountability report reviewed',
    ],
    suitable: 'High-value donations and sensitive deployments. Highest confidence tier.',
  },
];

export default function VettingPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">How we vet organisations</h1>
        <p className="text-gray-500 mt-2">
          Trust is core to what AllForAll does. Here's exactly how we assess the organisations
          and providers on our platform.
        </p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8 text-sm text-amber-800">
        <strong>Important:</strong> AllForAll is a coordination platform, not a due-diligence firm.
        Verification increases confidence but does not guarantee outcomes. Always apply your own
        judgement — especially for large donations or sensitive deployments.
      </div>

      {/* Tier cards */}
      <div className="space-y-6 mb-10">
        {TIERS.map((tier) => (
          <div key={tier.name} className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">{tier.icon}</span>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${tier.badge}`}>{tier.name}</span>
            </div>
            <p className="text-sm text-gray-700 mb-4">{tier.description}</p>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Checks performed</h3>
            <ul className="space-y-1 mb-4">
              {tier.checks.map((c) => (
                <li key={c} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="text-teal-600 font-bold shrink-0 mt-0.5">✓</span>
                  {c}
                </li>
              ))}
            </ul>
            <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
              <strong>Suitable for:</strong> {tier.suitable}
            </p>
          </div>
        ))}
      </div>

      {/* Provider verification */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-gray-900 mb-3">Provider verification</h2>
        <p className="text-sm text-gray-700 mb-3">
          Individual providers (medical, rescue, logistics, etc.) are verified separately from organisations.
        </p>
        <ul className="space-y-2">
          {[
            { tier: 'Self-reported', detail: 'Provider declares their skills, experience and credentials.' },
            { tier: 'Platform verified', detail: 'Licence number cross-checked with relevant professional body (e.g. medical council).' },
            { tier: 'Partner verified', detail: 'Background check completed by a humanitarian partner; field references confirmed.' },
          ].map(({ tier, detail }) => (
            <li key={tier} className="text-sm text-gray-700 flex items-start gap-2">
              <span className="text-teal-600 font-bold shrink-0 mt-0.5">→</span>
              <span><strong>{tier}:</strong> {detail}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Request upgrade */}
      <div className="bg-teal-50 border border-teal-200 rounded-xl p-5">
        <h2 className="text-base font-bold text-teal-900 mb-1">Are you an organisation wanting verification?</h2>
        <p className="text-sm text-teal-800">
          Email us at{' '}
          <a href="mailto:verify@allforall.help" className="underline">verify@allforall.help</a>{' '}
          with your registration number and we'll begin the verification process.
          Platform verification is free; Partner verification requires confirmation from an eligible partner body.
        </p>
      </div>

      <div className="mt-8 border-t border-gray-200 pt-6 text-xs text-gray-400">
        <Link href="/transparency" className="hover:text-gray-600">Transparency Report</Link>
        {' · '}
        <Link href="/privacy" className="hover:text-gray-600">Privacy Policy</Link>
        {' · '}
        <Link href="/terms" className="hover:text-gray-600">Terms of Use</Link>
      </div>
    </div>
  );
}
