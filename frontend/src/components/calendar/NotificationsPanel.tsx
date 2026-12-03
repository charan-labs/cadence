import React from 'react';
import { Bell, X, Clock, MapPin } from 'lucide-react';
import type { CalendarSource, DashboardEvent } from '../../types/dashboard';
import { formatTimeDisplay } from '../../utils/calendarUtils';

interface NotificationsPanelProps {
  isOpen: boolean;
  events: DashboardEvent[];
  calendars: CalendarSource[];
  onClose: () => void;
  onSelectEvent: (event: DashboardEvent) => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  isOpen,
  events,
  calendars,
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

      <div className="mt-3 space-y-2.5">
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
