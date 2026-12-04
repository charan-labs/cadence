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
  Trash2,
  X,
  Lock,
} from 'lucide-react';
import type {
  CalendarSource,
  DashboardEventCategory,
} from '../../types/dashboard';
import {
  CALENDAR_COLOR_SWATCHES,
  formatYMD,
  getMonthGridDays,
} from '../../utils/calendarUtils';
import { ConfirmDeleteModal } from '../ui/ConfirmDeleteModal';
import { CustomSelect } from '../ui/CustomPickers';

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
  onCreateCalendar,
  onDeleteCalendar,
  onToggleCalendar,
  onChangeCalendarColor,
  onOpenShareCalendar,
  onToggleTasksPanel,
}) => {
  const [miniMonth, setMiniMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );
  const [deptOpen, setDeptOpen] = useState(true);
  const [myOpen, setMyOpen] = useState(true);
  const [otherOpen, setOtherOpen] = useState(true);
  const [sharedOpen, setSharedOpen] = useState(true);
  const [colorPickerId, setColorPickerId] = useState<string | null>(null);
  const [confirmDeleteCal, setConfirmDeleteCal] =
    useState<CalendarSource | null>(null);

  // Add calendar inline form
  const [addCalOpen, setAddCalOpen] = useState(false);
  const [newCalName, setNewCalName] = useState('');
  const [newCalColor, setNewCalColor] = useState(CALENDAR_COLOR_SWATCHES[0]);
  const [newCalCategory, setNewCalCategory] =
    useState<DashboardEventCategory>('personal');
  const [creatingCal, setCreatingCal] = useState(false);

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

  const handleAddCalendar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newCalName.trim().length < 2) return;
    setCreatingCal(true);
    try {
      await onCreateCalendar({
        name: newCalName.trim(),
        category: newCalCategory,
        color: newCalColor,
        groupType: 'my',
      });
      setNewCalName('');
      setAddCalOpen(false);
    } finally {
      setCreatingCal(false);
    }
  };

  const renderCalendarItem = (cal: CalendarSource) => {
    const pickerOpen = colorPickerId === cal.id;
    const canShare =
      cal.permissionLevel === 'owner' ||
      cal.permissionLevel === 'manage_sharing';
    const isOwner = cal.permissionLevel === 'owner';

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
            aria-label={`Options for ${cal.name}`}
          >
            <MoreVertical className="h-3.5 w-3.5" />
          </button>
        </div>

        {pickerOpen && (
          <div className="absolute right-0 top-8 z-30 w-48 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] p-3 text-[#171412] shadow-xl">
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

            {isOwner && (
              <div className="mt-3 border-t border-[#EFE9DE] pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setColorPickerId(null);
                    setConfirmDeleteCal(cal);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#B83B20] transition-colors hover:bg-[#FCEEE9]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete calendar
                </button>
              </div>
            )}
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

      {/* Department Calendars */}
      {calendars.some((c) => c.groupType === 'department') && (
        <div className={`rounded-2xl border p-4 shadow-2xs ${cardSurface}`}>
          <button
            type="button"
            onClick={() => setDeptOpen((p) => !p)}
            className="flex w-full items-center justify-between text-left text-xs font-bold"
          >
            <span>Department Calendars</span>
            {deptOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#8C8275]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#8C8275]" />
            )}
          </button>

          {deptOpen && (
            <div className="mt-2.5 space-y-1.5">
              {calendars
                .filter((c) => c.groupType === 'department')
                .map((cal) => {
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
                            backgroundColor: cal.isVisible
                              ? cal.color
                              : 'transparent',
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
                })}
            </div>
          )}
        </div>
      )}

      {/* Calendars List */}
      <div className={`rounded-2xl border p-4 shadow-2xs ${cardSurface}`}>
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMyOpen((p) => !p)}
            className="flex flex-1 items-center gap-1.5 text-left text-xs font-bold"
          >
            <span>My calendars</span>
            {myOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#8C8275]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#8C8275]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setMyOpen(true);
              setAddCalOpen((p) => !p);
            }}
            className="rounded-lg p-1 text-[#8C8275] hover:bg-[#E85D3F]/10 hover:text-[#E85D3F]"
            aria-label="Add new calendar"
            title="Add calendar"
          >
            {addCalOpen ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Inline Add Calendar Form */}
        {addCalOpen && (
          <form
            onSubmit={handleAddCalendar}
            className="mt-2.5 space-y-2 rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] p-2.5 text-[#171412]"
          >
            <input
              type="text"
              required
              value={newCalName}
              onChange={(e) => setNewCalName(e.target.value)}
              placeholder="Calendar name..."
              className="w-full rounded-lg border border-[#E4DDD0] bg-white px-2.5 py-1.5 text-xs focus:border-[#E85D3F] focus:outline-none"
            />
            <CustomSelect
              value={newCalCategory}
              options={[
                { value: 'college', label: 'College' },
                { value: 'work', label: 'Work' },
                { value: 'meetings', label: 'Meetings' },
                { value: 'personal', label: 'Personal' },
              ]}
              onChange={(val) => setNewCalCategory(val as DashboardEventCategory)}
              className="w-full"
            />
            <div className="flex items-center justify-between gap-1">
              <div className="flex gap-1">
                {CALENDAR_COLOR_SWATCHES.slice(0, 5).map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => setNewCalColor(sw)}
                    className="flex h-4 w-4 items-center justify-center rounded-full"
                    style={{ backgroundColor: sw }}
                  >
                    {newCalColor === sw && (
                      <Check className="h-2.5 w-2.5 text-white" />
                    )}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={creatingCal}
                className="rounded-lg bg-[#E85D3F] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#D44A2C]"
              >
                Add
              </button>
            </div>
          </form>
        )}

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

      <ConfirmDeleteModal
        isOpen={confirmDeleteCal !== null}
        title="Delete Calendar?"
        description={
          confirmDeleteCal
            ? `Are you sure you want to delete "${confirmDeleteCal.name}"? This will also remove any sharing settings for this calendar.`
            : ''
        }
        confirmLabel="Delete Calendar"
        isDark={isDark}
        onCancel={() => setConfirmDeleteCal(null)}
        onConfirm={() => {
          const target = confirmDeleteCal;
          setConfirmDeleteCal(null);
          if (target) void onDeleteCalendar(target.id);
        }}
      />
    </aside>
  );
};
