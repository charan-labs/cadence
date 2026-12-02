import React from 'react';
import { RefreshCw, CheckCircle2, ArrowLeftRight, Lock } from 'lucide-react';

const ACCOUNTS = [
  {
    email: 'alex.chen@university.edu',
    label: 'College & Lectures',
    color: 'bg-[#D9822B]',
    badge: 'bg-[#FDF4E7] text-[#9A5814] border-[#F0DEC0]',
  },
  {
    email: 'alex@northstar.studio',
    label: 'Work & Team Meetings',
    color: 'bg-[#2B59C3]',
    badge: 'bg-[#EBF0FA] text-[#1E4193] border-[#D4DFEE]',
  },
  {
    email: 'alex.personal@gmail.com',
    label: 'Personal & Fitness',
    color: 'bg-[#E85D3F]',
    badge: 'bg-[#FCEEE9] text-[#B83B20] border-[#F3D2C9]',
  },
];

export const GoogleCalendarSync: React.FC = () => {
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-8 shadow-xl shadow-[#171412]/5 sm:p-12 lg:p-16">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Visual Sync Diagram */}
            <div className="order-2 lg:order-1 lg:col-span-6">
              <div className="rounded-2xl border border-[#E4DDD0] bg-[#FAF7F2] p-5 sm:p-6">
                <div className="space-y-3">
                  {ACCOUNTS.map((acc) => (
                    <div
                      key={acc.email}
                      className="flex items-center justify-between rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-4 py-3 shadow-2xs transition-transform duration-200 hover:translate-x-1"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`h-3 w-3 rounded-full ${acc.color}`} />
                        <div>
                          <p className="text-xs font-semibold text-[#171412] sm:text-sm">
                            {acc.label}
                          </p>
                          <p className="font-mono text-[11px] text-[#8C8275]">
                            {acc.email}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${acc.badge}`}
                      >
                        Synced
                      </span>
                    </div>
                  ))}
                </div>

                {/* Bidirectional Sync Connector */}
                <div className="my-4 flex items-center justify-center gap-2 text-xs font-medium text-[#2A6F5B]">
                  <div className="h-px flex-1 border-t border-dashed border-[#2A6F5B]/40" />
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE2D8] bg-[#FFFDF9] px-3 py-1 shadow-2xs">
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Real-time 2-Way Sync
                  </span>
                  <div className="h-px flex-1 border-t border-dashed border-[#2A6F5B]/40" />
                </div>

                {/* Unified Cadence Destination */}
                <div className="flex items-center justify-between rounded-xl bg-[#171412] px-4 py-3.5 text-[#FFFDF9] shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E85D3F] text-white shadow-sm">
                      <RefreshCw className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold">
                        Cadence Unified Timeline
                      </p>
                      <p className="text-[11px] text-[#B8AFA3]">
                        Updates appear everywhere in under 2 seconds
                      </p>
                    </div>
                  </div>
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7AD3B5] opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#7AD3B5]" />
                  </span>
                </div>
              </div>
            </div>

            {/* Text Content */}
            <div className="order-1 lg:order-2 lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE2D8] bg-[#E9F3EF] px-3.5 py-1 text-xs font-semibold text-[#1F5444]">
                <RefreshCw className="h-3.5 w-3.5" />
                Google Calendar Integration
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#171412] sm:text-4xl">
                Seamless synchronization with Google Calendar
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#635B52]">
                Already have years of events in Google Calendar? Connect your
                personal, work, and university accounts in one click. Any edit you make
                in Cadence reflects in Google Calendar instantly—and vice versa.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-[#171412]">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2A6F5B]" />
                  <span>
                    Supports multiple Google accounts simultaneously (.edu, Workspace,
                    Gmail)
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2A6F5B]" />
                  <span>
                    Automatic duplicate detection and smart color-coding by calendar
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Lock className="h-4 w-4 shrink-0 text-[#E85D3F]" />
                  <span>
                    Read/write OAuth permissions with privacy-first data handling
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
