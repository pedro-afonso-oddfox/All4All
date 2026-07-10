import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Donate — 0% Platform Fee',
  description:
    'Pledge support directly to verified crisis-response organisations. AllForAll never handles your money — every donation flows straight to the receiving organisation.',
};

export default function DonateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
