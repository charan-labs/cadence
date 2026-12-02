import React from 'react';
import { ArrowRight, Sparkles, CheckCircle2, Clock, RefreshCw } from 'lucide-react';

const RHYTHM_ITEMS = [
  {
    time: '09:00',
    title: 'CS 301: Algorithms Lecture',
    tag: 'College',
    dot: 'bg-[#D9822B]',
    pill: 'bg-[#FDF4E7] text-[#9A5814]',
  },
  {
    time: '11:00',
    title: 'Product Design Sync',
    tag: 'Meetings',
    dot: 'bg-[#2A6F5B]',
    pill: 'bg-[#E9F3EF] text-[#1F5444]',
  },
  {
    time: '14:00',
    title: 'Frontend Architecture Sprint',
    tag: 'Work',
    dot: 'bg-[#2B59C3]',
    pill: 'bg-[#EBF0FA] text-[#1E4193]',
  },
  {
    time: '17:30',
    title: 'Evening Run & Meal Prep',
    tag: 'Personal',
    dot: 'bg-[#E85D3F]',
    pill: 'bg-[#FCEEE9] text-[#B83B20]',
  },
];

export const Hero: React.FC = () => {
  return (
    <section
      id="home"
      className="relative isolate overflow-hidden pb-14 pt-12 sm:pb-20 sm:pt-20"
    >
      {/* Editorial Dot Pattern */}
      <div
        aria-hidden="true"
        className="bg-dot-editorial pointer-events-none absolute inset-0 -z-20"
      />

      {/* Warm Terracotta & Sage Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 -z-10 h-115 w-135 rounded-full bg-linear-to-bl from-[#E85D3F]/15 via-[#E09F3E]/12 to-transparent blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 top-20 -z-10 h-95 w-105 rounded-full bg-linear-to-tr from-[#2A6F5B]/12 via-[#2B59C3]/8 to-transparent blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7">
            <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-[#E4DDD0] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-medium text-[#635B52] shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E85D3F]" />
              <span>Work, college &amp; life — now with 2-way Google Calendar sync</span>
            </div>

            <h1 className="animate-fade-in-up [animation-delay:80ms] mt-6 font-display text-4xl font-bold tracking-[-0.03em] text-[#171412] sm:text-5xl lg:text-[3.65rem] lg:leading-[1.06]">
              Your entire week,{' '}
              <span className="relative inline-block text-[#E85D3F]">
                composed
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 12"
                  className="absolute -bottom-1 left-0 w-full text-[#E85D3F]/35"
                  fill="none"
                >
                  <path
                    d="M2 9C55 3 145 2 198 8"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{' '}
              in one calm space.
            </h1>

            <p className="animate-fade-in-up [animation-delay:160ms] mt-6 max-w-xl text-base leading-relaxed text-[#635B52] sm:text-lg">
              Bring your work sprints, tasks, team meetings, college classes, and
              personal routines together. Plan faster without switching between five
              different apps.
            </p>

            {/* CTA Buttons */}
            <div className="animate-fade-in-up [animation-delay:240ms] mt-8 flex flex-col items-stretch gap-3.5 sm:flex-row sm:items-center">
              <a
                href="#cta"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#E85D3F] px-7 py-3.5 text-sm font-semibold text-[#FFFDF9] shadow-lg shadow-[#E85D3F]/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D44A2C] hover:shadow-xl hover:shadow-[#E85D3F]/30"
              >
                Get Started
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </a>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-7 py-3.5 text-sm font-semibold text-[#171412] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFC5B4] hover:bg-[#F2EDE4]"
              >
                Explore Features
              </a>
            </div>

            {/* Trust Highlights */}
            <div className="animate-fade-in-up [animation-delay:320ms] mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#635B52]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#2A6F5B]" />
                Free for students &amp; individuals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#2A6F5B]" />
                Real-time Google Calendar sync
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#2A6F5B]" />
                No credit card required
              </span>
            </div>
          </div>

          {/* Right Tactile "Today's Rhythm" Card */}
          <div className="animate-fade-in-up [animation-delay:180ms] lg:col-span-5">
            <div className="relative rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-xl shadow-[#171412]/5 sm:p-6">
              <div className="flex items-center justify-between border-b border-[#EFE9DE] pb-4">
                <div>
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8C8275]">
                    Wednesday · Dec 9
                  </span>
                  <h2 className="font-display text-lg font-bold text-[#171412]">
                    Today&apos;s Rhythm
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2A6F5B]/25 bg-[#E9F3EF] px-2.5 py-1 text-[11px] font-semibold text-[#2A6F5B]">
                  <RefreshCw className="h-3 w-3" />
                  Synced
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {RHYTHM_ITEMS.map((item) => (
                  <div
                    key={item.time}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#EFE9DE] bg-[#F9F6F0]/70 px-3.5 py-3 transition-transform duration-200 hover:translate-x-1"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-medium text-[#8C8275]">
                        {item.time}
                      </span>
                      <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                      <span className="text-xs font-semibold text-[#171412] sm:text-sm">
                        {item.title}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${item.pill}`}
                    >
                      {item.tag}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#171412] px-4 py-3 text-xs text-[#FFFDF9]">
                <span className="flex items-center gap-2 font-medium">
                  <Clock className="h-3.5 w-3.5 text-[#E85D3F]" />
                  4h 30m focus block protected
                </span>
                <span className="font-mono text-[11px] text-[#B8AFA3]">
                  0 conflicts
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
