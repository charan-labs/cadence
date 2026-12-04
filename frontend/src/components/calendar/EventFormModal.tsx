import React, { useState } from 'react';
import { X, Check, Clock, Link as LinkIcon, Plus, Trash2 } from 'lucide-react';
import type {
  CalendarSource,
  DashboardEvent,
  DashboardEventCategory,
  Department,
  EventAttachment,
  EventType,
  RecurrenceRule,
} from '../../types/dashboard';
import { CALENDAR_COLOR_SWATCHES } from '../../utils/calendarUtils';
import {
  CustomDatePicker,
  CustomSelect,
  CustomTimePicker,
} from '../ui/CustomPickers';

interface EventFormModalProps {
  isOpen: boolean;
  editingEvent: DashboardEvent | null;
  initialDate: string;
  initialStartTime: string;
  initialEndTime: string;
  calendars: CalendarSource[];
  departments: Department[];
  userDepartment: string;
  isCentralAdmin: boolean;
  isSubmissionMode: boolean;
  token: string;
  onClose: () => void;
  onSave: (
    payload: {
      calendarId: string;
      title: string;
      description: string;
      category: DashboardEventCategory;
      department: string;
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
    },
    editingId?: string
  ) => Promise<void>;
}

const REMINDER_OPTIONS = [
  { minutes: 5, label: '5m' },
  { minutes: 10, label: '10m' },
  { minutes: 30, label: '30m' },
  { minutes: 60, label: '1h' },
  { minutes: 1440, label: '1d' },
];

export const EventFormModal: React.FC<EventFormModalProps> = ({
  isOpen,
  editingEvent,
  initialDate,
  initialStartTime,
  initialEndTime,
  calendars,
  departments,
  userDepartment,
  isCentralAdmin,
  isSubmissionMode,
  token,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(editingEvent?.title ?? '');
  const [department, setDepartment] = useState(
    editingEvent?.department || userDepartment || departments[0]?.name || 'Computer Science'
  );
  const [category, setCategory] = useState<DashboardEventCategory>(
    editingEvent?.category ?? 'college'
  );
  const [eventType, setEventType] = useState<EventType>(
    editingEvent?.eventType ?? 'event'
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
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>(
    editingEvent?.recurrenceRule ?? 'none'
  );
  const [recurrenceInterval, setRecurrenceInterval] = useState(
    editingEvent?.recurrenceInterval ?? 1
  );
  const [reminders, setReminders] = useState<number[]>(
    editingEvent?.reminders ?? [10]
  );
  const [participantInput, setParticipantInput] = useState(
    editingEvent?.participants.map((p) => p.email).join(', ') ?? ''
  );
  const [attachments, setAttachments] = useState<EventAttachment[]>(
    editingEvent?.attachments ?? []
  );
  const [attLabel, setAttLabel] = useState('');
  const [attUrl, setAttUrl] = useState('');
  const [color, setColor] = useState(editingEvent?.color ?? '');
  const [location, setLocation] = useState(editingEvent?.location ?? '');
  const [description, setDescription] = useState(
    editingEvent?.description ?? ''
  );
  const [suggestedSlots, setSuggestedSlots] = useState<
    Array<{ startTime: string; endTime: string }>
  >([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleReminder = (mins: number) => {
    setReminders((prev) =>
      prev.includes(mins) ? prev.filter((m) => m !== mins) : [...prev, mins]
    );
  };

  const handleFindTime = async () => {
    const res = await fetch('/api/events/find-time', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        date: eventDate,
        durationMinutes: 60,
        participantEmails: participantInput
          .split(',')
          .map((e) => e.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        availableSlots: Array<{ startTime: string; endTime: string }>;
      };
      setSuggestedSlots(data.availableSlots);
    }
  };

  const addAttachment = () => {
    if (!attUrl.trim()) return;
    setAttachments((prev) => [
      ...prev,
      { label: attLabel.trim() || 'Attachment', url: attUrl.trim() },
    ]);
    setAttLabel('');
    setAttUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2) {
      setError('Event title must be at least 2 characters.');
      return;
    }

    const deptCal = calendars.find(
      (c) =>
        c.isDepartmentCalendar &&
        c.departmentName?.toLowerCase() === department.toLowerCase()
    );
    const matchingCal =
      deptCal ?? calendars.find((c) => c.category === category);
    setSaving(true);
    try {
      await onSave(
        {
          calendarId: matchingCal?.id ?? '',
          title: title.trim(),
          description: description.trim(),
          category,
          department,
          eventType,
          eventDate,
          isAllDay,
          startTime: isAllDay ? '00:00' : startTime,
          endTime: isAllDay ? '23:59' : endTime,
          color,
          location: location.trim(),
          attachments,
          recurrenceRule,
          recurrenceInterval,
          reminders,
          participantEmails: participantInput
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean),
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
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-6 text-[#171412] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#8C8275] hover:bg-[#F2EDE4]"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="font-display text-xl font-bold">
          {editingEvent
            ? 'Edit Event'
            : isSubmissionMode
            ? 'Submit Event for Approval'
            : 'Create Department Event'}
        </h3>

        {isSubmissionMode && !editingEvent && (
          <div className="mt-3 rounded-xl border border-[#F0D3B4] bg-[#FDF4EB] px-3.5 py-2.5 text-xs text-[#9A5212]">
            Submitting to <strong>{department}</strong>. Your department
            coordinator will review and approve this event before it appears to
            all departments.
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-xl border border-[#F3D2C9] bg-[#FCEEE9] px-3 py-2 text-xs font-medium text-[#B83B20]">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add title (e.g., CS 301 Lecture, Focus Block)"
            className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-4 py-3 text-sm font-medium focus:border-[#E85D3F] focus:bg-white focus:outline-none"
          />

          {/* Event Type Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['event', 'Event'],
                ['focus', 'Focus Time'],
                ['out_of_office', 'Out of Office'],
                ['working_location', 'Working Location'],
                ['appointment', 'Appointment Slot'],
              ] as Array<[EventType, string]>
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setEventType(t)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  eventType === t
                    ? 'bg-[#171412] text-white'
                    : 'border border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
                Department
              </label>
              {isCentralAdmin && departments.length > 0 ? (
                <CustomSelect
                  value={department}
                  onChange={setDepartment}
                  options={departments.map((d) => ({
                    value: d.name,
                    label: `${d.name} (${d.code})`,
                  }))}
                />
              ) : (
                <div className="rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#171412]">
                  {department}
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
                Calendar
              </label>
              <CustomSelect
                value={category}
                onChange={(val) => setCategory(val as DashboardEventCategory)}
                options={calendars
                  .filter((c) => !c.isDepartmentCalendar)
                  .map((c) => ({
                    value: c.category,
                    label: c.name,
                  }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
                Date
              </label>
              <CustomDatePicker value={eventDate} onChange={setEventDate} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
                Recurrence
              </label>
              <CustomSelect
                value={recurrenceRule}
                onChange={(val) => setRecurrenceRule(val as RecurrenceRule)}
                options={[
                  { value: 'none', label: 'Does not repeat' },
                  { value: 'daily', label: 'Daily' },
                  { value: 'weekly', label: 'Weekly' },
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'yearly', label: 'Yearly' },
                  { value: 'custom', label: 'Custom (every N days)' },
                ]}
              />
            </div>
          </div>

          {recurrenceRule === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <span>Repeat every</span>
              <input
                type="number"
                min={1}
                max={365}
                value={recurrenceInterval}
                onChange={(e) =>
                  setRecurrenceInterval(Math.max(1, Number(e.target.value)))
                }
                className="w-16 rounded-lg border border-[#E4DDD0] bg-[#FAF7F2] px-2 py-1 text-center font-mono"
              />
              <span>days</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={isAllDay}
                onChange={(e) => setIsAllDay(e.target.checked)}
                className="h-4 w-4 accent-[#E85D3F]"
              />
              All-day event
            </label>

            {!isAllDay && (
              <div className="flex items-center gap-2">
                <CustomTimePicker
                  value={startTime}
                  onChange={setStartTime}
                  className="w-24"
                />
                <span className="text-xs text-[#8C8275]">to</span>
                <CustomTimePicker
                  value={endTime}
                  onChange={setEndTime}
                  className="w-24"
                />
              </div>
            )}
          </div>

          {/* Participants & Find a Time */}
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
                Participants (comma-separated emails)
              </label>
              <button
                type="button"
                onClick={handleFindTime}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2B59C3] hover:underline"
              >
                <Clock className="h-3 w-3" />
                Find a time
              </button>
            </div>
            <input
              type="text"
              value={participantInput}
              onChange={(e) => setParticipantInput(e.target.value)}
              placeholder="alex@university.edu, maya@studio.io"
              className="mt-1 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2 text-xs"
            />
            {suggestedSlots.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestedSlots.map((slot) => (
                  <button
                    key={slot.startTime}
                    type="button"
                    onClick={() => {
                      setIsAllDay(false);
                      setStartTime(slot.startTime);
                      setEndTime(slot.endTime);
                    }}
                    className="rounded-lg border border-[#CBE2D8] bg-[#E9F3EF] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#1F5444] hover:bg-[#D5ECE3]"
                  >
                    {slot.startTime}–{slot.endTime}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Multiple Reminders */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
              Reminders
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {REMINDER_OPTIONS.map((opt) => {
                const active = reminders.includes(opt.minutes);
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => toggleReminder(opt.minutes)}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-medium ${
                      active
                        ? 'bg-[#2A6F5B] text-white'
                        : 'border border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52]'
                    }`}
                  >
                    {opt.label} before
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location & Color */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Hall 204 or Google Meet"
                className="mt-1 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
                Event Color
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setColor('')}
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    color === '' ? 'bg-[#171412] text-white' : 'bg-[#FAF7F2]'
                  }`}
                >
                  Auto
                </button>
                {CALENDAR_COLOR_SWATCHES.slice(0, 7).map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => setColor(sw)}
                    className="flex h-5 w-5 items-center justify-center rounded-full"
                    style={{ backgroundColor: sw }}
                  >
                    {color === sw && <Check className="h-3 w-3 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Attachments & Links */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#635B52]">
              Attachments &amp; Links
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={attLabel}
                onChange={(e) => setAttLabel(e.target.value)}
                placeholder="Label (e.g., Slides)"
                className="w-1/3 rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={attUrl}
                onChange={(e) => setAttUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={addAttachment}
                className="rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-2.5 text-xs font-semibold hover:bg-[#F2EDE4]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {attachments.length > 0 && (
              <div className="mt-2 space-y-1">
                {attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg bg-[#FAF7F2] px-2.5 py-1 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <LinkIcon className="h-3 w-3 text-[#2B59C3]" />
                      {att.label}: {att.url}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-[#B83B20]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description or notes..."
            className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2 text-xs"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E4DDD0] px-4 py-2 text-xs font-semibold hover:bg-[#F2EDE4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#E85D3F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D44A2C]"
            >
              {saving
                ? 'Saving...'
                : editingEvent
                ? 'Save Changes'
                : isSubmissionMode
                ? 'Submit for Approval'
                : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
