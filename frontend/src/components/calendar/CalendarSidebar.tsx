import React, { useState } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Check,
  CheckSquare,
  Lock,
} from 'lucide-react';
import type {
  CalendarSource,
  DashboardEventCategory,
} from '../../types/dashboard';
import { formatYMD, getMonthGridDays } from '../../utils/calendarUtils';

interface CalendarSidebarProps {
  selectedDate: Date;
  todayYMD: string;
  weekStartsOn: 0 | 1;
  calendars: CalendarSource[];
  eventDates: Set<string>;
  canCreate: boolean;
  showTasksPanel: boolean;
  isDark: boolean;
  onSelectDate: (date: Date) => void;
  onOpenCreate: () => void;
  onCreateCalendar: (payload: {
    name: string;
    category: DashboardEventCategory;
    color: string;
    groupType: 'my' | 'other';
  }) => Promise<void>;
  onDeleteCalendar: (id: string) => Promise<void>;
  onToggleCalendar: (id: string) => void;
  onChangeCalendarColor: (id: string, color: string) => void;
  onOpenShareCalendar: (cal: CalendarSource) => void;
  onToggleTasksPanel: () => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const CalendarSidebar: React.FC<CalendarSidebarProps> = ({
  selectedDate,
  todayYMD,
  weekStartsOn,
  calendars,
  eventDates,
  canCreate,
  showTasksPanel,
  isDark,
  onSelectDate,
  onOpenCreate,
  onToggleCalendar,
  onToggleTasksPanel,
}) => {
  const [miniMonth, setMiniMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );
  const [deptOpen, setDeptOpen] = useState(true);
  const [otherOpen, setOtherOpen] = useState(true);

  const miniDays = getMonthGridDays(
    miniMonth.getFullYear(),
    miniMonth.getMonth(),
    weekStartsOn
  );
  const selectedYMD = formatYMD(selectedDate);

  const cardSurface = isDark
    ? 'border-white/10 bg-[#1F1C19] text-[#FFFDF9]'
    : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]';

  const dayHeaders =
    weekStartsOn === 1
      ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
      : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <aside className="w-full shrink-0 space-y-4 lg:w-64">
      <div className="flex items-center gap-2">
        {canCreate && (
          <button
            type="button"
            onClick={onOpenCreate}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-md transition-all hover:-translate-y-0.5 hover:border-[#E85D3F]/50 ${cardSurface}`}
          >
            <Plus className="h-5 w-5 text-[#E85D3F]" />
            Create
          </button>
        )}
        <button
          type="button"
          onClick={onToggleTasksPanel}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border px-3.5 py-3 text-xs font-semibold transition-colors ${
            showTasksPanel
              ? 'border-[#171412] bg-[#171412] text-[#FFFDF9]'
              : cardSurface
          }`}
          title="Toggle Tasks Panel"
        >
          <CheckSquare className="h-4 w-4 text-[#2A6F5B]" />
          Tasks
        </button>
      </div>

      {/* Mini Month Calendar */}
      <div className={`rounded-2xl border p-4 shadow-2xs ${cardSurface}`}>
        <div className="flex items-center justify-between">
          <span className="font-display text-xs font-bold">
            {MONTH_NAMES[miniMonth.getMonth()]} {miniMonth.getFullYear()}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() =>
                setMiniMonth(
                  new Date(miniMonth.getFullYear(), miniMonth.getMonth() - 1, 1)
                )
              }
              className="rounded-lg p-1 text-[#8C8275] hover:text-[#E85D3F]"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setMiniMonth(
                  new Date(miniMonth.getFullYear(), miniMonth.getMonth() + 1, 1)
                )
              }
              className="rounded-lg p-1 text-[#8C8275] hover:text-[#E85D3F]"
              aria-label="Next month"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-y-1 text-center font-mono text-[10px]">
          {dayHeaders.map((d, idx) => (
            <span key={idx} className="py-1 font-semibold text-[#8C8275]">
              {d}
            </span>
          ))}
          {miniDays.map((day, idx) => {
            const ymd = formatYMD(day);
            const inMonth = day.getMonth() === miniMonth.getMonth();
            const isToday = ymd === todayYMD;
            const isSelected = ymd === selectedYMD;
            const hasEvent = eventDates.has(ymd);

            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectDate(day)}
                className={`relative mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] transition-colors ${
                  isToday
                    ? 'bg-[#E85D3F] font-bold text-white'
                    : isSelected
                    ? 'bg-[#2B59C3] font-semibold text-white'
                    : inMonth
                    ? 'hover:bg-[#E85D3F]/15'
                    : 'opacity-35 hover:opacity-70'
                }`}
              >
                {day.getDate()}
                {hasEvent && (
                  <span
                    className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                      isToday || isSelected ? 'bg-white' : 'bg-[#2B59C3]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Department Calendars — Separated into Own Department vs Other Departments (View Only) */}
      {(() => {
        const deptCals = calendars.filter((c) => c.groupType === 'department');
        if (deptCals.length === 0) return null;
        const ownDeptCals = deptCals.filter(
          (c) => c.permissionLevel !== 'view_only'
        );
        const otherDeptCals = deptCals.filter(
          (c) => c.permissionLevel === 'view_only'
        );

        const renderDeptRow = (cal: CalendarSource) => {
          const isViewOnly = cal.permissionLevel === 'view_only';
          return (
            <div
              key={cal.id}
              className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-xs hover:bg-[#E85D3F]/5"
            >
              <button
                type="button"
                onClick={() => onToggleCalendar(cal.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded border text-white transition-colors"
                  style={{
                    backgroundColor: cal.isVisible ? cal.color : 'transparent',
                    borderColor: cal.color,
                  }}
                >
                  {cal.isVisible && <Check className="h-3 w-3" />}
                </span>
                <span className="truncate font-medium">{cal.name}</span>
              </button>
              {isViewOnly ? (
                <span
                  title="View-only access"
                  className="shrink-0 text-[#8C8275]"
                >
                  <Lock className="h-3 w-3" />
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-[#FCEEE9] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#B83B20]">
                  {cal.permissionLevel === 'submit' ? 'Submit' : 'Edit'}
                </span>
              )}
            </div>
          );
        };

        return (
          <>
            {ownDeptCals.length > 0 && (
              <div className={`rounded-2xl border p-4 shadow-2xs ${cardSurface}`}>
                <button
                  type="button"
                  onClick={() => setDeptOpen((p) => !p)}
                  className="flex w-full items-center justify-between text-left text-xs font-bold"
                >
                  <span>
                    {otherDeptCals.length === 0
                      ? 'All Departments'
                      : 'My Department'}
                  </span>
                  {deptOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-[#8C8275]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[#8C8275]" />
                  )}
                </button>
                {deptOpen && (
                  <div className="mt-2.5 space-y-1.5">
                    {ownDeptCals.map(renderDeptRow)}
                  </div>
                )}
              </div>
            )}

            {otherDeptCals.length > 0 && (
              <div className={`rounded-2xl border p-4 shadow-2xs ${cardSurface}`}>
                <button
                  type="button"
                  onClick={() => setOtherOpen((p) => !p)}
                  className="flex w-full items-center justify-between text-left text-xs font-bold"
                >
                  <span className="flex items-center gap-1.5">
                    <span>Other Departments</span>
                    <span className="rounded-full border border-current/15 px-1.5 py-0.5 font-mono text-[9px] font-normal text-[#8C8275]">
                      View Only
                    </span>
                  </span>
                  {otherOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-[#8C8275]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[#8C8275]" />
                  )}
                </button>
                {otherOpen && (
                  <div className="mt-2.5 space-y-1.5">
                    {otherDeptCals.map(renderDeptRow)}
                  </div>
                )}
              </div>
            )}
          </>
        );
      })()}
    </aside>
  );
};
