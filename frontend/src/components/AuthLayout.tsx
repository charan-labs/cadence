import React from 'react';
import { ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';

interface AuthLayoutProps {
  badge: string;
  headline: string;
  subtitle: string;
  onBackHome: () => void;
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  badge,
  headline,
  subtitle,
  onBackHome,
  children,
}) => {
  return (
    <div className="relative isolate flex min-h-screen flex-col bg-[#F9F6F0] text-[#171412]">
      <div
        aria-hidden="true"
        className="bg-dot-editorial pointer-events-none fixed inset-0 -z-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 top-0 -z-10 h-115 w-135 rounded-full bg-linear-to-bl from-[#E85D3F]/15 via-[#E09F3E]/12 to-transparent blur-3xl"
      />

      {/* Top Bar */}
      <header className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackHome}
          className="group inline-flex items-center gap-2 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#635B52] shadow-2xs transition-colors hover:border-[#CFC5B4] hover:text-[#171412]"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          Back to Home
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="flex items-center gap-2 text-[#171412]"
        >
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
          <span className="font-display text-base font-bold tracking-tight">
            Cadence
          </span>
        </button>
      </header>

      {/* Main Split Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Editorial Summary */}
          <div className="hidden lg:col-span-6 lg:block">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E4DDD0] bg-[#FFFDF9] px-3.5 py-1 font-mono text-xs font-medium text-[#E85D3F]">
              {badge}
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-[#171412] xl:text-5xl xl:leading-[1.08]">
              {headline}
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-[#635B52]">
              {subtitle}
            </p>

            {/* Tactile Preview Card */}
            <div className="mt-8 max-w-md rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-lg shadow-[#171412]/5">
              <div className="flex items-center justify-between border-b border-[#EFE9DE] pb-3">
                <span className="font-display text-sm font-semibold text-[#171412]">
                  Unified Spaces
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F3EF] px-2.5 py-0.5 text-[11px] font-medium text-[#1F5444]">
                  <RefreshCw className="h-3 w-3" />
                  Turso + Google Sync
                </span>
              </div>
              <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-[#D4DFEE] bg-[#F3F6FC] p-3">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#2B59C3]" />
                  <p className="mt-1.5 font-semibold text-[#171412]">Work Sprints</p>
                </div>
                <div className="rounded-xl border border-[#F0DEC0] bg-[#FDF7EE] p-3">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#D9822B]" />
                  <p className="mt-1.5 font-semibold text-[#171412]">College Classes</p>
                </div>
                <div className="rounded-xl border border-[#CBE2D8] bg-[#F1F8F5] p-3">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#2A6F5B]" />
                  <p className="mt-1.5 font-semibold text-[#171412]">Team Meetings</p>
                </div>
                <div className="rounded-xl border border-[#F3D2C9] bg-[#FDF3F0] p-3">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#E85D3F]" />
                  <p className="mt-1.5 font-semibold text-[#171412]">Personal Life</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-[#635B52]">
                <CheckCircle2 className="h-4 w-4 text-[#2A6F5B]" />
                <span>Instant access across all your devices</span>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="mx-auto w-full max-w-md lg:col-span-6 lg:max-w-none">
            <div className="rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-7 shadow-xl shadow-[#171412]/8 sm:p-9">
              {children}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
