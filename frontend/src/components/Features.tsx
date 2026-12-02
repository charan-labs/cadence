import React from 'react';
import {
  CalendarDays,
  CheckSquare,
  BellRing,
  Clock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

export const Features: React.FC = () => {
  return (
    <section id="features" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-[#E4DDD0] bg-[#FFFDF9] px-3.5 py-1 font-mono text-xs font-medium text-[#E85D3F]">
            FEATURES
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#171412] sm:text-4xl">
            Everything you need to own your time
          </h2>
          <p className="mt-4 text-base text-[#635B52] sm:text-lg">
            Purpose-built tools that keep lectures, team standups, deep-work tasks,
            and weekend plans effortlessly organized.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-6">
          {/* 1. Event Management (Featured Obsidian Card) */}
          <div className="group relative overflow-hidden rounded-3xl border border-[#2C2622] bg-[#171412] p-7 text-[#FFFDF9] shadow-xl shadow-[#171412]/10 transition-all duration-300 hover:-translate-y-1 md:col-span-3">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E85D3F] text-[#FFFDF9]">
                <CalendarDays className="h-5 w-5" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2A6F5B]/40 bg-[#2A6F5B]/20 px-2.5 py-1 text-[11px] font-medium text-[#7AD3B5]">
                <ShieldCheck className="h-3 w-3" />
                Conflict-free
              </span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold text-[#FFFDF9]">
              Event Management
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#B8AFA3]">
              Color-code work sprints, college lectures, club meetings, and personal
              events in one unified view with instant conflict detection.
            </p>
            {/* Mini UI illustration */}
            <div className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="flex items-center justify-between rounded-xl border-l-2 border-l-[#D9822B] bg-white/10 px-3 py-2.5">
                <span className="text-xs font-semibold text-[#FFFDF9]">
                  CS 301: Algorithms Lecture
                </span>
                <span className="rounded bg-[#D9822B]/20 px-2 py-0.5 font-mono text-[10px] font-medium text-[#F5BD6E]">
                  09:00 AM
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border-l-2 border-l-[#2B59C3] bg-white/10 px-3 py-2.5">
                <span className="text-xs font-semibold text-[#FFFDF9]">
                  Product Design Sync
                </span>
                <span className="rounded bg-[#2B59C3]/30 px-2 py-0.5 font-mono text-[10px] font-medium text-[#9AB8FF]">
                  11:00 AM
                </span>
              </div>
            </div>
          </div>

          {/* 2. Task Organization (Warm Paper Card) */}
          <div className="group relative overflow-hidden rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#CFC5B4] hover:shadow-xl hover:shadow-[#171412]/5 md:col-span-3">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF0FA] text-[#2B59C3] transition-colors group-hover:bg-[#2B59C3] group-hover:text-white">
                <CheckSquare className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-medium text-[#8C8275]">
                2 of 3 completed
              </span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold text-[#171412]">
              Task Organization
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#635B52]">
              Keep assignments, work deliverables, and daily errands right beside your
              calendar so every to-do has a realistic time slot.
            </p>
            {/* Mini UI illustration */}
            <div className="mt-6 space-y-2 rounded-2xl border border-[#EFE9DE] bg-[#FAF7F2] p-3.5">
              <div className="flex items-center justify-between rounded-xl bg-[#FFFDF9] px-3 py-2.5 shadow-2xs">
                <span className="flex items-center gap-2 text-xs text-[#8C8275] line-through">
                  <span className="flex h-4 w-4 items-center justify-center rounded bg-[#2A6F5B] text-[10px] text-white">
                    ✓
                  </span>
                  Finalize Q4 roadmap slides
                </span>
                <span className="rounded bg-[#E9F3EF] px-2 py-0.5 font-mono text-[10px] font-medium text-[#1F5444]">
                  Done
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#FFFDF9] px-3 py-2.5 shadow-2xs">
                <span className="flex items-center gap-2 text-xs font-medium text-[#171412]">
                  <span className="h-4 w-4 rounded border border-[#CFC5B4]" />
                  Submit Lab Report Draft
                </span>
                <span className="rounded bg-[#FDF4E7] px-2 py-0.5 font-mono text-[10px] font-medium text-[#9A5814]">
                  Today, 5:00 PM
                </span>
              </div>
            </div>
          </div>

          {/* 3. Smart Reminders */}
          <div className="group rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#CFC5B4] hover:shadow-xl hover:shadow-[#171412]/5 md:col-span-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDF4E7] text-[#D9822B] transition-colors group-hover:bg-[#D9822B] group-hover:text-white">
              <BellRing className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-[#171412]">
              Smart Reminders
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#635B52]">
              Receive gentle, timely nudges before exams, client calls, and project
              deadlines—never too early, never too late.
            </p>
            <div className="mt-5 rounded-2xl border border-[#F0DEC0] bg-[#FDF7EE] p-3 text-xs text-[#6B3D0E]">
              <div className="flex items-center justify-between font-semibold">
                <span>Thesis Review in 15m</span>
                <span className="font-mono text-[10px] text-[#9A5814]">Room 302</span>
              </div>
              <div className="mt-2 flex gap-2 text-[10px] font-medium">
                <span className="rounded-md bg-[#FFFDF9] px-2 py-1 text-[#9A5814] shadow-2xs">
                  Snooze 5m
                </span>
                <span className="rounded-md bg-[#D9822B] px-2 py-1 text-white">
                  Dismiss
                </span>
              </div>
            </div>
          </div>

          {/* 4. Effortless Scheduling */}
          <div className="group rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#CFC5B4] hover:shadow-xl hover:shadow-[#171412]/5 md:col-span-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCEEE9] text-[#E85D3F] transition-colors group-hover:bg-[#E85D3F] group-hover:text-white">
              <Clock className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-[#171412]">
              Effortless Scheduling
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#635B52]">
              Find open focus blocks automatically and share your availability for
              study groups or team meetings with one click.
            </p>
            <div className="mt-5 rounded-2xl border border-[#EFE9DE] bg-[#FAF7F2] p-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C8275]">
                Suggested Slots · 30 min
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-lg border border-[#F3D2C9] bg-[#FCEEE9] px-2.5 py-1 font-mono text-[11px] font-medium text-[#B83B20]">
                  Tue 2:00 PM
                </span>
                <span className="rounded-lg border border-[#F3D2C9] bg-[#FCEEE9] px-2.5 py-1 font-mono text-[11px] font-medium text-[#B83B20]">
                  Thu 1:30 PM
                </span>
              </div>
            </div>
          </div>

          {/* 5. Google Calendar Integration (Sage Accent Card) */}
          <div className="group rounded-3xl border border-[#CBE2D8] bg-[#F1F8F5] p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#2A6F5B]/50 hover:shadow-xl hover:shadow-[#2A6F5B]/10 md:col-span-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2A6F5B] text-white">
              <RefreshCw className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-[#171412]">
              Google Calendar Sync
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#456358]">
              Connect personal, work, and university Google accounts with instant
              two-way sync and zero duplicate clutter.
            </p>
            <div className="mt-5 flex items-center justify-between rounded-2xl border border-[#CBE2D8] bg-[#FFFDF9] px-3.5 py-3 text-xs">
              <div>
                <p className="font-semibold text-[#171412]">3 accounts linked</p>
                <p className="text-[10px] text-[#635B52]">Work · College · Gmail</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F3EF] px-2.5 py-1 text-[11px] font-semibold text-[#1F5444]">
                <span className="h-2 w-2 rounded-full bg-[#2A6F5B]" />
                Live
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
