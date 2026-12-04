import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
  Settings,
  RotateCcw,
  AlertTriangle,
  CheckSquare,
  Globe,
  Filter,
} from 'lucide-react';
import {
  EMPTY_FILTERS,
  type CalendarFiltersState,
  type CalendarSource,
  type DashboardEvent,
  type DashboardEventCategory,
  type Department,
  type EmailNotification,
  type EventAttachment,
  type EventType,
  type GoogleIntegration,
  type RecurrenceRule,
  type SavedFilterPreset,
  type TaskItem,
  type UserPreferences,
} from '../types/dashboard';
import {
  TIMEZONES,
  addDays,
  expandRecurringEvents,
  formatHourLabel,
  formatTimeDisplay,
  formatYMD,
  getMonthGridDays,
  minutesToHHMM,
  parseYMD,
  startOfWeek,
  timeToMinutes,
} from '../utils/calendarUtils';
import { CalendarSidebar } from './calendar/CalendarSidebar';
import { EventDetailsModal } from './calendar/EventDetailsModal';
import { EventFormModal } from './calendar/EventFormModal';
import { NotificationsPanel } from './calendar/NotificationsPanel';
import { ShareCalendarModal } from './calendar/ShareCalendarModal';
import { TasksPanel } from './calendar/TasksPanel';
import { SettingsAndSyncModal } from './calendar/SettingsAndSyncModal';
import { AdvancedFiltersBar } from './calendar/AdvancedFiltersBar';
import { CustomDatePicker, CustomSelect } from './ui/CustomPickers';
import { ConfirmDeleteModal } from './ui/ConfirmDeleteModal';

type CalendarView = 'day' | 'week' | 'month' | 'year' | 'schedule' | 'custom';

interface UndoAction {
  label: string;
  undo: () => Promise<void>;
}

interface DashboardCalendarProps {
  events: DashboardEvent[];
  calendars: CalendarSource[];
  departments: Department[];
  notifications: EmailNotification[];
  tasks: TaskItem[];
  preferences: UserPreferences;
  googleIntegration: GoogleIntegration;
  savedPresets: SavedFilterPreset[];
  userId: string;
  userEmail: string;
  userDepartment: string;
  isCentralAdmin: boolean;
  token: string;
  canCreate: boolean;
  canSubmit: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canApprove: boolean;
  onCreateEvent: (
    payload: {
      calendarId: string;
      title: string;
      description: string;
      category: DashboardEventCategory;
      department?: string;
      eventType: EventType;
      eventDate: string;
      startTime: string;
      endTime: string;
      isAllDay: boolean;
      color: string;
      location: string;
      attachments: EventAttachment[];
      recurrenceRule: RecurrenceRule;
      recurrenceInterval: number;
      reminders: number[];
      participantEmails: string[];
    }
  ) => Promise<{
    event: DashboardEvent;
    conflicts: Array<{ id: string; title: string }>;
  }>;
  onUpdateEvent: (
    id: string,
    payload: Partial<DashboardEvent> & { participantEmails?: string[] }
  ) => Promise<{
    event: DashboardEvent;
    conflicts: Array<{ id: string; title: string }>;
  }>;
  onDuplicateEvent: (id: string) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onReviewEvent: (
    eventId: string,
    decision: 'approved' | 'rejected',
    reason?: string
  ) => Promise<void>;
  onMarkAllNotificationsRead: () => Promise<void>;
  onRsvpEvent: (
    eventId: string,
    status: 'accepted' | 'declined' | 'tentative'
  ) => Promise<void>;
  onCreateCalendar: (payload: {
    name: string;
    category: DashboardEventCategory;
    color: string;
    groupType: 'my' | 'other';
  }) => Promise<void>;
  onDeleteCalendar: (id: string) => Promise<void>;
  onToggleCalendar: (cal: CalendarSource) => Promise<void>;
  onChangeCalendarColor: (calId: string, color: string) => Promise<void>;
  onCreateTask: (payload: {
    title: string;
    dueDate: string;
    dueTime: string;
    reminderMinutes: number;
  }) => Promise<void>;
  onToggleTask: (task: TaskItem) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  onResetPreferences: () => Promise<void>;
  onSaveFilterPreset: (name: string, filter: CalendarFiltersState) => Promise<void>;
  onDeleteFilterPreset: (id: string) => Promise<void>;
  onRefreshAll: () => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const GRID_START_MINUTES = 0;
const WEEKDAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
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

const INITIAL_TODAY = new Date();
const INITIAL_TODAY_YMD = formatYMD(INITIAL_TODAY);

export const DashboardCalendar: React.FC<DashboardCalendarProps> = ({
  events,
  calendars,
  departments,
  notifications,
  tasks,
  preferences,
  googleIntegration,
  savedPresets,
  userId,
  userEmail,
  userDepartment,
  isCentralAdmin,
  token,
  canCreate,
  canSubmit,
  canUpdate,
  canDelete,
  canApprove,
  onCreateEvent,
  onUpdateEvent,
  onDuplicateEvent,
  onDeleteEvent,
  onReviewEvent,
  onMarkAllNotificationsRead,
  onRsvpEvent,
  onCreateCalendar,
  onDeleteCalendar,
  onToggleCalendar,
  onChangeCalendarColor,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onUpdatePreferences,
  onResetPreferences,
  onSaveFilterPreset,
  onDeleteFilterPreset,
  onRefreshAll,
}) => {
  const today = INITIAL_TODAY;
  const todayYMD = INITIAL_TODAY_YMD;
  const isDark = preferences.theme === 'dark';
  const hourHeight = preferences.density === 'compact' ? 40 : 52;

  const [view, setView] = useState<CalendarView>('month');
  const [customDaysCount, setCustomDaysCount] = useState(4);
  const [currentDate, setCurrentDate] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 1024
  );
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<CalendarFiltersState>(EMPTY_FILTERS);
  const [shareCal, setShareCal] = useState<CalendarSource | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);

  // Drag & Resize + Mobile scroll target
  const dragEventRef = useRef<DashboardEvent | null>(null);
  const mainCalendarRef = useRef<HTMLDivElement>(null);
  const tasksPanelRef = useRef<HTMLDivElement>(null);
  const notificationsPanelRef = useRef<HTMLDivElement>(null);

  const scrollToCalendarOnMobile = () => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
      requestAnimationFrame(() => {
        mainCalendarRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }
  };

  // Modals
  const [selectedEvent, setSelectedEvent] = useState<DashboardEvent | null>(
    null
  );
  const [confirmDeleteEvent, setConfirmDeleteEvent] =
    useState<DashboardEvent | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<DashboardEvent | null>(null);
  const [draftDate, setDraftDate] = useState(todayYMD);
  const [draftStartTime, setDraftStartTime] = useState('09:00');
  const [draftEndTime, setDraftEndTime] = useState('10:00');
  const [printMonths, setPrintMonths] = useState<number[] | null>(null);

  useEffect(() => {
    const onAfterPrint = () => setPrintMonths(null);
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  const handlePrintMonths = useCallback((months: number[]) => {
    setPrintMonths(months);
    window.setTimeout(() => window.print(), 90);
  }, []);

  const calendarByCategory = useMemo(
    () =>
      new Map(
        calendars
          .filter((c) => !c.isDepartmentCalendar)
          .map((c) => [c.category, c])
      ),
    [calendars]
  );

  const deptCalByName = useMemo(
    () =>
      new Map(
        calendars
          .filter((c) => c.isDepartmentCalendar && c.departmentName)
          .map((c) => [c.departmentName!.toLowerCase(), c])
      ),
    [calendars]
  );

  const canCreateOrSubmit = canCreate || canSubmit;

  const canModifyEvent = useCallback(
    (evt: DashboardEvent) => {
      if (isCentralAdmin) return true;
      const isOwnDept =
        (evt.department || '').toLowerCase() === userDepartment.toLowerCase();
      if (canApprove && canUpdate && isOwnDept) return true;
      if (evt.createdBy === userId && evt.approvalStatus === 'pending') {
        return true;
      }
      return false;
    },
    [isCentralAdmin, canApprove, canUpdate, userDepartment, userId]
  );

  // Compute range for recurring event expansion
  const [rangeStartYMD, rangeEndYMD] = useMemo(() => {
    if (view === 'year') {
      return [
        `${currentDate.getFullYear()}-01-01`,
        `${currentDate.getFullYear()}-12-31`,
      ];
    }
    if (view === 'schedule') {
      return [
        formatYMD(addDays(currentDate, -7)),
        formatYMD(addDays(currentDate, 60)),
      ];
    }
    const start = addDays(currentDate, -35);
    const end = addDays(currentDate, 45);
    return [formatYMD(start), formatYMD(end)];
  }, [view, currentDate]);

  const expandedEvents = useMemo(
    () => expandRecurringEvents(events, rangeStartYMD, rangeEndYMD),
    [events, rangeStartYMD, rangeEndYMD]
  );

  const filterVisibleEvents = useCallback(
    (sourceEvents: DashboardEvent[]) => {
      const q = searchQuery.trim().toLowerCase();
      return sourceEvents.filter((evt) => {
        const deptCal = evt.department
          ? deptCalByName.get(evt.department.toLowerCase())
          : undefined;
        if (deptCal && !deptCal.isVisible) return false;
        const cal = calendarByCategory.get(evt.category);
        if (!deptCal && cal && !cal.isVisible) return false;

        if (!preferences.showDeclined) {
          const me = evt.participants.find(
            (p) => p.email.toLowerCase() === userEmail.toLowerCase()
          );
          if (me?.status === 'declined') return false;
        }

        if (filters.dateFrom && evt.eventDate < filters.dateFrom) return false;
        if (filters.dateTo && evt.eventDate > filters.dateTo) return false;
        if (filters.category && evt.category !== filters.category) return false;
        if (filters.status && (evt.status || 'upcoming') !== filters.status)
          return false;
        if (filters.calendarId && evt.calendarId !== filters.calendarId)
          return false;
        if (filters.color) {
          const effColor = evt.color || cal?.color || '#E85D3F';
          if (effColor.toLowerCase() !== filters.color.toLowerCase())
            return false;
        }
        if (
          filters.organizer &&
          !(evt.organizerName || '')
            .toLowerCase()
            .includes(filters.organizer.toLowerCase())
        ) {
          return false;
        }
        if (
          filters.participant &&
          !evt.participants.some((p) =>
            p.email.toLowerCase().includes(filters.participant.toLowerCase())
          )
        ) {
          return false;
        }
        if (
          filters.department &&
          !(evt.department || 'General')
            .toLowerCase()
            .includes(filters.department.toLowerCase())
        ) {
          return false;
        }

        if (!q) return true;
        return (
          evt.title.toLowerCase().includes(q) ||
          evt.location.toLowerCase().includes(q) ||
          evt.description.toLowerCase().includes(q) ||
          evt.participants.some((p) => p.email.toLowerCase().includes(q))
        );
      });
    },
    [
      deptCalByName,
      calendarByCategory,
      preferences.showDeclined,
      userEmail,
      searchQuery,
      filters,
    ]
  );

  const visibleEvents = useMemo(
    () => filterVisibleEvents(expandedEvents),
    [filterVisibleEvents, expandedEvents]
  );

  const printYearEvents = useMemo(() => {
    if (!printMonths) return [];
    const y = currentDate.getFullYear();
    return filterVisibleEvents(
      expandRecurringEvents(events, `${y - 1}-12-24`, `${y + 1}-01-07`)
    );
  }, [printMonths, currentDate, events, filterVisibleEvents]);

  const visibleEventDates = useMemo(
    () => new Set(visibleEvents.map((e) => e.eventDate)),
    [visibleEvents]
  );

  const getEventColor = (evt: DashboardEvent) =>
    evt.color ||
    (evt.department
      ? deptCalByName.get(evt.department.toLowerCase())?.color
      : undefined) ||
    calendarByCategory.get(evt.category)?.color ||
    '#E85D3F';

  const deptCodeByName = useMemo(
    () => new Map(departments.map((d) => [d.name.toLowerCase(), d.code])),
    [departments]
  );

  const getDeptLabel = (evt: DashboardEvent) => {
    const dept = (evt.department || '').trim();
    if (!dept) return '';
    return deptCodeByName.get(dept.toLowerCase()) || dept;
  };

  const handlePrev = () => {
    if (view === 'day') setCurrentDate((d) => addDays(d, -1));
    else if (view === 'week') setCurrentDate((d) => addDays(d, -7));
    else if (view === 'custom')
      setCurrentDate((d) => addDays(d, -customDaysCount));
    else if (view === 'month')
      setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
    else if (view === 'year')
      setCurrentDate((d) => new Date(d.getFullYear() - 1, d.getMonth(), 1));
    else setCurrentDate((d) => addDays(d, -14));
  };

  const handleNext = () => {
    if (view === 'day') setCurrentDate((d) => addDays(d, 1));
    else if (view === 'week') setCurrentDate((d) => addDays(d, 7));
    else if (view === 'custom')
      setCurrentDate((d) => addDays(d, customDaysCount));
    else if (view === 'month')
      setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
    else if (view === 'year')
      setCurrentDate((d) => new Date(d.getFullYear() + 1, d.getMonth(), 1));
    else setCurrentDate((d) => addDays(d, 14));
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    if (view === 'year' || view === 'month' || view === 'schedule') {
      setView('day');
    }
    scrollToCalendarOnMobile();
  };

  const handleJumpToDate = (date: Date) => {
    setCurrentDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()));
    setView('day');
    scrollToCalendarOnMobile();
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
    return `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  }, [view, currentDate]);

  const openCreateAtSlot = (ymd: string, hour = 9) => {
    if (!canCreateOrSubmit) return;
    const startH = String(hour).padStart(2, '0');
    const endH = String(Math.min(hour + 1, 23)).padStart(2, '0');
    setEditingEvent(null);
    setDraftDate(ymd);
    setDraftStartTime(`${startH}:00`);
    setDraftEndTime(`${endH}:00`);
    setFormModalOpen(true);
  };

  const handleSaveEvent = async (
    payload: Parameters<typeof onCreateEvent>[0],
    editingId?: string
  ) => {
    setConflictWarning(null);
    if (editingId) {
      const res = await onUpdateEvent(editingId, payload);
      if (res.conflicts.length > 0) {
        setConflictWarning(
          `Schedule conflict with: ${res.conflicts.map((c) => c.title).join(', ')}`
        );
      }
    } else {
      const res = await onCreateEvent(payload);
      if (res.conflicts.length > 0) {
        setConflictWarning(
          `Schedule conflict with: ${res.conflicts.map((c) => c.title).join(', ')}`
        );
      }
    }
  };

  // Drag & Drop reschedule
  const handleDropOnSlot = async (targetYMD: string, targetHour?: number) => {
    const evt = dragEventRef.current;
    dragEventRef.current = null;
    if (!evt || !canModifyEvent(evt)) return;

    const prevDate = evt.eventDate;
    const prevStart = evt.startTime;
    const prevEnd = evt.endTime;

    let newStart = prevStart;
    let newEnd = prevEnd;
    if (targetHour !== undefined && !evt.isAllDay) {
      const dur = Math.max(30, timeToMinutes(prevEnd) - timeToMinutes(prevStart));
      const newStartMin = targetHour * 60;
      newStart = minutesToHHMM(newStartMin);
      newEnd = minutesToHHMM(newStartMin + dur);
    }

    await onUpdateEvent(evt.id, {
      eventDate: targetYMD,
      startTime: newStart,
      endTime: newEnd,
    });

    setUndoAction({
      label: `Moved "${evt.title}" to ${targetYMD}`,
      undo: async () => {
        await onUpdateEvent(evt.id, {
          eventDate: prevDate,
          startTime: prevStart,
          endTime: prevEnd,
        });
      },
    });
  };

  // Resize event duration (drag bottom edge)
  const handleStartResize = (
    e: React.MouseEvent,
    evt: DashboardEvent
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (!canModifyEvent(evt) || evt.isAllDay) return;

    const startY = e.clientY;
    const origStartMin = timeToMinutes(evt.startTime);
    const origEndMin = timeToMinutes(evt.endTime);

    const onMouseUp = async (upEvent: MouseEvent) => {
      window.removeEventListener('mouseup', onMouseUp);
      const deltaPx = upEvent.clientY - startY;
      const deltaSlots = Math.round((deltaPx / hourHeight) * 2); // 30-min steps
      if (deltaSlots === 0) return;

      const nextEndMin = Math.max(
        origStartMin + 30,
        origEndMin + deltaSlots * 30
      );
      const nextEnd = minutesToHHMM(nextEndMin);

      await onUpdateEvent(evt.id, { endTime: nextEnd });
      setUndoAction({
        label: `Resized "${evt.title}" to end at ${formatTimeDisplay(nextEnd)}`,
        undo: async () => {
          await onUpdateEvent(evt.id, { endTime: evt.endTime });
        },
      });
    };

    window.addEventListener('mouseup', onMouseUp);
  };

  const handleDeleteWithUndo = async (evt: DashboardEvent) => {
    await onDeleteEvent(evt.id);
    setUndoAction({
      label: `Deleted "${evt.title}"`,
      undo: async () => {
        await onCreateEvent({
          calendarId: evt.calendarId,
          title: evt.title,
          description: evt.description,
          category: evt.category,
          eventType: evt.eventType,
          eventDate: evt.eventDate,
          startTime: evt.startTime,
          endTime: evt.endTime,
          isAllDay: evt.isAllDay,
          color: evt.color,
          location: evt.location,
          attachments: evt.attachments,
          recurrenceRule: evt.recurrenceRule,
          recurrenceInterval: evt.recurrenceInterval,
          reminders: evt.reminders,
          participantEmails: evt.participants.map((p) => p.email),
        });
      },
    });
  };

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, preferences.weekStartsOn);
    const all = Array.from({ length: 7 }, (_, i) => addDays(start, i));
    return preferences.hideWeekends
      ? all.filter((d) => d.getDay() !== 0 && d.getDay() !== 6)
      : all;
  }, [currentDate, preferences.weekStartsOn, preferences.hideWeekends]);

  const customDays = useMemo(
    () =>
      Array.from({ length: customDaysCount }, (_, i) =>
        addDays(currentDate, i)
      ),
    [currentDate, customDaysCount]
  );

  const monthDays = useMemo(() => {
    const all = getMonthGridDays(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      preferences.weekStartsOn
    );
    return preferences.hideWeekends
      ? all.filter((d) => d.getDay() !== 0 && d.getDay() !== 6)
      : all;
  }, [currentDate, preferences.weekStartsOn, preferences.hideWeekends]);

  const workStartMin = timeToMinutes(preferences.workingHoursStart);
  const workEndMin = timeToMinutes(preferences.workingHoursEnd);
  const nowMinutes = today.getHours() * 60 + today.getMinutes();
  const nowTopPx = ((nowMinutes - GRID_START_MINUTES) / 60) * hourHeight;

  const surfaceClass = isDark
    ? 'border-white/10 bg-[#1F1C19] text-[#FFFDF9]'
    : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]';

  const renderTimeGrid = (columns: Date[]) => (
    <div
      className={`flex flex-1 flex-col overflow-hidden rounded-2xl border shadow-2xs print:overflow-visible print:rounded-xl print:border-[#CFC5B4] print:bg-white print:text-[#171412] print:shadow-none ${surfaceClass}`}
    >
      <div
        className={`border-b print:border-[#CFC5B4] print:bg-[#FAF7F2] ${
          isDark
            ? 'border-white/10 bg-[#171412]'
            : 'border-[#E4DDD0] bg-[#FAF7F2]'
        }`}
      >
        <div
          className="grid"
          style={{
            gridTemplateColumns: `64px repeat(${columns.length}, minmax(0, 1fr))`,
          }}
        >
          <div className="flex items-end justify-center pb-2 font-mono text-[9px] text-[#8C8275]">
            {preferences.timezone.split('/')[1] ?? preferences.timezone}
          </div>
          {columns.map((col) => {
            const ymd = formatYMD(col);
            const isToday = ymd === todayYMD;
            const allDayEvents = visibleEvents.filter(
              (e) => e.eventDate === ymd && e.isAllDay
            );
            const dayTasks = tasks.filter(
              (t) => t.dueDate === ymd && !t.completed
            );

            return (
              <div
                key={ymd}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnSlot(ymd)}
                className="border-l border-current/10 px-1.5 py-2 text-center"
              >
                <div
                  className={`font-mono text-[10px] font-semibold ${
                    isToday ? 'text-[#E85D3F]' : 'text-[#8C8275]'
                  }`}
                >
                  {WEEKDAYS_SHORT[col.getDay()]}
                </div>
                <button
                  type="button"
                  onClick={() => handleJumpToDate(col)}
                  className={`mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-bold transition-colors ${
                    isToday
                      ? 'bg-[#E85D3F] text-white'
                      : 'hover:bg-[#E85D3F]/15'
                  }`}
                  title={`Open ${ymd}`}
                >
                  {col.getDate()}
                </button>
                {(allDayEvents.length > 0 || dayTasks.length > 0) && (
                  <div className="mt-1.5 space-y-1">
                    {allDayEvents.map((evt) => (
                      <button
                        key={evt.id}
                        type="button"
                        data-cursor="details"
                        draggable={canUpdate}
                        onDragStart={() => {
                          dragEventRef.current = evt;
                        }}
                        onClick={() => setSelectedEvent(evt)}
                        className="block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold text-white"
                        style={{ backgroundColor: getEventColor(evt) }}
                      >
                        {evt.title}
                      </button>
                    ))}
                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center gap-1 truncate rounded border border-[#2A6F5B]/40 bg-[#E9F3EF] px-1.5 py-0.5 text-left text-[10px] font-medium text-[#1F5444]"
                      >
                        <CheckSquare className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{t.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="max-h-150 overflow-y-auto">
        <div
          className="relative grid"
          style={{
            gridTemplateColumns: `64px repeat(${columns.length}, minmax(0, 1fr))`,
            height: `${HOURS.length * hourHeight}px`,
          }}
        >
          <div className="relative bg-black/2">
            {HOURS.map((h) => (
              <div
                key={h}
                className="pr-2 text-right font-mono text-[10px] text-[#8C8275]"
                style={{ height: `${hourHeight}px` }}
              >
                <span
                  className={
                    h === 0 ? 'relative top-0.5' : 'relative -top-2'
                  }
                >
                  {formatHourLabel(h)}
                </span>
              </div>
            ))}
          </div>

          {columns.map((col) => {
            const ymd = formatYMD(col);
            const isToday = ymd === todayYMD;
            const dayTimedEvents = visibleEvents.filter(
              (e) => e.eventDate === ymd && !e.isAllDay
            );

            return (
              <div key={ymd} className="relative border-l border-current/10">
                {HOURS.map((h) => {
                  const slotMin = h * 60;
                  const isWorking =
                    slotMin >= workStartMin && slotMin < workEndMin;
                  return (
                    <div
                      key={h}
                      data-cursor={canCreate ? 'add' : undefined}
                      onClick={() => openCreateAtSlot(ymd, h)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropOnSlot(ymd, h)}
                      className={`border-b border-current/10 ${
                        !isWorking ? 'bg-black/3' : ''
                      } ${canCreate ? 'cursor-pointer hover:bg-[#E85D3F]/5' : ''}`}
                      style={{ height: `${hourHeight}px` }}
                    />
                  );
                })}

                {isToday &&
                  nowTopPx >= 0 &&
                  nowTopPx <= HOURS.length * hourHeight && (
                    <div
                      className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                      style={{ top: `${nowTopPx}px` }}
                    >
                      <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-[#E85D3F]" />
                      <span className="h-0.5 flex-1 bg-[#E85D3F]" />
                    </div>
                  )}

                {dayTimedEvents.map((evt) => {
                  const startMin = timeToMinutes(evt.startTime);
                  const endMin = Math.max(
                    timeToMinutes(evt.endTime),
                    startMin + 30
                  );
                  const top = Math.max(
                    0,
                    ((startMin - GRID_START_MINUTES) / 60) * hourHeight
                  );
                  const height = Math.max(
                    24,
                    ((endMin - startMin) / 60) * hourHeight
                  );
                  const bg = getEventColor(evt);

                  return (
                    <div
                      key={evt.id}
                      data-cursor="details"
                      draggable={canUpdate}
                      onDragStart={() => {
                        dragEventRef.current = evt;
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent(evt);
                      }}
                      className="group absolute left-1 right-1 z-10 cursor-pointer overflow-hidden rounded-lg px-2 py-1 text-left text-white shadow-xs transition-shadow hover:shadow-md"
                      style={{
                        top: `${top}px`,
                        height: `${height}px`,
                        backgroundColor: bg,
                      }}
                    >
                      <p className="truncate text-[11px] font-bold leading-tight">
                        {getDeptLabel(evt) && (
                          <span className="mr-1 rounded bg-black/20 px-1 py-0.5 font-mono text-[8.5px] uppercase tracking-wider">
                            {getDeptLabel(evt)}
                          </span>
                        )}
                        {evt.title}
                      </p>
                      <p className="truncate font-mono text-[9px] opacity-90">
                        {formatTimeDisplay(evt.startTime)} –{' '}
                        {formatTimeDisplay(evt.endTime)}
                      </p>
                      {canUpdate && (
                        <div
                          data-cursor="resize"
                          onMouseDown={(e) => handleStartResize(e, evt)}
                          className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize bg-black/0 group-hover:bg-white/25"
                          title="Drag to resize duration"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderPrintHeader = (title: string, subtitle: string) => (
    <div className="mb-4 hidden items-end justify-between border-b-2 border-[#171412] pb-2.5 print:flex">
      <div>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#E85D3F]">
          Cadence Calendar
        </p>
        <h1 className="font-display text-2xl font-bold text-[#171412]">
          {title}
        </h1>
      </div>
      <div className="text-right font-mono text-[10px] text-[#635B52]">
        <p className="font-semibold uppercase tracking-wider text-[#171412]">
          {subtitle}
        </p>
        <p>{preferences.timezone}</p>
      </div>
    </div>
  );

  const renderPrintLegend = () => (
    <div className="mt-3 hidden items-center justify-between border-t border-[#E4DDD0] pt-2 text-[10px] text-[#635B52] print:flex">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {calendars
          .filter((c) => c.isVisible)
          .map((cal) => (
            <span key={cal.id} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: cal.color }}
              />
              <span className="font-medium text-[#171412]">{cal.name}</span>
            </span>
          ))}
      </div>
      <span className="font-mono text-[9px] text-[#8C8275]">
        Printed from Cadence
      </span>
    </div>
  );

  const renderMonthGrid = (
    _year: number,
    monthIndex: number,
    days: Date[],
    monthEvents: DashboardEvent[]
  ) => (
    <div
      className={`overflow-x-auto rounded-2xl border shadow-2xs print:overflow-visible print:rounded-xl print:border-[#CFC5B4] print:bg-white print:text-[#171412] print:shadow-none ${surfaceClass}`}
    >
      <div className="min-w-160 print:min-w-0">
        <div
          className={`grid border-b border-current/10 print:border-[#CFC5B4] print:bg-[#FAF7F2] ${
            preferences.hideWeekends ? 'grid-cols-5' : 'grid-cols-7'
          }`}
        >
          {(preferences.hideWeekends
            ? ['MON', 'TUE', 'WED', 'THU', 'FRI']
            : preferences.weekStartsOn === 1
            ? ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
            : WEEKDAYS_SHORT
          ).map((d) => (
            <div
              key={d}
              className="py-2.5 text-center font-mono text-[11px] font-semibold text-[#8C8275]"
            >
              {d}
            </div>
          ))}
        </div>
        <div
          className={`grid ${
            preferences.hideWeekends ? 'grid-cols-5' : 'grid-cols-7'
          }`}
        >
          {days.map((day, idx) => {
            const ymd = formatYMD(day);
            const inMonth = day.getMonth() === monthIndex;
            const isToday = ymd === todayYMD;
            const dayEvents = monthEvents.filter((e) => e.eventDate === ymd);
            const dayTasks = tasks.filter(
              (t) => t.dueDate === ymd && !t.completed
            );

            const cols = preferences.hideWeekends ? 5 : 7;
            const isLastCol = (idx + 1) % cols === 0;
            const isLastRow = idx >= days.length - cols;

            return (
              <div
                key={idx}
                data-cursor={canCreate ? 'add' : undefined}
                onClick={() => openCreateAtSlot(ymd, 9)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnSlot(ymd)}
                className={`min-h-26 border-current/10 p-1.5 print:min-h-34 print:break-inside-avoid print:border-[#E4DDD0] ${
                  isLastCol ? 'border-r-0' : 'border-r'
                } ${isLastRow ? 'border-b-0' : 'border-b'} ${
                  canCreate ? 'cursor-pointer hover:bg-[#E85D3F]/5' : ''
                } ${!inMonth ? 'opacity-45' : ''}`}
              >
                <div className="flex justify-center">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                      isToday ? 'bg-[#E85D3F] text-white' : ''
                    }`}
                  >
                    {day.getDate()}
                  </span>
                </div>
                <div className="mt-1 space-y-1">
                  {dayEvents.map((evt, evtIdx) => (
                    <button
                      key={evt.id}
                      type="button"
                      data-cursor="details"
                      draggable={canUpdate}
                      onDragStart={() => {
                        dragEventRef.current = evt;
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent(evt);
                      }}
                      className={`w-full overflow-hidden rounded-md px-1.5 py-1 text-left text-[10px] leading-snug font-semibold text-white print:px-1.5 print:py-1 print:text-[9px] print:leading-tight ${
                        evtIdx >= 3 ? 'hidden print:block' : 'block'
                      }`}
                      style={{ backgroundColor: getEventColor(evt) }}
                      title={
                        evt.department
                          ? `${evt.department} — ${evt.title}`
                          : evt.title
                      }
                    >
                      {getDeptLabel(evt) && (
                        <div className="mb-0.5 flex items-center justify-between gap-1">
                          <span className="inline-block rounded bg-black/20 px-1 py-0.5 font-mono text-[8px] leading-none font-bold uppercase tracking-wider print:text-[7px]">
                            {getDeptLabel(evt)}
                          </span>
                          {evt.approvalStatus === 'pending' && (
                            <span className="rounded bg-black/20 px-1 py-0.5 font-mono text-[7.5px] leading-none uppercase">
                              Pending
                            </span>
                          )}
                        </div>
                      )}
                      <div className="wrap-break-word">{evt.title}</div>
                      <div className="mt-0.5 font-mono text-[8.5px] font-medium tracking-tight opacity-90 print:text-[7.5px] print:leading-tight">
                        {evt.isAllDay
                          ? 'All day'
                          : `${formatTimeDisplay(
                              evt.startTime
                            )}–${formatTimeDisplay(evt.endTime)}`}
                      </div>
                    </button>
                  ))}
                  {dayTasks.slice(0, 1).map((t) => (
                    <div
                      key={t.id}
                      className="truncate rounded border border-[#2A6F5B]/40 bg-[#E9F3EF] px-1.5 py-0.5 text-[10px] font-medium text-[#1F5444]"
                    >
                      ✓ {t.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <p className="px-1 font-mono text-[10px] font-semibold text-[#8C8275] print:hidden">
                      +{dayEvents.length - 3} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Google Calendar Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-2xs print:hidden ${surfaceClass}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            className="rounded-xl p-2 text-[#8C8275] hover:text-[#E85D3F]"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={handleToday}
            className="rounded-xl border border-current/15 px-3 py-1.5 text-xs font-semibold hover:bg-[#E85D3F]/10"
          >
            Today
          </button>

          <div className="flex items-center">
            <button
              type="button"
              onClick={handlePrev}
              className="rounded-lg p-1.5 text-[#8C8275] hover:text-[#E85D3F]"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="rounded-lg p-1.5 text-[#8C8275] hover:text-[#E85D3F]"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="font-display text-lg font-bold sm:text-xl">
            {headerTitle}
          </h2>

          {/* Jump to any date */}
          <CustomDatePicker
            value={formatYMD(currentDate)}
            onChange={(ymd) => handleJumpToDate(parseYMD(ymd))}
            isDark={isDark}
            className="w-34"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              className="w-36 rounded-xl border border-current/15 bg-transparent py-1.5 pl-8 pr-2.5 text-xs focus:border-[#E85D3F] focus:outline-none sm:w-44"
            />
          </div>

          {/* Timezone quick selector */}
          <CustomSelect
            value={preferences.timezone}
            options={TIMEZONES}
            onChange={(tz) => onUpdatePreferences({ timezone: tz })}
            icon={<Globe className="h-3.5 w-3.5 shrink-0 text-[#8C8275]" />}
            isDark={isDark}
            className="hidden xl:block"
          />

          {/* Views Switcher */}
          <div className="grid w-full grid-cols-3 gap-1 rounded-xl border border-current/15 p-1 text-xs font-semibold sm:flex sm:w-auto sm:items-center sm:gap-0">
            {(
              ['day', 'week', 'month', 'year', 'schedule', 'custom'] as CalendarView[]
            ).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setView(v);
                  scrollToCalendarOnMobile();
                }}
                className={`rounded-lg px-2 py-1 text-center capitalize transition-all ${
                  view === v
                    ? 'bg-[#E85D3F] text-white'
                    : 'text-[#8C8275] hover:text-[#E85D3F]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {view === 'custom' && (
            <CustomSelect
              value={String(customDaysCount)}
              options={[2, 3, 4, 5, 6].map((n) => ({
                value: String(n),
                label: `${n} Days`,
              }))}
              onChange={(val) => setCustomDaysCount(Number(val))}
              isDark={isDark}
              align="left"
              className="w-28"
            />
          )}

          <button
            type="button"
            onClick={() => setFiltersOpen((p) => !p)}
            className={`rounded-xl border p-2 transition-colors ${
              filtersOpen
                ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                : 'border-current/15 text-[#8C8275] hover:text-[#E85D3F]'
            }`}
            aria-label="Toggle advanced filters"
            title="Advanced Filters"
          >
            <Filter className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="rounded-xl border border-current/15 p-2 text-[#8C8275] hover:text-[#E85D3F]"
            aria-label="Calendar settings and Google sync"
            title="Settings & Google Sync"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !notificationsOpen;
              setNotificationsOpen(next);
              if (next && window.innerWidth < 1024) {
                requestAnimationFrame(() => {
                  notificationsPanelRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                });
              }
            }}
            className={`relative rounded-xl border p-2 ${
              notificationsOpen
                ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                : 'border-current/15 text-[#8C8275] hover:text-[#E85D3F]'
            }`}
            aria-label="Toggle notifications"
          >
            <Bell className="h-4 w-4" />
            {visibleEvents.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#2A6F5B]" />
            )}
          </button>
        </div>
      </div>

      {/* Advanced Filters Bar */}
      <AdvancedFiltersBar
        isOpen={filtersOpen}
        filters={filters}
        calendars={calendars}
        savedPresets={savedPresets}
        isDark={isDark}
        onChangeFilters={setFilters}
        onClearAll={() => setFilters(EMPTY_FILTERS)}
        onSavePreset={(name) => onSaveFilterPreset(name, filters)}
        onDeletePreset={onDeleteFilterPreset}
        onClose={() => setFiltersOpen(false)}
      />

      {/* Department Quick-Filter Bar */}
      {departments.length > 0 && (
        <div
          className={`flex flex-wrap items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 shadow-2xs print:hidden ${surfaceClass}`}
        >
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C8275]">
            Department:
          </span>
          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, department: '' }))}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              filters.department === ''
                ? 'bg-[#171412] text-white'
                : 'border border-current/15 text-[#635B52] hover:text-[#E85D3F]'
            }`}
          >
            All Departments
          </button>
          {departments.map((dept) => {
            const active =
              filters.department.toLowerCase() === dept.name.toLowerCase();
            const isOwn =
              dept.name.toLowerCase() === userDepartment.toLowerCase();
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    department: active ? '' : dept.name,
                  }))
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-white shadow-xs'
                    : 'border border-current/15 text-[#635B52] hover:border-current/30'
                }`}
                style={active ? { backgroundColor: dept.color } : undefined}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: active ? '#ffffff' : dept.color,
                  }}
                />
                <span>{dept.name}</span>
                {isOwn && (
                  <span
                    className={`font-mono text-[9px] uppercase ${
                      active ? 'opacity-90' : 'text-[#E85D3F]'
                    }`}
                  >
                    (My Dept)
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Conflict Warning or Undo Toast */}
      {conflictWarning && (
        <div className="flex items-center justify-between rounded-xl border border-[#F0DEC0] bg-[#FDF7EE] px-4 py-2.5 text-xs font-medium text-[#9A5814]">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#D9822B]" />
            {conflictWarning}
          </span>
          <button
            type="button"
            onClick={() => setConflictWarning(null)}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {undoAction && (
        <div className="flex items-center justify-between rounded-xl bg-[#171412] px-4 py-2.5 text-xs text-white shadow-md">
          <span>{undoAction.label}</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                const fn = undoAction.undo;
                setUndoAction(null);
                await fn();
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#E85D3F] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={() => setUndoAction(null)}
              className="text-[#8C8275]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main 3-Pane Workspace */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {sidebarOpen && (
          <div className="print:hidden">
          <CalendarSidebar
            key={`${currentDate.getFullYear()}-${currentDate.getMonth()}`}
            selectedDate={currentDate}
            todayYMD={todayYMD}
            weekStartsOn={preferences.weekStartsOn}
            calendars={calendars}
            eventDates={visibleEventDates}
            canCreate={canCreateOrSubmit}
            showTasksPanel={tasksOpen}
            isDark={isDark}
            onSelectDate={handleJumpToDate}
            onOpenCreate={() => openCreateAtSlot(formatYMD(currentDate), 9)}
            onCreateCalendar={onCreateCalendar}
            onDeleteCalendar={onDeleteCalendar}
            onToggleCalendar={(id) => {
              const cal = calendars.find((c) => c.id === id);
              if (cal) void onToggleCalendar(cal);
            }}
            onChangeCalendarColor={(id, color) =>
              void onChangeCalendarColor(id, color)
            }
            onOpenShareCalendar={(cal) => setShareCal(cal)}
            onToggleTasksPanel={() => {
              const next = !tasksOpen;
              setTasksOpen(next);
              if (next && window.innerWidth < 1024) {
                requestAnimationFrame(() => {
                  tasksPanelRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                });
              }
            }}
          />
          </div>
        )}

        <div
          ref={mainCalendarRef}
          className={`min-w-0 flex-1 scroll-mt-20 ${
            printMonths ? 'print:hidden' : ''
          }`}
        >
          <div className="mb-4 hidden items-end justify-between border-b-2 border-[#171412] pb-2.5 print:flex">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#E85D3F]">
                Cadence Calendar
              </p>
              <h1 className="font-display text-2xl font-bold text-[#171412]">
                {headerTitle}
              </h1>
            </div>
            <div className="text-right font-mono text-[10px] text-[#635B52]">
              <p className="font-semibold uppercase tracking-wider text-[#171412]">
                {view} view
              </p>
              <p>{preferences.timezone}</p>
            </div>
          </div>
          {view === 'day' && renderTimeGrid([currentDate])}
          {view === 'week' && renderTimeGrid(weekDays)}
          {view === 'custom' && renderTimeGrid(customDays)}

          {view === 'month' &&
            renderMonthGrid(
              currentDate.getFullYear(),
              currentDate.getMonth(),
              monthDays,
              visibleEvents
            )}

          {view === 'schedule' && (
            <div
              className={`space-y-2 rounded-2xl border p-5 print:border-[#CFC5B4] print:bg-white print:text-[#171412] ${surfaceClass}`}
            >
              <h3 className="font-display text-base font-bold">
                Chronological Schedule
              </h3>
              {visibleEvents.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#8C8275]">
                  No events match your current filters.
                </p>
              ) : (
                visibleEvents.map((evt) => (
                  <button
                    key={evt.id}
                    type="button"
                    data-cursor="details"
                    onClick={() => setSelectedEvent(evt)}
                    className="flex w-full items-center justify-between rounded-xl border border-current/10 px-4 py-3 text-left transition-colors hover:bg-[#E85D3F]/5 print:break-inside-avoid print:border-[#E4DDD0]"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: getEventColor(evt) }}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold">{evt.title}</p>
                          {evt.department && (
                            <span className="rounded-full border border-current/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#635B52]">
                              {evt.department}
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[11px] text-[#8C8275]">
                          {evt.eventDate} ·{' '}
                          {evt.isAllDay
                            ? 'All Day'
                            : `${formatTimeDisplay(
                                evt.startTime
                              )} – ${formatTimeDisplay(evt.endTime)}`}
                          {evt.location && ` · ${evt.location}`}
                        </p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {view === 'year' && (
            <div
              className={`grid grid-cols-1 gap-4 rounded-2xl border p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 print:grid-cols-3 print:gap-2.5 print:border-[#CFC5B4] print:bg-white print:p-3 print:text-[#171412] ${surfaceClass}`}
            >
              {MONTH_NAMES.map((mName, mIdx) => {
                const days = getMonthGridDays(
                  currentDate.getFullYear(),
                  mIdx,
                  preferences.weekStartsOn
                );
                return (
                  <div
                    key={mName}
                    className="rounded-xl border border-current/10 p-3 print:break-inside-avoid print:border-[#E4DDD0] print:p-2"
                  >
                    <h4 className="mb-2 font-display text-xs font-bold">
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
                                ? 'hover:bg-[#E85D3F]/15'
                                : 'opacity-30'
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

          {renderPrintLegend()}
        </div>

        {printMonths && (
          <div className="hidden w-full print:block">
            {printMonths.map((mIdx, pageIdx) => {
              const year = currentDate.getFullYear();
              const days = getMonthGridDays(
                year,
                mIdx,
                preferences.weekStartsOn
              );
              const filteredDays = preferences.hideWeekends
                ? days.filter((d) => d.getDay() !== 0 && d.getDay() !== 6)
                : days;
              return (
                <div
                  key={`${year}-${mIdx}`}
                  className={
                    pageIdx < printMonths.length - 1
                      ? 'print:break-after-page'
                      : ''
                  }
                >
                  {renderPrintHeader(
                    `${MONTH_NAMES[mIdx]} ${year}`,
                    'month view'
                  )}
                  {renderMonthGrid(year, mIdx, filteredDays, printYearEvents)}
                  {renderPrintLegend()}
                </div>
              );
            })}
          </div>
        )}

        <div ref={tasksPanelRef} className="scroll-mt-20 print:hidden">
          <TasksPanel
            isOpen={tasksOpen}
            tasks={tasks}
            isDark={isDark}
            onClose={() => setTasksOpen(false)}
            onCreateTask={onCreateTask}
            onToggleTask={onToggleTask}
            onDeleteTask={onDeleteTask}
          />
        </div>

        <div ref={notificationsPanelRef} className="scroll-mt-20 print:hidden">
          <NotificationsPanel
            isOpen={notificationsOpen}
            events={visibleEvents}
            calendars={calendars.map((c) => ({
              ...c,
              id: c.category,
              label: c.name,
              group: c.groupType === 'shared' ? 'other' : c.groupType,
              visible: c.isVisible,
            }))}
            notifications={notifications}
            onMarkAllRead={onMarkAllNotificationsRead}
            onClose={() => setNotificationsOpen(false)}
            onSelectEvent={(evt) => setSelectedEvent(evt)}
          />
        </div>
      </div>

      {/* Modals */}
      <EventDetailsModal
        event={selectedEvent}
        calendarColor={
          selectedEvent
            ? calendarByCategory.get(selectedEvent.category)?.color ?? '#E85D3F'
            : '#E85D3F'
        }
        calendarLabel={
          selectedEvent
            ? calendarByCategory.get(selectedEvent.category)?.name ?? 'Calendar'
            : 'Calendar'
        }
        canCreate={
          selectedEvent ? canModifyEvent(selectedEvent) && canCreate : false
        }
        canUpdate={selectedEvent ? canModifyEvent(selectedEvent) : false}
        canDelete={
          selectedEvent
            ? isCentralAdmin ||
              (canDelete &&
                canApprove &&
                selectedEvent.department.toLowerCase() ===
                  userDepartment.toLowerCase()) ||
              (selectedEvent.createdBy === userId &&
                selectedEvent.approvalStatus === 'pending')
            : false
        }
        canApprove={
          selectedEvent
            ? canApprove &&
              (isCentralAdmin ||
                selectedEvent.department.toLowerCase() ===
                  userDepartment.toLowerCase())
            : false
        }
        onReview={onReviewEvent}
        onClose={() => setSelectedEvent(null)}
        onEdit={(evt) => {
          setSelectedEvent(null);
          setEditingEvent(evt);
          setFormModalOpen(true);
        }}
        onDuplicate={async (id) => {
          setSelectedEvent(null);
          await onDuplicateEvent(id);
        }}
        onDelete={() => {
          if (selectedEvent) {
            setConfirmDeleteEvent(selectedEvent);
            setSelectedEvent(null);
          }
        }}
        onRsvp={async (eventId, status) => {
          await onRsvpEvent(eventId, status);
          setSelectedEvent(null);
        }}
      />

      {formModalOpen && (
        <EventFormModal
          isOpen={formModalOpen}
          editingEvent={editingEvent}
          initialDate={draftDate}
          initialStartTime={draftStartTime}
          initialEndTime={draftEndTime}
          calendars={calendars}
          departments={departments}
          userDepartment={userDepartment}
          isCentralAdmin={isCentralAdmin}
          isSubmissionMode={!isCentralAdmin && !canApprove}
          token={token}
          onClose={() => setFormModalOpen(false)}
          onSave={handleSaveEvent}
        />
      )}

      <ShareCalendarModal
        calendar={shareCal}
        token={token}
        onClose={() => setShareCal(null)}
      />

      <SettingsAndSyncModal
        isOpen={settingsOpen}
        preferences={preferences}
        googleIntegration={googleIntegration}
        token={token}
        currentYear={currentDate.getFullYear()}
        currentMonth={currentDate.getMonth()}
        onClose={() => setSettingsOpen(false)}
        onUpdatePreferences={onUpdatePreferences}
        onResetPreferences={onResetPreferences}
        onImportIcsSuccess={onRefreshAll}
        onGoogleSyncChange={onRefreshAll}
        onPrintMonths={handlePrintMonths}
      />

      <ConfirmDeleteModal
        isOpen={confirmDeleteEvent !== null}
        title="Delete Event?"
        description={
          confirmDeleteEvent
            ? `Are you sure you want to delete "${confirmDeleteEvent.title}"?`
            : ''
        }
        confirmLabel="Delete Event"
        isDark={isDark}
        onCancel={() => setConfirmDeleteEvent(null)}
        onConfirm={() => {
          const target = confirmDeleteEvent;
          setConfirmDeleteEvent(null);
          if (target) void handleDeleteWithUndo(target);
        }}
      />
    </div>
  );
};
