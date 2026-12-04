import React from 'react';
import { Bell, X, Clock, MapPin, Mail } from 'lucide-react';
import type {
  CalendarSource,
  DashboardEvent,
  EmailNotification,
} from '../../types/dashboard';
import { formatTimeDisplay } from '../../utils/calendarUtils';

interface NotificationsPanelProps {
  isOpen: boolean;
  events: DashboardEvent[];
  calendars: CalendarSource[];
  notifications: EmailNotification[];
  onMarkAllRead: () => Promise<void>;
  onClose: () => void;
  onSelectEvent: (event: DashboardEvent) => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  isOpen,
  events,
  calendars,
  notifications,
  onMarkAllRead,
  onClose,
  onSelectEvent,
}) => {
  if (!isOpen) return null;

  const colorMap = new Map(calendars.map((c) => [c.id, c.color]));
  const upcoming = [...events].slice(0, 6);

  return (
    <aside className="w-full shrink-0 rounded-2xl border border-[#E4DDD0] bg-[#171412] p-4 text-[#FFFDF9] shadow-xl lg:w-72">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#E85D3F]" />
          <h3 className="font-display text-sm font-bold">Notifications</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-[#B8AFA3] hover:bg-white/10 hover:text-white"
          aria-label="Close notifications"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-3">
        {notifications.length > 0 && (
          <div className="space-y-2 border-b border-white/10 pb-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B8AFA3]">
                <Mail className="h-3 w-3 text-[#E85D3F]" />
                Email Alerts
              </span>
              {notifications.some((n) => !n.isRead) && (
                <button
                  type="button"
                  onClick={() => void onMarkAllRead()}
                  className="font-mono text-[10px] font-semibold text-[#E85D3F] hover:underline"
                >
                  Mark read
                </button>
              )}
            </div>
            {notifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-2.5 text-left ${
                  n.isRead
                    ? 'border-white/10 bg-white/5 opacity-75'
                    : 'border-[#E85D3F]/40 bg-[#E85D3F]/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-semibold text-[#FFFDF9]">
                    {n.subject}
                  </span>
                  <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#B8AFA3]">
                    {n.emailStatus}
                  </span>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-[#D8D0C5]">
                  {n.message}
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B8AFA3]">
          Upcoming Event Reminders
        </p>
        {upcoming.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#8C8275]">
            No upcoming notifications.
          </p>
        ) : (
          upcoming.map((evt) => {
            const c = evt.color || colorMap.get(evt.category) || '#E85D3F';
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() => onSelectEvent(evt)}
                className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-left transition-colors hover:bg-white/10"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: c }}
                  />
                  <span className="font-mono text-[10px] text-[#B8AFA3]">
                    {evt.eventDate}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-semibold text-[#FFFDF9]">
                  {evt.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#B8AFA3]">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="h-2.5 w-2.5" />
                    {evt.isAllDay
                      ? 'All day'
                      : `${formatTimeDisplay(evt.startTime)}`}
                  </span>
                  {evt.location && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="h-2.5 w-2.5" />
                      {evt.location}
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
