import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import FooterWatermark from "@/components/FooterWatermark";
import { AuthProvider } from "@/contexts/AuthContext";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const SITE_URL = "https://allforall.help";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    template: "%s — AllForAll",
    default: "AllForAll — Connect People Who Can Help With People Who Need It",
  },
  description:
    "AllForAll connects skilled people, resources and donors with verified crisis needs in real time, matched by AI. Not another donation platform — the connection infrastructure for crisis response.",
  keywords: [
    "crisis response", "humanitarian aid", "disaster relief",
    "volunteers", "NGO", "donation", "emergency coordination",
  ],
  openGraph: {
    type: "website",
    siteName: "AllForAll",
    url: SITE_URL,
    title: "AllForAll — Connect People Who Can Help With People Who Need It",
    description:
      "AllForAll connects skilled people, resources and donors with verified crisis needs in real time, matched by AI.",
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "AllForAll — Crisis Coordination Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AllForAll — Connect People Who Can Help With People Who Need It",
    description:
      "AllForAll connects skilled people, resources and donors with verified crisis needs in real time, matched by AI.",
    images: ["/og-default.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

const orgSchema = {
  "@context": "https://schema.org",
  "@type": "NGO",
  name: "AllForAll",
  url: SITE_URL,
  description:
    "AllForAll connects skilled people, resources and donors with verified crisis needs in real time, matched by AI.",
  contactPoint: {
    "@type": "ContactPoint",
    email: "hello@allforall.help",
    contactType: "customer support",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-gray-50">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="relative z-10 overflow-hidden border-t border-gray-200 bg-white py-8">
            <FooterWatermark />
            <div className="relative z-10 max-w-7xl mx-auto px-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-6">
                <div>
                  <p className="text-sm font-bold text-gray-900 mb-2">AllForAll</p>
                  <p className="text-xs text-gray-400 max-w-xs">
                    The connection infrastructure for crisis response — matching skills, resources and donations with verified needs, in real time.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Platform</p>
                  <ul className="space-y-1.5 text-xs">
                    <li><a href="/explore" className="text-gray-500 hover:text-teal-600 transition-colors">Active Crises</a></li>
                    <li><a href="/help-requests" className="text-gray-500 hover:text-teal-600 transition-colors">Help Requests</a></li>
                    <li><a href="/donate" className="text-gray-500 hover:text-teal-600 transition-colors">Donate</a></li>
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Trust &amp; Legal</p>
                  <ul className="space-y-1.5 text-xs">
                    <li><a href="/about" className="text-gray-500 hover:text-teal-600 transition-colors">About us</a></li>
                    <li><a href="/transparency" className="text-gray-500 hover:text-teal-600 transition-colors">Transparency Report</a></li>
                    <li><a href="/vetting" className="text-gray-500 hover:text-teal-600 transition-colors">How we vet orgs</a></li>
                    <li><a href="/privacy" className="text-gray-500 hover:text-teal-600 transition-colors">Privacy Policy</a></li>
                    <li><a href="/terms" className="text-gray-500 hover:text-teal-600 transition-colors">Terms of Use</a></li>
                    <li><a href="/cookies" className="text-gray-500 hover:text-teal-600 transition-colors">Cookie Policy</a></li>
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Contact</p>
                  <ul className="space-y-1.5 text-xs">
                    <li><a href="mailto:hello@allforall.help" className="text-gray-500 hover:text-teal-600 transition-colors">hello@allforall.help</a></li>
                    <li><a href="https://allforall.help" className="text-gray-500 hover:text-teal-600 transition-colors">allforall.help</a></li>
                  </ul>
                  <div className="mt-3 px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-xs text-amber-800 font-semibold">0% platform fee</p>
                    <p className="text-xs text-amber-700">Every donation reaches the cause.</p>
                  </div>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-4 text-center text-xs text-gray-400">
                © 2026 AllForAll — Together in every crisis
              </div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
