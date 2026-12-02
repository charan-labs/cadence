import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  Clock,
  MapPin,
  RefreshCw,
  Bell,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  CATEGORY_STYLES,
  SAMPLE_EVENTS,
  SAMPLE_TASKS,
  type EventCategory,
} from '../data/landingData';

const DAYS: Array<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri'> = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
];

const DAY_DATES: Record<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri', string> = {
  Mon: '7',
  Tue: '8',
  Wed: '9',
  Thu: '10',
  Fri: '11',
};

const LEFT_ACCENT: Record<EventCategory, string> = {
  work: 'border-l-[#2B59C3]',
  college: 'border-l-[#D9822B]',
  meetings: 'border-l-[#2A6F5B]',
  personal: 'border-l-[#E85D3F]',
};

export const CalendarPreview: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<'all' | EventCategory>('all');
  const [viewMode, setViewMode] = useState<'week' | 'agenda'>('week');

  const filteredEvents =
    activeFilter === 'all'
      ? SAMPLE_EVENTS
      : SAMPLE_EVENTS.filter((event) => event.category === activeFilter);

  const filteredTasks =
    activeFilter === 'all'
      ? SAMPLE_TASKS
      : SAMPLE_TASKS.filter((task) => task.category === activeFilter);

  return (
    <section className="relative pb-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section caption & filter bar */}
        <div className="mb-5 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-wider text-[#635B52]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2A6F5B] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2A6F5B]" />
            </span>
            Interactive Preview — Week of Dec 7, 2026
          </div>

          {/* Category highlight filter pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#E4DDD0] bg-[#FFFDF9] p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                activeFilter === 'all'
                  ? 'bg-[#171412] text-[#FFFDF9] shadow-xs'
                  : 'text-[#635B52] hover:text-[#171412]'
              }`}
            >
              All Schedules
            </button>
            {(Object.keys(CATEGORY_STYLES) as EventCategory[]).map((cat) => {
              const style = CATEGORY_STYLES[cat];
              const isSelected = activeFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveFilter(cat)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    isSelected
                      ? 'bg-[#171412] text-[#FFFDF9] shadow-xs'
                      : 'text-[#635B52] hover:bg-[#F2EDE4] hover:text-[#171412]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                  {style.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mockup Window with warm ambient halo */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-2 -z-10 rounded-3xl bg-linear-to-r from-[#E85D3F]/12 via-[#D9822B]/10 to-[#2A6F5B]/12 blur-2xl"
          />

          <div className="overflow-hidden rounded-2xl border border-[#DFD7C8] bg-[#FFFDF9] shadow-2xl shadow-[#171412]/10">
            {/* Window Chrome */}
            <div className="flex items-center justify-between border-b border-[#E4DDD0] bg-[#F4EFE6] px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-[#E85D3F]/85" />
                <span className="h-3 w-3 rounded-full bg-[#D9822B]/85" />
                <span className="h-3 w-3 rounded-full bg-[#2A6F5B]/85" />
                <span className="ml-3 hidden rounded-md border border-[#E4DDD0] bg-[#FFFDF9] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#635B52] sm:inline">
                  cadence.app/planner
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="hidden items-center gap-1.5 rounded-full border border-[#F3D2C9] bg-[#FCEEE9] px-2.5 py-1 text-[11px] font-medium text-[#B83B20] sm:inline-flex">
                  <Sparkles className="h-3 w-3" />
                  14h focus protected
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE2D8] bg-[#E9F3EF] px-2.5 py-1 text-[11px] font-medium text-[#1F5444]">
                  <RefreshCw className="h-3 w-3" />
                  Google Calendar Synced
                </div>
              </div>
            </div>

            {/* Mockup Body */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Sidebar */}
              <aside className="hidden border-r border-[#E4DDD0] bg-[#FAF7F2] p-5 lg:col-span-3 lg:block">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-[#171412]">
                    December 2026
                  </span>
                  <div className="flex items-center gap-1 text-[#8C8275]">
                    <ChevronLeft className="h-4 w-4" />
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>

                {/* Mini Calendar Grid */}
                <div className="mt-4 grid grid-cols-7 gap-y-2 text-center font-mono text-[11px]">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <span key={i} className="font-medium text-[#8C8275]">
                      {d}
                    </span>
                  ))}
                  {[
                    29, 30, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
                    16, 17, 18, 19,
                  ].map((dayNum, idx) => {
                    const isCurrentWeek = dayNum >= 7 && dayNum <= 11 && idx > 5;
                    const isToday = dayNum === 9;
                    return (
                      <span
                        key={idx}
                        className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                          isToday
                            ? 'bg-[#E85D3F] font-semibold text-[#FFFDF9] shadow-xs shadow-[#E85D3F]/30'
                            : isCurrentWeek
                            ? 'bg-[#FCEEE9] font-medium text-[#B83B20]'
                            : idx < 2
                            ? 'text-[#C5BDB0]'
                            : 'text-[#635B52]'
                        }`}
                      >
                        {dayNum}
                      </span>
                    );
                  })}
                </div>

                {/* Connected Spaces */}
                <div className="mt-7">
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8C8275]">
                    Connected Spaces
                  </h4>
                  <ul className="mt-3 space-y-2.5">
                    {(Object.keys(CATEGORY_STYLES) as EventCategory[]).map(
                      (cat) => {
                        const style = CATEGORY_STYLES[cat];
                        return (
                          <li
                            key={cat}
                            className="flex items-center justify-between text-xs text-[#171412]"
                          >
                            <span className="flex items-center gap-2.5">
                              <span
                                className={`h-2.5 w-2.5 rounded-sm ${style.dot}`}
                              />
                              <span className="font-medium">{style.label}</span>
                            </span>
                            <span className="rounded-md bg-[#EFE9DE] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#635B52]">
                              {
                                SAMPLE_EVENTS.filter((e) => e.category === cat)
                                  .length
                              }
                            </span>
                          </li>
                        );
                      }
                    )}
                  </ul>
                </div>

                {/* Upcoming Reminder Card */}
                <div className="mt-7 rounded-xl border border-[#F0DEC0] bg-[#FDF7EE] p-3.5 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#9A5814]">
                    <Bell className="h-3.5 w-3.5 text-[#D9822B]" />
                    Next Up in 15m
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#171412]">
                    HCI Research Lab
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#635B52]">
                    Innovation Wing · 09:30 AM
                  </p>
                </div>
              </aside>

              {/* Main Schedule Area */}
              <div className="p-4 sm:p-6 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-[#EFE9DE] pb-4">
                  <div className="flex items-center gap-2.5">
                    <CalendarIcon className="h-4 w-4 text-[#E85D3F]" />
                    <h3 className="font-display text-sm font-semibold text-[#171412] sm:text-base">
                      {viewMode === 'week' ? 'Weekly Schedule' : 'Upcoming Agenda'}
                    </h3>
                  </div>

                  {/* Static View Switcher */}
                  <div className="flex items-center gap-1 rounded-lg bg-[#F2EDE4] p-1 text-xs font-medium text-[#635B52]">
                    <button
                      type="button"
                      onClick={() => setViewMode('week')}
                      className={`rounded-md px-2.5 py-1 transition-all ${
                        viewMode === 'week'
                          ? 'bg-[#FFFDF9] text-[#171412] shadow-2xs'
                          : 'hover:text-[#171412]'
                      }`}
                    >
                      Week
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('agenda')}
                      className={`rounded-md px-2.5 py-1 transition-all ${
                        viewMode === 'agenda'
                          ? 'bg-[#FFFDF9] text-[#171412] shadow-2xs'
                          : 'hover:text-[#171412]'
                      }`}
                    >
                      Agenda
                    </button>
                  </div>
                </div>

                {viewMode === 'week' ? (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-5">
                    {DAYS.map((day) => {
                      const dayEvents = filteredEvents.filter(
                        (e) => e.day === day
                      );
                      const isToday = day === 'Wed';
                      return (
                        <div
                          key={day}
                          className={`relative rounded-xl border p-2.5 transition-colors ${
                            isToday
                              ? 'border-[#E85D3F]/35 bg-[#FDF3F0]/50'
                              : 'border-[#EFE9DE] bg-[#FAF7F2]/60'
                          }`}
                        >
                          <div className="mb-2.5 flex items-center justify-between sm:flex-col sm:items-start sm:gap-0.5">
                            <span
                              className={`font-mono text-[11px] font-semibold uppercase tracking-wide ${
                                isToday ? 'text-[#E85D3F]' : 'text-[#8C8275]'
                              }`}
                            >
                              {day}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                                  isToday
                                    ? 'bg-[#E85D3F] text-[#FFFDF9] shadow-xs shadow-[#E85D3F]/30'
                                    : 'text-[#171412]'
                                }`}
                              >
                                {DAY_DATES[day]}
                              </span>
                              {isToday && (
                                <span className="rounded bg-[#FCEEE9] px-1.5 py-0.5 text-[9px] font-semibold text-[#B83B20] sm:hidden">
                                  Today
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Current time indicator on Today */}
                          {isToday && (
                            <div className="mb-2 flex items-center gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#E85D3F]" />
                              <span className="h-px flex-1 bg-[#E85D3F]/80" />
                            </div>
                          )}

                          <div className="space-y-2">
                            {dayEvents.length === 0 ? (
                              <div className="rounded-lg border border-dashed border-[#DFD7C8] py-5 text-center text-[11px] text-[#8C8275]">
                                Free block
                              </div>
                            ) : (
                              dayEvents.map((event) => {
                                const style = CATEGORY_STYLES[event.category];
                                return (
                                  <div
                                    key={event.id}
                                    className={`group rounded-lg border border-l-[3px] p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${style.cardBg} ${style.cardBorder} ${LEFT_ACCENT[event.category]}`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-mono text-[10px] font-medium text-[#635B52]">
                                        {event.duration}
                                      </span>
                                      {event.syncedFromGoogle && (
                                        <span className="rounded bg-[#FFFDF9]/90 px-1 py-0.5 font-mono text-[9px] font-semibold text-[#635B52]">
                                          G-Cal
                                        </span>
                                      )}
                                    </div>
                                    <p className="mt-1 text-xs font-semibold leading-snug text-[#171412]">
                                      {event.title}
                                    </p>
                                    <div className="mt-1.5 flex items-center gap-1 font-mono text-[10px] text-[#635B52]">
                                      <Clock className="h-2.5 w-2.5 shrink-0" />
                                      <span>{event.time}</span>
                                    </div>
                                    {event.location && (
                                      <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[#8C8275]">
                                        <MapPin className="h-2.5 w-2.5 shrink-0" />
                                        <span className="truncate">
                                          {event.location}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {filteredEvents.slice(0, 6).map((event) => {
                      const style = CATEGORY_STYLES[event.category];
                      return (
                        <div
                          key={event.id}
                          className={`flex items-center justify-between rounded-xl border border-[#EFE9DE] border-l-[3px] bg-[#FFFDF9] px-4 py-3 shadow-2xs transition-all hover:border-[#DFD7C8] ${LEFT_ACCENT[event.category]}`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${style.badgeBg} ${style.badgeText}`}
                              >
                                {style.label}
                              </span>
                              <span className="font-mono text-[11px] font-medium text-[#8C8275]">
                                {event.day}, Dec {DAY_DATES[event.day]}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-sm font-semibold text-[#171412]">
                              {event.title}
                            </p>
                          </div>
                          <div className="ml-4 shrink-0 text-right">
                            <p className="font-mono text-xs font-semibold text-[#171412]">
                              {event.time}
                            </p>
                            <p className="text-[11px] text-[#8C8275]">
                              {event.location ?? event.duration}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Panel: Tasks & Deadlines */}
              <aside className="border-t border-[#E4DDD0] bg-[#FAF7F2] p-5 lg:col-span-3 lg:border-l lg:border-t-0">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-semibold text-[#171412]">
                    Tasks &amp; Deadlines
                  </h4>
                  <span className="rounded-full bg-[#EFE9DE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#635B52]">
                    {filteredTasks.length}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {filteredTasks.map((task) => {
                    const style = CATEGORY_STYLES[task.category];
                    return (
                      <div
                        key={task.id}
                        className="rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] p-3 shadow-2xs transition-all hover:border-[#CFC5B4]"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              task.completed
                                ? 'border-[#2A6F5B] bg-[#2A6F5B] text-[#FFFDF9]'
                                : 'border-[#CFC5B4] bg-[#FFFDF9]'
                            }`}
                          >
                            {task.completed && <Check className="h-2.5 w-2.5" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-medium leading-snug ${
                                task.completed
                                  ? 'text-[#8C8275] line-through'
                                  : 'text-[#171412]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${style.badgeBg} ${style.badgeText}`}
                              >
                                {style.label}
                              </span>
                              <span className="font-mono text-[10px] text-[#8C8275]">
                                {task.due}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Focus Progress */}
                <div className="mt-6 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] p-3.5 shadow-2xs">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#171412]">
                      Weekly Balance
                    </span>
                    <span className="font-semibold text-[#2A6F5B]">
                      On Track
                    </span>
                  </div>
                  <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-[#EFE9DE]">
                    <div className="w-[35%] bg-[#2B59C3]" />
                    <div className="w-[30%] bg-[#D9822B]" />
                    <div className="w-[20%] bg-[#2A6F5B]" />
                    <div className="w-[15%] bg-[#E85D3F]" />
                  </div>
                  <p className="mt-2 text-[11px] text-[#635B52]">
                    Work, college, meetings &amp; personal time balanced
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
