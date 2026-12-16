import Link from 'next/link';
import Image from 'next/image';
import Logo from '@/components/Logo';
import MadeByOddfox from '@/components/MadeByOddfox';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Us — AllForAll',
  description: "Others' problems are our problems. And together, we can do anything.",
};

function ValueCard({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-2xl mb-3">{icon}</p>
      <h3 className="font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-600 leading-relaxed">{body}</p>
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className="relative">

      {/* ── Parallax logo — fixed page background ────────────────────── */}
      <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 1 }}>
        <div
          className="absolute opacity-[0.13] parallax-logo-bg"
          style={{
            width: '90vh',
            height: '90vh',
            right: '-18vh',
            bottom: '-18vh',
          }}
        >
          <Logo height={800} variant="badge" className="w-full h-full" />
        </div>
      </div>

      {/* All content above the globe */}
      <div className="relative" style={{ zIndex: 10 }}>

      {/* ── Single cinematic hero ─────────────────────────────────────── */}
      <div className="relative min-h-[85vh] flex items-center overflow-hidden">

        {/* Background photo */}
        <Image
          src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1600&q=85"
          alt="People from different backgrounds standing together, arms around each other"
          fill
          className="object-cover object-center"
          priority
        />

        {/* Brand colour tint — echoes the orange→teal palette */}
        <div className="absolute inset-0 bg-linear-to-br from-orange-600/55 to-teal-700/45" />

        {/* Readability darkening — heavier at top & bottom, lighter in middle */}
        <div className="absolute inset-0 bg-linear-to-b from-black/50 via-black/20 to-black/65" />

        {/* Content */}
        <div className="relative z-10 w-full max-w-3xl mx-auto px-6 py-20 text-center text-white">

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight mb-5 drop-shadow-lg">
            We can&apos;t stop every disaster.<br />
            No one should face it alone.
          </h1>

          {/* Sub-headline */}
          <p className="text-white/80 text-lg leading-relaxed max-w-2xl mx-auto mb-12">
            When something terrible happens, there are always people who want to help —
            and people who desperately need it. AllForAll is the bridge between them.
          </p>

          {/* Manifesto quote */}
          <div className="border-t border-white/25 pt-8">
            <blockquote>
              <p className="text-white text-xl sm:text-2xl font-bold leading-relaxed drop-shadow">
                &ldquo;Others&apos; problems are our problems.<br />
                Together, we can do anything.&rdquo;
              </p>
              <p className="text-white/50 text-xs mt-3 tracking-widest uppercase">
                The AllForAll ethos
              </p>
            </blockquote>
          </div>

        </div>
      </div>

      {/* ── Body ─────────────────────────────────────────────────────── */}
      <div className="max-w-3xl mx-auto px-4 py-12">

        {/* ── Why we exist ───────────────────────────────────────────── */}
        <section className="mb-6">
          <div className="bg-white rounded-2xl p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">The problem we&apos;re here to solve</h2>
          <div className="space-y-4 text-gray-700 leading-relaxed">
            <p>
              When disaster strikes — a flood, an earthquake, a conflict, a refugee crisis —
              the first people to suffer are rarely the ones who caused it.
              It&apos;s families. Communities. Children. People who simply woke up one day
              in the middle of something they never chose.
            </p>
            <p>
              The world is not short on generosity. There are doctors who want to go.
              Engineers ready to rebuild. Donors who want to give. Organisations on the
              ground asking for exactly those people. What&apos;s missing is the connection —
              the simple, working infrastructure that lets the right help reach the right place.
            </p>
            <p>
              We built AllForAll because we believe something deeply:
              when someone is suffering on the other side of the world, that is not
              their problem alone. It is ours. And when we act on that belief together —
              coordinated, transparent, and without egos — there is almost nothing we cannot do.
            </p>
          </div>
          </div>
        </section>

        {/* ── Honest statement ───────────────────────────────────────── */}
        <div className="bg-teal-50 border-l-4 border-teal-500 rounded-r-xl px-6 py-5 mb-12">
          <p className="text-teal-900 leading-relaxed text-sm">
            <strong className="text-base block mb-1">We&apos;re honest about what we are.</strong>
            We can&apos;t stop wars. We can&apos;t prevent earthquakes.
            But we can make sure that every act of kindness — every pledge, every skilled hand
            offered — is tracked, visible, and followed through. That&apos;s what we&apos;re here for.
          </p>
        </div>

        {/* ── Photo + pull quote ─────────────────────────────────────── */}
        <div className="mb-12 grid sm:grid-cols-5 gap-6 items-center">
          <div className="sm:col-span-3 relative h-56 sm:h-72 rounded-2xl overflow-hidden shadow-md">
            <Image
              src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=900&q=80"
              alt="A volunteer offering care and food to someone in a crisis zone"
              fill
              className="object-cover object-top"
            />
          </div>
          <div className="sm:col-span-2 bg-white rounded-xl p-5">
            <p className="text-teal-600 font-bold text-xs uppercase tracking-widest mb-2">Our belief</p>
            <p className="text-gray-800 text-lg font-semibold leading-relaxed">
              Kindness without coordination is wasted. Coordination without kindness is hollow.
              AllForAll tries to be both.
            </p>
          </div>
        </div>

        {/* ── How we help ────────────────────────────────────────────── */}
        <section className="mb-6">
          <div className="bg-white rounded-2xl px-6 py-4 mb-3">
            <h2 className="text-2xl font-bold text-gray-900">How we help</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <ValueCard
              icon="📡"
              title="We watch so you don't have to"
              body="Crisis events appear on the platform within minutes of being detected — classified by type, severity and what's most urgently needed. You always know what's happening and where."
            />
            <ValueCard
              icon="🤝"
              title="We connect people to purpose"
              body="A doctor in Lisbon can find out in minutes that a medical team is being assembled in Morocco. We match the right skills to the right place, at the right time."
            />
            <ValueCard
              icon="💛"
              title="We connect, we don't intercept"
              body="Your donation goes directly to the organisation — never through us. We're here to make the connection and track what happens, not to stand between you and the cause."
            />
            <ValueCard
              icon="📖"
              title="We tell the truth"
              body="Every figure on this platform is honest about what it is. We don't round up, dress up, or hide uncertainty. If we don't know something, we say so."
            />
          </div>
        </section>

        {/* ── What we promise ────────────────────────────────────────── */}
        <section className="mb-6">
          <div className="bg-white rounded-2xl px-6 py-4 mb-3">
            <h2 className="text-2xl font-bold text-gray-900">What we promise you</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              {
                icon: '💛',
                title: 'Your generosity goes all the way',
                body: "We never take a fee. Not 1%, not 0.1%. Every cent you pledge reaches the cause. That's non-negotiable.",
              },
              {
                icon: '🔍',
                title: 'We only list organisations we trust',
                body: "Every organisation on this platform has been verified. We check who they are, what they do, and whether they're legitimate before they ever appear here.",
              },
              {
                icon: '👀',
                title: 'We never touch your money',
                body: "AllForAll is not a payment platform. We connect you directly with the organisation — your donation goes straight to them, not through us.",
              },
              {
                icon: '📖',
                title: 'Nothing is hidden',
                body: "Every number you see is labelled for what it is. If a figure is self-reported, we say so. We'd rather be honest than impressive.",
              },
              {
                icon: '📬',
                title: 'We follow up',
                body: "A week after you make a commitment, we send you a reminder to check in with the organisation. We care what happens after the pledge.",
              },
              {
                icon: '🤝',
                title: 'We treat you like a partner',
                body: "You're not a user. You're someone who chose to care. We build this platform around that — with respect, honesty, and a shared sense of purpose.",
              },
            ].map(({ icon, title, body }) => (
              <div key={title} className="bg-white rounded-xl border border-gray-200 p-4 flex gap-3">
                <span className="text-xl shrink-0 mt-0.5">{icon}</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm mb-1">{title}</p>
                  <p className="text-xs text-gray-500 leading-relaxed">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Hope image + CTA ───────────────────────────────────────── */}
        <section className="mb-12">
          <div className="relative h-52 sm:h-64 rounded-2xl overflow-hidden mb-8 shadow-md">
            <Image
              src="https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=80"
              alt="Diverse hands reaching toward each other — a symbol of unity, care and shared purpose"
              fill
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-linear-to-r from-teal-900/60 to-orange-900/40" />
            <div className="absolute inset-0 flex items-center px-8">
              <p className="text-white text-xl sm:text-2xl font-bold leading-snug max-w-lg drop-shadow">
                You don&apos;t need to fly to a disaster zone to make a difference.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 mb-5">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Ready to help?</h2>
            <p className="text-sm text-gray-600">
              Your skills, your network, your time, or simply your awareness — all of it matters.
              The world gets better when people decide that others&apos; problems are theirs too.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <Link href="/register"
              className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl p-5 text-center transition-colors">
              <p className="text-2xl mb-2">🙋</p>
              <p className="font-bold text-sm">Offer your skills</p>
              <p className="text-xs text-orange-100 mt-1">Join as a professional or volunteer</p>
            </Link>
            <Link href="/donate"
              className="bg-amber-400 hover:bg-amber-300 text-slate-900 rounded-xl p-5 text-center transition-colors">
              <p className="text-2xl mb-2">💛</p>
              <p className="font-bold text-sm">Pledge support</p>
              <p className="text-xs text-amber-800 mt-1">Commit to a verified organisation</p>
            </Link>
            <Link href="/explore"
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl p-5 text-center transition-colors">
              <p className="text-2xl mb-2">🌍</p>
              <p className="font-bold text-sm">See what&apos;s happening</p>
              <p className="text-xs text-teal-100 mt-1">Browse active crises right now</p>
            </Link>
          </div>
        </section>

        {/* ── Contact ────────────────────────────────────────────────── */}
        <section className="bg-gray-50 rounded-2xl border border-gray-200 p-6 text-center">
          <h2 className="font-bold text-gray-900 mb-2">We&apos;d love to hear from you</h2>
          <p className="text-sm text-gray-500 mb-4">
            A question, a suggestion, a concern, or just wanting to understand more
            — we read every message and try to reply to every one.
          </p>
          <a href="mailto:talktous@allforall.help"
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-2.5 rounded-full transition-colors text-sm">
            ✉️ talktous@allforall.help
          </a>
          <div className="mt-5 text-xs text-gray-400 flex flex-wrap justify-center gap-x-3 gap-y-1">
            <Link href="/transparency" className="hover:text-gray-600">Transparency Report</Link>
            <span>·</span>
            <Link href="/vetting" className="hover:text-gray-600">How we vet orgs</Link>
            <span>·</span>
            <Link href="/privacy" className="hover:text-gray-600">Privacy Policy</Link>
            <span>·</span>
            <Link href="/cookies" className="hover:text-gray-600">Cookie Policy</Link>
          </div>
        </section>

        {/* ── Credit ─────────────────────────────────────────────────── */}
        <div className="mt-8 flex justify-center">
          <MadeByOddfox />
        </div>

      </div>

      </div>{/* end z-10 content wrapper */}
    </div>
  );
}
