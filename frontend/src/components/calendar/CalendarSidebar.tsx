import React, { useState } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  MoreVertical,
  Check,
  Share2,
  CheckSquare,
} from 'lucide-react';
import type { CalendarSource } from '../../types/dashboard';
import {
  CALENDAR_COLOR_SWATCHES,
  formatYMD,
  getMonthGridDays,
} from '../../utils/calendarUtils';

interface CalendarSidebarProps {
  selectedDate: Date;
  todayYMD: string;
  weekStartsOn: 0 | 1;
  calendars: CalendarSource[];
  canCreate: boolean;
  showTasksPanel: boolean;
  isDark: boolean;
  onSelectDate: (date: Date) => void;
  onOpenCreate: () => void;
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
  canCreate,
  showTasksPanel,
  isDark,
  onSelectDate,
  onOpenCreate,
  onToggleCalendar,
  onChangeCalendarColor,
  onOpenShareCalendar,
  onToggleTasksPanel,
}) => {
  const [miniMonth, setMiniMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );
  const [myOpen, setMyOpen] = useState(true);
  const [otherOpen, setOtherOpen] = useState(true);
  const [sharedOpen, setSharedOpen] = useState(true);
  const [colorPickerId, setColorPickerId] = useState<string | null>(null);

  const miniDays = getMonthGridDays(
    miniMonth.getFullYear(),
    miniMonth.getMonth(),
    weekStartsOn
  );
  const selectedYMD = formatYMD(selectedDate);

  const myCalendars = calendars.filter((c) => c.groupType === 'my');
  const otherCalendars = calendars.filter((c) => c.groupType === 'other');
  const sharedCalendars = calendars.filter((c) => c.groupType === 'shared');

  const cardSurface = isDark
    ? 'border-white/10 bg-[#1F1C19] text-[#FFFDF9]'
    : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]';

  const dayHeaders =
    weekStartsOn === 1
      ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
      : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const renderCalendarItem = (cal: CalendarSource) => {
    const pickerOpen = colorPickerId === cal.id;
    const canShare =
      cal.permissionLevel === 'owner' ||
      cal.permissionLevel === 'manage_sharing';

    return (
      <div
        key={cal.id}
        className="group relative flex items-center justify-between py-1"
      >
        <button
          type="button"
          onClick={() => onToggleCalendar(cal.id)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-xs font-medium hover:opacity-80"
        >
          <span
            className="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors"
            style={{
              backgroundColor: cal.isVisible ? cal.color : 'transparent',
              borderColor: cal.color,
            }}
          >
            {cal.isVisible && <Check className="h-3 w-3 text-white" />}
          </span>
          <span className="truncate">{cal.name}</span>
        </button>

        <div className="flex items-center gap-0.5">
          {canShare && (
            <button
              type="button"
              onClick={() => onOpenShareCalendar(cal)}
              className="rounded p-1 text-[#8C8275] opacity-0 transition-opacity hover:bg-[#E85D3F]/15 hover:text-[#E85D3F] group-hover:opacity-100"
              aria-label={`Share ${cal.name}`}
              title="Share calendar"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setColorPickerId((prev) => (prev === cal.id ? null : cal.id))
            }
            className="rounded p-1 text-[#8C8275] hover:bg-black/5 hover:text-[#E85D3F]"
            aria-label={`Customize ${cal.name} color`}
          >
            <MoreVertical className="h-3.5 w-3.5" />
          </button>
        </div>

        {pickerOpen && (
          <div className="absolute right-0 top-8 z-30 w-44 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] p-3 text-[#171412] shadow-xl">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#635B52]">
              Calendar Color
            </p>
            <div className="grid grid-cols-5 gap-2">
              {CALENDAR_COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    onChangeCalendarColor(cal.id, swatch);
                    setColorPickerId(null);
                  }}
                  className="flex h-5 w-5 items-center justify-center rounded-full transition-transform hover:scale-110"
                  style={{ backgroundColor: swatch }}
                  aria-label={`Set color ${swatch}`}
                >
                  {cal.color === swatch && (
                    <Check className="h-3 w-3 text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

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

            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectDate(day)}
                className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[11px] transition-colors ${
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
              </button>
            );
          })}
        </div>
      </div>

      {/* Calendars List */}
      <div className={`rounded-2xl border p-4 shadow-2xs ${cardSurface}`}>
        <button
          type="button"
          onClick={() => setMyOpen((p) => !p)}
          className="flex w-full items-center justify-between text-xs font-bold"
        >
          <span>My calendars</span>
          {myOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-[#8C8275]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[#8C8275]" />
          )}
        </button>
        {myOpen && (
          <div className="mt-2.5 space-y-1">
            {myCalendars.map(renderCalendarItem)}
          </div>
        )}

        <div className="my-3.5 border-t border-current/10" />

        <button
          type="button"
          onClick={() => setOtherOpen((p) => !p)}
          className="flex w-full items-center justify-between text-xs font-bold"
        >
          <span>Other calendars</span>
          {otherOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-[#8C8275]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[#8C8275]" />
          )}
        </button>
        {otherOpen && (
          <div className="mt-2.5 space-y-1">
            {otherCalendars.map(renderCalendarItem)}
          </div>
        )}

        {sharedCalendars.length > 0 && (
          <>
            <div className="my-3.5 border-t border-current/10" />
            <button
              type="button"
              onClick={() => setSharedOpen((p) => !p)}
              className="flex w-full items-center justify-between text-xs font-bold"
            >
              <span>Shared with me</span>
              {sharedOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#8C8275]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#8C8275]" />
              )}
            </button>
            {sharedOpen && (
              <div className="mt-2.5 space-y-1">
                {sharedCalendars.map(renderCalendarItem)}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
