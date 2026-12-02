import React from 'react';
import { Mail } from 'lucide-react';

const CURRENT_YEAR = new Date().getFullYear();

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#E4DDD0] bg-[#F2EDE4]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-4">
            <a href="#home" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E85D3F] text-[#FFFDF9]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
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
              <span className="font-display text-lg font-bold tracking-tight text-[#171412]">
                Cadence
              </span>
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#635B52]">
              One calm, unified calendar for your work, tasks, meetings, college
              activities, and personal life.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 text-sm text-[#635B52]">
              <Mail className="h-4 w-4 text-[#E85D3F]" />
              <a
                href="mailto:hello@cadence.app"
                className="transition-colors hover:text-[#171412]"
              >
                hello@cadence.app
              </a>
            </div>
          </div>

          {/* Links Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-8">
            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#171412]">
                Product
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#635B52]">
                <li>
                  <a href="#features" className="transition-colors hover:text-[#171412]">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#features" className="transition-colors hover:text-[#171412]">
                    Task Organization
                  </a>
                </li>
                <li>
                  <a href="#features" className="transition-colors hover:text-[#171412]">
                    Google Calendar Sync
                  </a>
                </li>
                <li>
                  <a href="#cta" className="transition-colors hover:text-[#171412]">
                    Get Started
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#171412]">
                Company
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#635B52]">
                <li>
                  <a href="#about" className="transition-colors hover:text-[#171412]">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="#about" className="transition-colors hover:text-[#171412]">
                    Why Choose Us
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:hello@cadence.app"
                    className="transition-colors hover:text-[#171412]"
                  >
                    Contact
                  </a>
                </li>
                <li>
                  <a href="#home" className="transition-colors hover:text-[#171412]">
                    Student Program
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#171412]">
                Legal &amp; Useful Links
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#635B52]">
                <li>
                  <a href="#home" className="transition-colors hover:text-[#171412]">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#home" className="transition-colors hover:text-[#171412]">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#home" className="transition-colors hover:text-[#171412]">
                    Security &amp; OAuth
                  </a>
                </li>
                <li>
                  <a href="#home" className="transition-colors hover:text-[#171412]">
                    Help Center
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#DFD7C8] pt-8 text-xs text-[#635B52] sm:flex-row">
          <p>&copy; {CURRENT_YEAR} Cadence Inc. All rights reserved.</p>
          <p>Crafted for clarity across work, college, and personal life.</p>
        </div>
      </div>
    </footer>
  );
};
