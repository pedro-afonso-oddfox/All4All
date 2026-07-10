import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Check Your Email',
  robots: { index: false, follow: true },
};

export default function VerifyEmailSentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
