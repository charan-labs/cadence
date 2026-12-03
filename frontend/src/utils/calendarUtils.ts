import type { DashboardEvent } from '../types/dashboard';

export const CALENDAR_COLOR_SWATCHES = [
  '#D9822B',
  '#2B59C3',
  '#2A6F5B',
  '#E85D3F',
  '#7C3AED',
  '#0D9488',
  '#DB2777',
  '#4F46E5',
  '#65A30D',
  '#52525B',
];

export const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'IST (GMT+5:30)' },
  { value: 'UTC', label: 'UTC (GMT+0)' },
  { value: 'America/New_York', label: 'EST (GMT-5)' },
  { value: 'America/Los_Angeles', label: 'PST (GMT-8)' },
  { value: 'Europe/London', label: 'GMT/BST (London)' },
  { value: 'Asia/Tokyo', label: 'JST (GMT+9)' },
];

export function formatYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseYMD(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function startOfWeek(date: Date, weekStartsOn: 0 | 1 = 0): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diff = (day - weekStartsOn + 7) % 7;
  copy.setDate(copy.getDate() - diff);
  return copy;
}

export function getMonthGridDays(
  year: number,
  month: number,
  weekStartsOn: 0 | 1 = 0
): Date[] {
  const firstDay = new Date(year, month, 1);
  const start = startOfWeek(firstDay, weekStartsOn);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    days.push(addDays(start, i));
  }
  return days;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatHourLabel(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

export function formatTimeDisplay(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = hRaw || 0;
  const m = String(mRaw || 0).padStart(2, '0');
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

export function expandRecurringEvents(
  events: DashboardEvent[],
  rangeStartYMD: string,
  rangeEndYMD: string
): DashboardEvent[] {
  const result: DashboardEvent[] = [];
  const start = parseYMD(rangeStartYMD);
  const end = parseYMD(rangeEndYMD);

  for (const evt of events) {
    if (!evt.recurrenceRule || evt.recurrenceRule === 'none') {
      result.push(evt);
      continue;
    }

    let cursor = parseYMD(evt.eventDate);
    const interval = Math.max(1, evt.recurrenceInterval || 1);
    let safety = 0;

    while (cursor <= end && safety < 180) {
      safety++;
      if (cursor >= start) {
        result.push({
          ...evt,
          eventDate: formatYMD(cursor),
        });
      }

      if (evt.recurrenceRule === 'daily') {
        cursor = addDays(cursor, interval);
      } else if (evt.recurrenceRule === 'weekly') {
        cursor = addDays(cursor, 7 * interval);
      } else if (evt.recurrenceRule === 'monthly') {
        cursor = new Date(
          cursor.getFullYear(),
          cursor.getMonth() + interval,
          cursor.getDate()
        );
      } else if (evt.recurrenceRule === 'yearly') {
        cursor = new Date(
          cursor.getFullYear() + interval,
          cursor.getMonth(),
          cursor.getDate()
        );
      } else {
        // custom interval in days
        cursor = addDays(cursor, interval);
      }
    }
  }

  return result;
}
