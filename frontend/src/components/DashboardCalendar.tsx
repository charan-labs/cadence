import React, { useMemo, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
} from 'lucide-react';
import type {
  CalendarSource,
  DashboardEvent,
  DashboardEventCategory,
} from '../types/dashboard';
import {
  DEFAULT_CALENDARS,
  addDays,
  formatHourLabel,
  formatTimeDisplay,
  formatYMD,
  getMonthGridDays,
  startOfWeek,
  timeToMinutes,
} from '../utils/calendarUtils';
import { CalendarSidebar } from './calendar/CalendarSidebar';
import { EventDetailsModal } from './calendar/EventDetailsModal';
import { EventFormModal } from './calendar/EventFormModal';
import { NotificationsPanel } from './calendar/NotificationsPanel';

type CalendarView = 'day' | 'week' | 'month' | 'year';

interface DashboardCalendarProps {
  events: DashboardEvent[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onCreateEvent: (
    payload: Omit<DashboardEvent, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateEvent: (
    id: string,
    payload: Partial<
      Omit<DashboardEvent, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
    >
  ) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6 AM to 11 PM
const HOUR_HEIGHT = 52; // px per hour
const GRID_START_MINUTES = 6 * 60;

const WEEKDAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const INITIAL_TODAY = new Date();
const INITIAL_TODAY_YMD = formatYMD(INITIAL_TODAY);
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

export const DashboardCalendar: React.FC<DashboardCalendarProps> = ({
  events,
  canCreate,
  canUpdate,
  canDelete,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
}) => {
  const today = INITIAL_TODAY;
  const todayYMD = INITIAL_TODAY_YMD;

  const [view, setView] = useState<CalendarView>('week');
  const [currentDate, setCurrentDate] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [calendars, setCalendars] =
    useState<CalendarSource[]>(DEFAULT_CALENDARS);

  // Modals
  const [selectedEvent, setSelectedEvent] = useState<DashboardEvent | null>(
    null
  );
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<DashboardEvent | null>(null);
  const [draftDate, setDraftDate] = useState(todayYMD);
  const [draftStartTime, setDraftStartTime] = useState('09:00');
  const [draftEndTime, setDraftEndTime] = useState('10:00');

  const calendarMap = useMemo(
    () => new Map(calendars.map((c) => [c.id, c])),
    [calendars]
  );

  const visibleEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((evt) => {
      const cal = calendarMap.get(evt.category);
      if (cal && !cal.visible) return false;
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.location.toLowerCase().includes(q) ||
        evt.description.toLowerCase().includes(q)
      );
    });
  }, [events, calendarMap, searchQuery]);

  const getEventColor = (evt: DashboardEvent) =>
    evt.color || calendarMap.get(evt.category)?.color || '#E85D3F';

  // Navigation handlers
  const handlePrev = () => {
    if (view === 'day') setCurrentDate((d) => addDays(d, -1));
    else if (view === 'week') setCurrentDate((d) => addDays(d, -7));
    else if (view === 'month')
      setCurrentDate(
        (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1)
      );
    else setCurrentDate((d) => new Date(d.getFullYear() - 1, d.getMonth(), 1));
  };

  const handleNext = () => {
    if (view === 'day') setCurrentDate((d) => addDays(d, 1));
    else if (view === 'week') setCurrentDate((d) => addDays(d, 7));
    else if (view === 'month')
      setCurrentDate(
        (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1)
      );
    else setCurrentDate((d) => new Date(d.getFullYear() + 1, d.getMonth(), 1));
  };

  const handleToday = () => {
    setCurrentDate(
      new Date(today.getFullYear(), today.getMonth(), today.getDate())
    );
  };

  const headerTitle = useMemo(() => {
    if (view === 'year') return `${currentDate.getFullYear()}`;
    if (view === 'month') {
      return `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    }
    if (view === 'day') {
      return currentDate.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }
    const ws = startOfWeek(currentDate);
    const we = addDays(ws, 6);
    if (ws.getMonth() === we.getMonth()) {
      return `${MONTH_NAMES[ws.getMonth()]} ${ws.getFullYear()}`;
    }
    return `${MONTH_NAMES[ws.getMonth()].slice(0, 3)} – ${MONTH_NAMES[
      we.getMonth()
    ].slice(0, 3)} ${we.getFullYear()}`;
  }, [view, currentDate]);

  const openCreateAtSlot = (ymd: string, hour = 9) => {
    if (!canCreate) return;
    const startH = String(hour).padStart(2, '0');
    const endH = String(Math.min(hour + 1, 23)).padStart(2, '0');
    setEditingEvent(null);
    setDraftDate(ymd);
    setDraftStartTime(`${startH}:00`);
    setDraftEndTime(`${endH}:00`);
    setFormModalOpen(true);
  };

  const handleSaveEvent = async (
    payload: Omit<DashboardEvent, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
    editingId?: string
  ) => {
    if (editingId) {
      await onUpdateEvent(editingId, payload);
    } else {
      await onCreateEvent(payload);
    }
  };

  const handleToggleCalendar = (id: DashboardEventCategory) => {
    setCalendars((prev) =>
      prev.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c))
    );
  };

  const handleChangeCalendarColor = (
    id: DashboardEventCategory,
    color: string
  ) => {
    setCalendars((prev) =>
      prev.map((c) => (c.id === id ? { ...c, color } : c))
    );
  };

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [currentDate]);

  const monthDays = useMemo(
    () => getMonthGridDays(currentDate.getFullYear(), currentDate.getMonth()),
    [currentDate]
  );

  const nowMinutes = today.getHours() * 60 + today.getMinutes();
  const nowTopPx = ((nowMinutes - GRID_START_MINUTES) / 60) * HOUR_HEIGHT;

  // Shared Time Grid Renderer for Day & Week views
  const renderTimeGrid = (columns: Date[]) => (
    <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] shadow-2xs">
      {/* Column Headers + All-Day Row */}
      <div className="border-b border-[#E4DDD0] bg-[#FAF7F2]">
        <div
          className="grid"
          style={{
            gridTemplateColumns: `64px repeat(${columns.length}, minmax(0, 1fr))`,
          }}
        >
          <div className="flex items-end justify-center pb-2 font-mono text-[10px] text-[#8C8275]">
            GMT+5:30
          </div>
          {columns.map((col) => {
            const ymd = formatYMD(col);
            const isToday = ymd === todayYMD;
            const allDayEvents = visibleEvents.filter(
              (e) => e.eventDate === ymd && e.isAllDay
            );
            return (
              <div
                key={ymd}
                className="border-l border-[#EFE9DE] px-1.5 py-2 text-center"
              >
                <div
                  className={`font-mono text-[10px] font-semibold ${
                    isToday ? 'text-[#E85D3F]' : 'text-[#8C8275]'
                  }`}
                >
                  {WEEKDAYS_SHORT[col.getDay()]}
                </div>
                <div
                  className={`mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-bold ${
                    isToday
                      ? 'bg-[#E85D3F] text-white'
                      : 'text-[#171412]'
                  }`}
                >
                  {col.getDate()}
                </div>
                {allDayEvents.length > 0 && (
                  <div className="mt-1.5 space-y-1">
                    {allDayEvents.map((evt) => (
                      <button
                        key={evt.id}
                        type="button"
                        onClick={() => setSelectedEvent(evt)}
                        className="block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold text-white"
                        style={{ backgroundColor: getEventColor(evt) }}
                      >
                        {evt.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable Hourly Grid */}
      <div className="max-h-[620px] overflow-y-auto">
        <div
          className="relative grid"
          style={{
            gridTemplateColumns: `64px repeat(${columns.length}, minmax(0, 1fr))`,
            height: `${HOURS.length * HOUR_HEIGHT}px`,
          }}
        >
          {/* Hour Labels */}
          <div className="relative bg-[#FAF7F2]/60">
            {HOURS.map((h) => (
              <div
                key={h}
                className="pr-2 text-right font-mono text-[10px] text-[#8C8275]"
                style={{ height: `${HOUR_HEIGHT}px` }}
              >
                <span className="-top-2 relative">{formatHourLabel(h)}</span>
              </div>
            ))}
          </div>

          {/* Day Columns */}
          {columns.map((col) => {
            const ymd = formatYMD(col);
            const isToday = ymd === todayYMD;
            const dayTimedEvents = visibleEvents.filter(
              (e) => e.eventDate === ymd && !e.isAllDay
            );

            return (
              <div
                key={ymd}
                className="relative border-l border-[#EFE9DE]"
              >
                {/* Hour Slot Click Targets */}
                {HOURS.map((h) => (
                  <div
                    key={h}
                    onClick={() => openCreateAtSlot(ymd, h)}
                    className={`border-b border-[#EFE9DE]/80 ${
                      canCreate ? 'cursor-pointer hover:bg-[#FAF7F2]/80' : ''
                    }`}
                    style={{ height: `${HOUR_HEIGHT}px` }}
                  />
                ))}

                {/* Current Time Indicator */}
                {isToday &&
                  nowTopPx >= 0 &&
                  nowTopPx <= HOURS.length * HOUR_HEIGHT && (
                    <div
                      className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                      style={{ top: `${nowTopPx}px` }}
                    >
                      <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-[#E85D3F]" />
                      <span className="h-0.5 flex-1 bg-[#E85D3F]" />
                    </div>
                  )}

                {/* Event Blocks */}
                {dayTimedEvents.map((evt) => {
                  const startMin = timeToMinutes(evt.startTime);
                  const endMin = Math.max(
                    timeToMinutes(evt.endTime),
                    startMin + 30
                  );
                  const top = Math.max(
                    0,
                    ((startMin - GRID_START_MINUTES) / 60) * HOUR_HEIGHT
                  );
                  const height = Math.max(
                    24,
                    ((endMin - startMin) / 60) * HOUR_HEIGHT
                  );
                  const bg = getEventColor(evt);

                  return (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent(evt);
                      }}
                      className="absolute left-1 right-1 z-10 overflow-hidden rounded-lg px-2 py-1 text-left text-white shadow-xs transition-transform hover:scale-[1.01] hover:shadow-md"
                      style={{
                        top: `${top}px`,
                        height: `${height}px`,
                        backgroundColor: bg,
                      }}
                    >
                      <p className="truncate text-[11px] font-bold leading-tight">
                        {evt.title}
                      </p>
                      <p className="truncate font-mono text-[9px] opacity-90">
                        {formatTimeDisplay(evt.startTime)} –{' '}
                        {formatTimeDisplay(evt.endTime)}
                      </p>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Google Calendar-Style Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            className="rounded-xl p-2 text-[#635B52] hover:bg-[#F2EDE4] hover:text-[#171412]"
            aria-label="Toggle calendar sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={handleToday}
            className="rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#171412] transition-colors hover:bg-[#F2EDE4]"
          >
            Today
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handlePrev}
              className="rounded-lg p-1.5 text-[#635B52] hover:bg-[#F2EDE4] hover:text-[#171412]"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="rounded-lg p-1.5 text-[#635B52] hover:bg-[#F2EDE4] hover:text-[#171412]"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="font-display text-lg font-bold text-[#171412] sm:text-xl">
            {headerTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Events */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              className="w-40 rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] py-1.5 pl-8 pr-3 text-xs text-[#171412] placeholder:text-[#8C8275] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none sm:w-48"
            />
          </div>

          {/* Day / Week / Month / Year Switcher */}
          <div className="flex items-center rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] p-1 text-xs font-semibold">
            {(['day', 'week', 'month', 'year'] as CalendarView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-lg px-2.5 py-1 capitalize transition-all ${
                  view === v
                    ? 'bg-[#171412] text-[#FFFDF9] shadow-2xs'
                    : 'text-[#635B52] hover:text-[#171412]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* Notifications Toggle */}
          <button
            type="button"
            onClick={() => setNotificationsOpen((p) => !p)}
            className={`relative rounded-xl border p-2 transition-colors ${
              notificationsOpen
                ? 'border-[#171412] bg-[#171412] text-[#FFFDF9]'
                : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52] hover:text-[#171412]'
            }`}
            aria-label="Toggle notifications panel"
          >
            <Bell className="h-4 w-4" />
            {visibleEvents.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E85D3F]" />
            )}
          </button>
        </div>
      </div>

      {/* Main 3-Pane Google Calendar Body */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {sidebarOpen && (
          <CalendarSidebar
            selectedDate={currentDate}
            todayYMD={todayYMD}
            calendars={calendars}
            canCreate={canCreate}
            onSelectDate={(d) => setCurrentDate(d)}
            onOpenCreate={() => openCreateAtSlot(formatYMD(currentDate), 9)}
            onToggleCalendar={handleToggleCalendar}
            onChangeCalendarColor={handleChangeCalendarColor}
          />
        )}

        {/* Center Calendar Grid */}
        <div className="min-w-0 flex-1">
          {view === 'day' && renderTimeGrid([currentDate])}
          {view === 'week' && renderTimeGrid(weekDays)}

          {view === 'month' && (
            <div className="overflow-hidden rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] shadow-2xs">
              <div className="grid grid-cols-7 border-b border-[#E4DDD0] bg-[#FAF7F2]">
                {WEEKDAYS_SHORT.map((d) => (
                  <div
                    key={d}
                    className="py-2.5 text-center font-mono text-[11px] font-semibold text-[#8C8275]"
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {monthDays.map((day, idx) => {
                  const ymd = formatYMD(day);
                  const inMonth = day.getMonth() === currentDate.getMonth();
                  const isToday = ymd === todayYMD;
                  const dayEvents = visibleEvents.filter(
                    (e) => e.eventDate === ymd
                  );

                  return (
                    <div
                      key={idx}
                      onClick={() => openCreateAtSlot(ymd, 9)}
                      className={`min-h-[108px] border-b border-r border-[#EFE9DE] p-1.5 transition-colors ${
                        canCreate ? 'cursor-pointer hover:bg-[#FAF7F2]/80' : ''
                      } ${!inMonth ? 'bg-[#FAF7F2]/50' : ''}`}
                    >
                      <div className="flex justify-center">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                            isToday
                              ? 'bg-[#E85D3F] text-white'
                              : inMonth
                              ? 'text-[#171412]'
                              : 'text-[#C5BDB0]'
                          }`}
                        >
                          {day.getDate()}
                        </span>
                      </div>
                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, 3).map((evt) => (
                          <button
                            key={evt.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEvent(evt);
                            }}
                            className="block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold text-white"
                            style={{ backgroundColor: getEventColor(evt) }}
                          >
                            {!evt.isAllDay && `${evt.startTime} `}
                            {evt.title}
                          </button>
                        ))}
                        {dayEvents.length > 3 && (
                          <p className="px-1 font-mono text-[10px] font-semibold text-[#635B52]">
                            +{dayEvents.length - 3} more
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {view === 'year' && (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {MONTH_NAMES.map((mName, mIdx) => {
                const days = getMonthGridDays(currentDate.getFullYear(), mIdx);
                return (
                  <div
                    key={mName}
                    className="rounded-xl border border-[#EFE9DE] bg-[#FAF7F2]/50 p-3"
                  >
                    <h4 className="mb-2 font-display text-xs font-bold text-[#171412]">
                      {mName}
                    </h4>
                    <div className="grid grid-cols-7 gap-y-1 text-center font-mono text-[10px]">
                      {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                        <span key={i} className="text-[#8C8275]">
                          {d}
                        </span>
                      ))}
                      {days.map((d, i) => {
                        const ymd = formatYMD(d);
                        const inM = d.getMonth() === mIdx;
                        const hasEvents = visibleEvents.some(
                          (e) => e.eventDate === ymd
                        );
                        const isToday = ymd === todayYMD;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setCurrentDate(d);
                              setView('day');
                            }}
                            className={`relative mx-auto flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                              isToday
                                ? 'bg-[#E85D3F] font-bold text-white'
                                : inM
                                ? 'text-[#171412] hover:bg-[#E4DDD0]'
                                : 'text-[#C5BDB0]'
                            }`}
                          >
                            {d.getDate()}
                            {hasEvents && !isToday && (
                              <span className="absolute bottom-0 h-1 w-1 rounded-full bg-[#2B59C3]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Notifications Panel */}
        <NotificationsPanel
          isOpen={notificationsOpen}
          events={visibleEvents}
          calendars={calendars}
          onClose={() => setNotificationsOpen(false)}
          onSelectEvent={(evt) => setSelectedEvent(evt)}
        />
      </div>

      {/* Event Details Popup */}
      <EventDetailsModal
        event={selectedEvent}
        calendarColor={
          selectedEvent
            ? calendarMap.get(selectedEvent.category)?.color ?? '#E85D3F'
            : '#E85D3F'
        }
        calendarLabel={
          selectedEvent
            ? calendarMap.get(selectedEvent.category)?.label ?? 'Calendar'
            : 'Calendar'
        }
        canUpdate={canUpdate}
        canDelete={canDelete}
        onClose={() => setSelectedEvent(null)}
        onEdit={(evt) => {
          setSelectedEvent(null);
          setEditingEvent(evt);
          setFormModalOpen(true);
        }}
        onDelete={async (id) => {
          setSelectedEvent(null);
          await onDeleteEvent(id);
        }}
      />

      {/* Create / Edit Event Modal */}
      {formModalOpen && (
        <EventFormModal
          isOpen={formModalOpen}
          editingEvent={editingEvent}
          initialDate={draftDate}
          initialStartTime={draftStartTime}
          initialEndTime={draftEndTime}
          calendars={calendars}
          onClose={() => setFormModalOpen(false)}
          onSave={handleSaveEvent}
        />
      )}
    </div>
  );
};
