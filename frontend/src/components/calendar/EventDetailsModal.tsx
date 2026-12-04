import React from 'react';
import {
  X,
  Pencil,
  Trash2,
  MapPin,
  AlignLeft,
  Calendar as CalendarIcon,
  Clock,
  Copy,
  Repeat,
  Bell,
  Link as LinkIcon,
  ExternalLink,
  Users,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { DashboardEvent } from '../../types/dashboard';
import { formatTimeDisplay, parseYMD } from '../../utils/calendarUtils';

interface EventDetailsModalProps {
  event: DashboardEvent | null;
  calendarColor: string;
  calendarLabel: string;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canApprove: boolean;
  onClose: () => void;
  onEdit: (event: DashboardEvent) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onReview?: (
    eventId: string,
    decision: 'approved' | 'rejected',
    reason?: string
  ) => Promise<void>;
  onRsvp: (
    eventId: string,
    status: 'accepted' | 'declined' | 'tentative'
  ) => void;
}

export const EventDetailsModal: React.FC<EventDetailsModalProps> = ({
  event,
  calendarColor,
  calendarLabel,
  canCreate,
  canUpdate,
  canDelete,
  canApprove,
  onClose,
  onEdit,
  onDuplicate,
  onDelete,
  onReview,
  onRsvp,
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

  const mapsUrl = event.location
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        event.location
      )}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 text-[#171412] shadow-2xl">
        <div className="flex items-center justify-end gap-1">
          {canCreate && (
            <button
              type="button"
              onClick={() => onDuplicate(event.id)}
              className="rounded-lg p-2 text-[#635B52] hover:bg-[#F2EDE4]"
              aria-label="Duplicate event"
            >
              <Copy className="h-4 w-4" />
            </button>
          )}
          {canUpdate && (
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="rounded-lg p-2 text-[#635B52] hover:bg-[#F2EDE4]"
              aria-label="Edit event"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete(event.id)}
              className="rounded-lg p-2 text-[#B83B20] hover:bg-[#FCEEE9]"
              aria-label="Delete event"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#635B52] hover:bg-[#F2EDE4]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-1 flex items-start gap-3.5">
          <span
            className="mt-1.5 h-3.5 w-3.5 shrink-0 rounded-sm"
            style={{ backgroundColor: displayColor }}
          />
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[#F2EDE4] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#635B52]">
                {event.eventType.replace(/_/g, ' ')}
              </span>
              {event.department && (
                <span className="rounded-full border border-[#D4DFEE] bg-[#EBF0FA] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1E4193]">
                  {event.department}
                </span>
              )}
              {event.approvalStatus === 'pending' && (
                <span className="rounded-full border border-[#F0D3B4] bg-[#FDF4EB] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#9A5212]">
                  Pending Approval
                </span>
              )}
              {event.approvalStatus === 'rejected' && (
                <span className="rounded-full border border-[#F3D2C9] bg-[#FCEEE9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B83B20]">
                  Rejected
                </span>
              )}
            </div>
            <h3 className="mt-1 font-display text-xl font-bold">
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

        <div className="mt-5 space-y-3 border-t border-[#EFE9DE] pt-4 text-sm">
          {canApprove &&
            event.approvalStatus === 'pending' &&
            onReview && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#F0D3B4] bg-[#FDF4EB] p-3">
                <span className="text-xs font-semibold text-[#9A5212]">
                  Awaiting coordinator approval
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void onReview(event.id, 'approved')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#2A6F5B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#215747]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void onReview(event.id, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F3D2C9] bg-[#FCEEE9] px-2.5 py-1 text-xs font-semibold text-[#B83B20] hover:bg-[#F9DDD5]"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            )}
          {event.recurrenceRule !== 'none' && (
            <div className="flex items-center gap-3 text-xs text-[#635B52]">
              <Repeat className="h-4 w-4 text-[#8C8275]" />
              <span className="capitalize">
                Repeats {event.recurrenceRule}
                {event.recurrenceRule === 'custom'
                  ? ` (every ${event.recurrenceInterval} days)`
                  : ''}
              </span>
            </div>
          )}

          {event.location && (
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8C8275]" />
                <span>{event.location}</span>
              </div>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#EBF0FA] px-2 py-1 text-[11px] font-semibold text-[#1E4193] hover:underline"
                >
                  Maps <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          {event.reminders.length > 0 && (
            <div className="flex items-center gap-3 text-xs text-[#635B52]">
              <Bell className="h-4 w-4 text-[#8C8275]" />
              <span>
                Reminders: {event.reminders.map((m) => `${m}m`).join(', ')} before
              </span>
            </div>
          )}

          {event.attachments.length > 0 && (
            <div className="space-y-1">
              {event.attachments.map((att, idx) => (
                <a
                  key={idx}
                  href={att.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-xs font-medium text-[#2B59C3] hover:underline"
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  {att.label}
                </a>
              ))}
            </div>
          )}

          {event.description && (
            <div className="flex items-start gap-3">
              <AlignLeft className="mt-0.5 h-4 w-4 shrink-0 text-[#8C8275]" />
              <p className="whitespace-pre-line text-xs leading-relaxed text-[#635B52]">
                {event.description}
              </p>
            </div>
          )}

          {event.participants.length > 0 && (
            <div className="space-y-1.5 border-t border-[#EFE9DE] pt-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#635B52]">
                <Users className="h-3.5 w-3.5" />
                Participants ({event.participants.length})
              </div>
              {event.participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="truncate">{p.email}</span>
                  <span className="rounded-full bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] capitalize text-[#635B52]">
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3 text-xs text-[#635B52]">
            <CalendarIcon className="h-4 w-4 shrink-0 text-[#8C8275]" />
            <span>{calendarLabel}</span>
          </div>
        </div>

        {/* RSVP Bar */}
        <div className="mt-5 flex items-center justify-between border-t border-[#EFE9DE] pt-4">
          <span className="text-xs font-semibold text-[#635B52]">Going?</span>
          <div className="flex gap-1.5">
            {(['accepted', 'tentative', 'declined'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => onRsvp(event.id, status)}
                className="rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] px-2.5 py-1 text-xs font-semibold capitalize hover:bg-[#171412] hover:text-white"
              >
                {status === 'accepted'
                  ? 'Yes'
                  : status === 'tentative'
                  ? 'Maybe'
                  : 'No'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
