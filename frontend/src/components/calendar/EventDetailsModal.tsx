import React from 'react';
import {
  X,
  Pencil,
  Trash2,
  MapPin,
  AlignLeft,
  Calendar as CalendarIcon,
  Clock,
} from 'lucide-react';
import type { DashboardEvent } from '../../types/dashboard';
import { formatTimeDisplay, parseYMD } from '../../utils/calendarUtils';

interface EventDetailsModalProps {
  event: DashboardEvent | null;
  calendarColor: string;
  calendarLabel: string;
  canUpdate: boolean;
  canDelete: boolean;
  onClose: () => void;
  onEdit: (event: DashboardEvent) => void;
  onDelete: (id: string) => void;
}

export const EventDetailsModal: React.FC<EventDetailsModalProps> = ({
  event,
  calendarColor,
  calendarLabel,
  canUpdate,
  canDelete,
  onClose,
  onEdit,
  onDelete,
}) => {
  if (!event) return null;

  const displayColor = event.color || calendarColor;
  const dateObj = parseYMD(event.eventDate);
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-2xl">
        {/* Top Action Icons (Google Calendar style) */}
        <div className="flex items-center justify-end gap-1">
          {canUpdate && (
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="rounded-lg p-2 text-[#635B52] transition-colors hover:bg-[#F2EDE4] hover:text-[#171412]"
              aria-label="Edit event"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete(event.id)}
              className="rounded-lg p-2 text-[#B83B20] transition-colors hover:bg-[#FCEEE9]"
              aria-label="Delete event"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#635B52] transition-colors hover:bg-[#F2EDE4] hover:text-[#171412]"
            aria-label="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Event Title & Time */}
        <div className="mt-1 flex items-start gap-3.5">
          <span
            className="mt-1.5 h-3.5 w-3.5 shrink-0 rounded-sm"
            style={{ backgroundColor: displayColor }}
          />
          <div>
            <h3 className="font-display text-xl font-bold text-[#171412]">
              {event.title}
            </h3>
            <p className="mt-1 text-xs font-medium text-[#635B52]">
              {formattedDate}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs text-[#635B52]">
              <Clock className="h-3 w-3" />
              {event.isAllDay
                ? 'All day'
                : `${formatTimeDisplay(event.startTime)} – ${formatTimeDisplay(
                    event.endTime
                  )}`}
            </p>
          </div>
        </div>

        {/* Details Rows */}
        <div className="mt-5 space-y-3 border-t border-[#EFE9DE] pt-4 text-sm text-[#171412]">
          {event.location && (
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8C8275]" />
              <span>{event.location}</span>
            </div>
          )}

          {event.description && (
            <div className="flex items-start gap-3">
              <AlignLeft className="mt-0.5 h-4 w-4 shrink-0 text-[#8C8275]" />
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#635B52]">
                {event.description}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3">
            <CalendarIcon className="h-4 w-4 shrink-0 text-[#8C8275]" />
            <span className="text-xs font-medium text-[#635B52]">
              {calendarLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
