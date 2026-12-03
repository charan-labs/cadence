import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import type {
  CalendarSource,
  DashboardEvent,
  DashboardEventCategory,
} from '../../types/dashboard';
import { CALENDAR_COLOR_SWATCHES } from '../../utils/calendarUtils';

interface EventFormModalProps {
  isOpen: boolean;
  editingEvent: DashboardEvent | null;
  initialDate: string;
  initialStartTime: string;
  initialEndTime: string;
  calendars: CalendarSource[];
  onClose: () => void;
  onSave: (
    payload: Omit<DashboardEvent, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
    editingId?: string
  ) => Promise<void>;
}

export const EventFormModal: React.FC<EventFormModalProps> = ({
  isOpen,
  editingEvent,
  initialDate,
  initialStartTime,
  initialEndTime,
  calendars,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(editingEvent?.title ?? '');
  const [category, setCategory] = useState<DashboardEventCategory>(
    editingEvent?.category ?? 'college'
  );
  const [eventDate, setEventDate] = useState(
    editingEvent?.eventDate ?? initialDate
  );
  const [isAllDay, setIsAllDay] = useState(editingEvent?.isAllDay ?? false);
  const [startTime, setStartTime] = useState(
    editingEvent?.startTime ?? initialStartTime
  );
  const [endTime, setEndTime] = useState(
    editingEvent?.endTime ?? initialEndTime
  );
  const [color, setColor] = useState(editingEvent?.color ?? '');
  const [location, setLocation] = useState(editingEvent?.location ?? '');
  const [description, setDescription] = useState(
    editingEvent?.description ?? ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2) {
      setError('Event title must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          category,
          eventDate,
          isAllDay,
          startTime: isAllDay ? '00:00' : startTime,
          endTime: isAllDay ? '23:59' : endTime,
          color,
          location: location.trim(),
          description: description.trim(),
        },
        editingEvent?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#8C8275] hover:bg-[#F2EDE4] hover:text-[#171412]"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="font-display text-xl font-bold text-[#171412]">
          {editingEvent ? 'Edit Event' : 'Create Event'}
        </h3>

        {error && (
          <p className="mt-3 rounded-xl border border-[#F3D2C9] bg-[#FCEEE9] px-3 py-2 text-xs font-medium text-[#B83B20]">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add title (e.g., CS 301 Lecture, Campus Hackathon)"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#171412] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
                Calendar
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as DashboardEventCategory)
                }
                className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#171412] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none"
              >
                {calendars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
                Date
              </label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#171412] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none"
              />
            </div>
          </div>

          {/* All-day checkbox */}
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#171412]">
            <input
              type="checkbox"
              checked={isAllDay}
              onChange={(e) => setIsAllDay(e.target.checked)}
              className="h-4 w-4 rounded border-[#CFC5B4] accent-[#E85D3F]"
            />
            All-day event
          </label>

          {!isAllDay && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
                  Start Time
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#171412] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
                  End Time
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#171412] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Event Color Swatches */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
              Event Color (optional override)
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setColor('')}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  color === ''
                    ? 'border-[#171412] bg-[#171412] text-white'
                    : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52]'
                }`}
              >
                Calendar Default
              </button>
              {CALENDAR_COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  className="flex h-6 w-6 items-center justify-center rounded-full transition-transform hover:scale-110"
                  style={{ backgroundColor: swatch }}
                  aria-label={`Event color ${swatch}`}
                >
                  {color === swatch && <Check className="h-3.5 w-3.5 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Hall 204 / Google Meet"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#171412] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add description or notes..."
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#171412] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E4DDD0] px-4 py-2.5 text-sm font-medium text-[#171412] hover:bg-[#F2EDE4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#E85D3F] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#D44A2C] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
