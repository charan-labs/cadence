import React, { useState } from 'react';
import { Menu, X, ArrowUpRight, LogOut, User, LayoutDashboard } from 'lucide-react';
import type { AuthUser } from '../types/auth';

interface NavbarProps {
  user: AuthUser | null;
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onDashboardClick: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  onLoginClick,
  onRegisterClick,
  onDashboardClick,
  onLogout,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'Features', href: '#features' },
    { label: 'About', href: '#about' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E4DDD0]/80 bg-[#F9F6F0]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <a
          href="#home"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg text-[#171412] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D3F]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E85D3F] text-[#FFFDF9] shadow-sm shadow-[#E85D3F]/25 transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="17" rx="3" />
              <path d="M16 2v4M8 2v4M3 10h18" />
              <circle cx="8.5" cy="14.5" r="1.25" fill="currentColor" stroke="none" />
              <circle cx="15.5" cy="14.5" r="1.25" fill="currentColor" stroke="none" />
            </svg>
          </div>
          <span className="font-display text-lg font-bold tracking-tight">
            Cadence
          </span>
        </a>

        {/* Desktop Nav */}
        <nav
          className="hidden items-center gap-1 rounded-full border border-[#E4DDD0] bg-[#FFFDF9] px-1.5 py-1 shadow-2xs md:flex"
          aria-label="Primary"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-1.5 text-sm font-medium text-[#635B52] transition-all hover:bg-[#F2EDE4] hover:text-[#171412]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              <button
                type="button"
                onClick={onDashboardClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#171412] px-3.5 py-2 text-xs font-semibold text-[#FFFDF9] shadow-sm transition-colors hover:bg-[#2C2622]"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-[#E85D3F]" />
                Dashboard
              </button>
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#171412]">
                <User className="h-3.5 w-3.5 text-[#E85D3F]" />
                <span>{user.fullName}</span>
                <span className="rounded-full bg-[#FCEEE9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B83B20]">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[#635B52] transition-colors hover:bg-[#F2EDE4] hover:text-[#171412]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onLoginClick}
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-[#635B52] transition-colors hover:bg-[#F2EDE4] hover:text-[#171412]"
              >
                Login
              </button>
              <button
                type="button"
                onClick={onRegisterClick}
                className="group inline-flex items-center gap-1.5 rounded-xl bg-[#171412] px-4 py-2 text-sm font-medium text-[#FFFDF9] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2C2622]"
              >
                Get Started
                <ArrowUpRight className="h-3.5 w-3.5 text-[#E85D3F] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-[#635B52] transition-colors hover:bg-[#F2EDE4] hover:text-[#171412] md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E4DDD0] bg-[#FFFDF9] px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col space-y-1" aria-label="Mobile">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#635B52] transition-colors hover:bg-[#F2EDE4] hover:text-[#171412]"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E4DDD0] pt-4">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onDashboardClick();
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#171412] px-4 py-2.5 text-sm font-semibold text-[#FFFDF9]"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#E85D3F]" />
                  Open Dashboard
                </button>
                <div className="flex items-center gap-2 rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm font-semibold text-[#171412]">
                  <User className="h-4 w-4 text-[#E85D3F]" />
                  <span>{user.fullName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E4DDD0] px-4 py-2.5 text-sm font-medium text-[#171412] transition-colors hover:bg-[#F2EDE4]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLoginClick();
                  }}
                  className="w-full rounded-xl border border-[#E4DDD0] px-4 py-2.5 text-center text-sm font-medium text-[#171412] transition-colors hover:bg-[#F2EDE4]"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onRegisterClick();
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#171412] px-4 py-2.5 text-sm font-medium text-[#FFFDF9] transition-colors hover:bg-[#2C2622]"
                >
                  Get Started
                  <ArrowUpRight className="h-4 w-4 text-[#E85D3F]" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
