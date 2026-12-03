import React, { useState } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  MoreVertical,
  Check,
} from 'lucide-react';
import type { CalendarSource, DashboardEventCategory } from '../../types/dashboard';
import {
  CALENDAR_COLOR_SWATCHES,
  formatYMD,
  getMonthGridDays,
} from '../../utils/calendarUtils';

interface CalendarSidebarProps {
  selectedDate: Date;
  todayYMD: string;
  calendars: CalendarSource[];
  canCreate: boolean;
  onSelectDate: (date: Date) => void;
  onOpenCreate: () => void;
  onToggleCalendar: (id: DashboardEventCategory) => void;
  onChangeCalendarColor: (id: DashboardEventCategory, color: string) => void;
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
  calendars,
  canCreate,
  onSelectDate,
  onOpenCreate,
  onToggleCalendar,
  onChangeCalendarColor,
}) => {
  const [miniMonth, setMiniMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );
  const [myOpen, setMyOpen] = useState(true);
  const [otherOpen, setOtherOpen] = useState(true);
  const [colorPickerId, setColorPickerId] =
    useState<DashboardEventCategory | null>(null);

  const miniDays = getMonthGridDays(
    miniMonth.getFullYear(),
    miniMonth.getMonth()
  );
  const selectedYMD = formatYMD(selectedDate);

  const myCalendars = calendars.filter((c) => c.group === 'my');
  const otherCalendars = calendars.filter((c) => c.group === 'other');

  const renderCalendarItem = (cal: CalendarSource) => {
    const pickerOpen = colorPickerId === cal.id;
    return (
      <div key={cal.id} className="relative flex items-center justify-between py-1">
        <button
          type="button"
          onClick={() => onToggleCalendar(cal.id)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-xs font-medium text-[#171412] hover:opacity-80"
        >
          <span
            className="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors"
            style={{
              backgroundColor: cal.visible ? cal.color : 'transparent',
              borderColor: cal.color,
            }}
          >
            {cal.visible && <Check className="h-3 w-3 text-white" />}
          </span>
          <span className="truncate">{cal.label}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setColorPickerId((prev) => (prev === cal.id ? null : cal.id))
          }
          className="rounded p-1 text-[#8C8275] hover:bg-[#F2EDE4] hover:text-[#171412]"
          aria-label={`Customize ${cal.label} color`}
        >
          <MoreVertical className="h-3.5 w-3.5" />
        </button>

        {pickerOpen && (
          <div className="absolute right-0 top-8 z-30 w-44 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] p-3 shadow-xl">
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
    <aside className="w-full shrink-0 space-y-6 lg:w-64">
      {/* + Create Button */}
      {canCreate && (
        <button
          type="button"
          onClick={onOpenCreate}
          className="inline-flex items-center gap-2.5 rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] px-5 py-3 text-sm font-semibold text-[#171412] shadow-md shadow-[#171412]/5 transition-all hover:-translate-y-0.5 hover:border-[#E85D3F]/40 hover:shadow-lg"
        >
          <Plus className="h-5 w-5 text-[#E85D3F]" />
          Create
        </button>
      )}

      {/* Mini Month Calendar */}
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="font-display text-xs font-bold text-[#171412]">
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
              className="rounded-lg p-1 text-[#635B52] hover:bg-[#F2EDE4] hover:text-[#171412]"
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
              className="rounded-lg p-1 text-[#635B52] hover:bg-[#F2EDE4] hover:text-[#171412]"
              aria-label="Next month"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-y-1 text-center font-mono text-[10px]">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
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
                    ? 'bg-[#171412] font-semibold text-white'
                    : inMonth
                    ? 'text-[#171412] hover:bg-[#F2EDE4]'
                    : 'text-[#C5BDB0] hover:bg-[#F2EDE4]/60'
                }`}
              >
                {day.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {/* My Calendars */}
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-4 shadow-2xs">
        <button
          type="button"
          onClick={() => setMyOpen((p) => !p)}
          className="flex w-full items-center justify-between text-xs font-bold text-[#171412]"
        >
          <span>My calendars</span>
          {myOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-[#8C8275]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[#8C8275]" />
          )}
        </button>
        {myOpen && (
          <div className="mt-2.5 space-y-1">{myCalendars.map(renderCalendarItem)}</div>
        )}

        <div className="my-3.5 border-t border-[#EFE9DE]" />

        <button
          type="button"
          onClick={() => setOtherOpen((p) => !p)}
          className="flex w-full items-center justify-between text-xs font-bold text-[#171412]"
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
      </div>
    </aside>
  );
};
