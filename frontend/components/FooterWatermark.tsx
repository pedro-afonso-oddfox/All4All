'use client';
import { usePathname } from 'next/navigation';
import Logo from './Logo';

export default function FooterWatermark() {
  const pathname = usePathname();
  if (pathname === '/about') return null;

  return (
    <div
      className="absolute pointer-events-none select-none hidden sm:block"
      style={{ bottom: '-400px', right: '-400px', opacity: 0.07 }}
    >
      <Logo height={900} variant="badge" />
    </div>
  );
}
