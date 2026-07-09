'use client';
import Link from 'next/link';
import { useRef, useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Logo from './Logo';

/** Heart ↔ close toggle — the menu button itself doubles as a small "giving" mark:
 *  a heart (teal) when closed, crossfading + counter-rotating into an X (orange)
 *  when the menu opens, since that menu leads straight to Donate/Join. */
function MenuIcon({ open }: { open: boolean }) {
  const shared = 'absolute w-5 h-5 fill-none stroke-current transition-all duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]';
  return (
    <span className="relative flex items-center justify-center w-6 h-6">
      <svg viewBox="0 0 24 24" aria-hidden="true" strokeWidth={1.8}
        className={`${shared} text-teal-600`}
        style={{ opacity: open ? 0 : 1, transform: open ? 'scale(0.5) rotate(45deg)' : 'scale(1) rotate(0deg)' }}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.5s-7-4.35-9.3-8.4C.9 8.7 1.9 4.9 5.4 3.7c2.2-.75 4.4.05 5.8 1.75a1 1 0 0 0 1.6 0c1.4-1.7 3.6-2.5 5.8-1.75 3.5 1.2 4.5 5 2.7 8.4-2.3 4.05-9.3 8.4-9.3 8.4z" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true" strokeWidth={2}
        className={`${shared} text-orange-500`}
        style={{ opacity: open ? 1 : 0, transform: open ? 'scale(1) rotate(0deg)' : 'scale(0.5) rotate(-45deg)' }}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </span>
  );
}

export default function Navbar() {
  const { isAuthenticated, fullName, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleLogout() {
    setMenuOpen(false);
    setMobileOpen(false);
    logout();
    router.push('/');
  }

  return (
    <>
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
        <Link href="/" className="flex items-center" onClick={() => setMobileOpen(false)}>
          <Logo height={34} variant="horizontal" />
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-5 text-sm font-medium">
          <Link href="/" className="text-gray-600 hover:text-teal-600 transition-colors">Crises</Link>
          <Link href="/help-requests" className="text-gray-600 hover:text-teal-600 transition-colors">Help Requests</Link>
          {isAuthenticated && (
            <Link href="/dashboard" className="text-gray-600 hover:text-teal-600 transition-colors">Dashboard</Link>
          )}
          <Link href="/donate" className="bg-amber-400 text-slate-900 hover:bg-amber-300 font-bold px-3 py-1 rounded-full transition-colors">
            Donate
          </Link>

          {isAuthenticated ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-1.5 text-gray-700 hover:text-teal-600 transition-colors min-h-11 px-2 -mx-2 rounded-lg hover:bg-gray-50"
              >
                <span className="hidden sm:block max-w-32 truncate text-sm">{fullName}</span>
                <svg
                  className={`w-4 h-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl border border-gray-200 shadow-lg py-1.5 z-50">
                  <Link
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors min-h-11"
                  >
                    <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Settings
                  </Link>
                  <div className="border-t border-gray-100 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors min-h-11"
                  >
                    <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="text-gray-600 hover:text-teal-600 transition-colors">Sign in</Link>
              <Link href="/register" className="bg-orange-500 text-white hover:bg-orange-400 px-3 py-1 rounded-full transition-colors">
                Join
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className="md:hidden flex items-center justify-center w-11 h-11 -mr-2 text-gray-600 hover:text-teal-600 hover:bg-gray-50 rounded-lg transition-colors"
        >
          <MenuIcon open={mobileOpen} />
        </button>
      </div>
    </nav>

    {/* Mobile menu modal — descends from below the sticky nav bar */}
    {mobileOpen && (
      <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMobileOpen(false)}>
        <style>{`
          @keyframes nav-menu-backdrop { from { opacity: 0; } to { opacity: 1; } }
          @keyframes nav-menu-panel {
            from { opacity: 0; transform: translateY(-12px); }
            to   { opacity: 1; transform: translateY(0); }
          }
          .nav-menu-backdrop { animation: nav-menu-backdrop 0.2s ease forwards; }
          .nav-menu-panel { animation: nav-menu-panel 0.28s cubic-bezier(0.34, 1.2, 0.64, 1) forwards; }
        `}</style>
        <div className="nav-menu-backdrop absolute inset-0 bg-black/50 backdrop-blur-sm" />
        <div
          className="nav-menu-panel absolute top-14 left-0 right-0 bg-white rounded-b-2xl border-b border-gray-200 shadow-xl max-h-[calc(100vh-3.5rem)] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-4 space-y-1">
            <Link href="/" onClick={() => setMobileOpen(false)}
              className="flex items-center min-h-11 px-2 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
              Crises
            </Link>
            <Link href="/help-requests" onClick={() => setMobileOpen(false)}
              className="flex items-center min-h-11 px-2 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
              Help Requests
            </Link>
            {isAuthenticated && (
              <Link href="/dashboard" onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-11 px-2 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                Dashboard
              </Link>
            )}
            <Link href="/donate" onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center min-h-11 mt-2 bg-amber-400 text-slate-900 hover:bg-amber-300 font-bold rounded-full transition-colors">
              Donate
            </Link>

            <div className="border-t border-gray-100 my-2" />

            {isAuthenticated ? (
              <>
                <Link href="/settings" onClick={() => setMobileOpen(false)}
                  className="flex items-center min-h-11 px-2 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                  Settings
                </Link>
                <button onClick={handleLogout}
                  className="w-full flex items-center min-h-11 px-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)}
                  className="flex items-center min-h-11 px-2 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                  Sign in
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center min-h-11 mt-1 bg-orange-500 text-white hover:bg-orange-400 font-bold rounded-full transition-colors">
                  Join
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    )}
    </>
  );
}
