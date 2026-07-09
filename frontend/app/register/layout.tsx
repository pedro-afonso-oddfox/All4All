import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign Up to Volunteer or Coordinate Crisis Response',
  description:
    'Join AllForAll to offer your professional skills, donate resources, or help coordinate humanitarian response to crises worldwide.',
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
