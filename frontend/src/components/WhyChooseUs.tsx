import React from 'react';
import { Layers, Zap, ShieldCheck, Sparkles } from 'lucide-react';

const BENEFITS = [
  {
    number: '01',
    icon: Layers,
    title: 'Zero Context Switching',
    description:
      'Stop juggling separate apps for class timetables, work tasks, and personal reminders. See your entire day in one clear timeline.',
  },
  {
    number: '02',
    icon: Zap,
    title: 'Plan in Seconds, Not Hours',
    description:
      'Clean keyboard-first navigation and smart time-blocking help you structure your week effortlessly every Monday morning.',
  },
  {
    number: '03',
    icon: ShieldCheck,
    title: 'Protect Your Deep Focus',
    description:
      'Spot overloaded days before they happen and reserve dedicated focus blocks for studying, coding, or resting.',
  },
];

export const WhyChooseUs: React.FC = () => {
  return (
    <section
      id="about"
      className="border-y border-[#E4DDD0] bg-[#FFFDF9] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center rounded-full border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-1 font-mono text-xs font-medium text-[#635B52]">
              WHY CHOOSE CADENCE
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#171412] sm:text-4xl">
              Designed to bring calm to busy, multifaceted schedules
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#635B52]">
              Modern life isn&apos;t split into neat silos. Whether you&apos;re balancing
              university coursework with an internship, or leading projects while
              making time for family and fitness, Cadence adapts to how you actually
              live.
            </p>

            <div className="mt-8 space-y-4">
              {BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div
                    key={benefit.title}
                    className="group flex gap-4 rounded-2xl border border-transparent p-3 transition-colors hover:border-[#E4DDD0] hover:bg-[#FAF7F2]"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] text-[#E85D3F] shadow-2xs transition-colors group-hover:border-[#E85D3F]/40 group-hover:bg-[#FCEEE9]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#E85D3F]">
                          {benefit.number}
                        </span>
                        <h3 className="font-display text-base font-semibold text-[#171412]">
                          {benefit.title}
                        </h3>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[#635B52]">
                        {benefit.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Visual Illustration */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl border border-[#E4DDD0] bg-linear-to-br from-[#FAF7F2] via-[#FFFDF9] to-[#FDF3F0] p-6 shadow-xl shadow-[#171412]/5 sm:p-8">
              <div className="animate-float-slow mb-6 inline-flex items-center gap-2 rounded-full border border-[#F3D2C9] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#B83B20] shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#E85D3F]" />
                Daily Clarity Snapshot
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#8C8275]">
                      Before Cadence
                    </span>
                    <span className="rounded-full bg-[#FCEEE9] px-2.5 py-0.5 text-[11px] font-medium text-[#B83B20]">
                      Fragmented
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      'Sticky Notes',
                      '3 Separate Calendars',
                      'Missed Deadlines',
                      'Tab Overload',
                    ].map((item) => (
                      <span
                        key={item}
                        className="rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] px-2.5 py-1 text-xs text-[#635B52]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#CBE2D8] bg-[#FFFDF9] p-5 shadow-lg shadow-[#2A6F5B]/10">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2A6F5B]">
                      With Cadence
                    </span>
                    <span className="rounded-full bg-[#E9F3EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F5444]">
                      100% In Sync
                    </span>
                  </div>
                  <p className="mt-2.5 font-display text-lg font-bold text-[#171412]">
                    One unified workspace for work, classes &amp; life
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-xl border border-[#D4DFEE] bg-[#F3F6FC] p-3">
                      <div className="font-display text-lg font-bold text-[#2B59C3]">
                        4.5h
                      </div>
                      <div className="text-[11px] text-[#635B52]">Saved weekly</div>
                    </div>
                    <div className="rounded-xl border border-[#CBE2D8] bg-[#F1F8F5] p-3">
                      <div className="font-display text-lg font-bold text-[#2A6F5B]">
                        0
                      </div>
                      <div className="text-[11px] text-[#635B52]">Double bookings</div>
                    </div>
                    <div className="rounded-xl border border-[#F0DEC0] bg-[#FDF7EE] p-3">
                      <div className="font-display text-lg font-bold text-[#D9822B]">
                        2-Way
                      </div>
                      <div className="text-[11px] text-[#635B52]">Instant sync</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
