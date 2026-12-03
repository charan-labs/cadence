export const CALENDAR_COLOR_SWATCHES = [
  '#D9822B', // Marigold (College)
  '#2B59C3', // Cerulean (Work)
  '#2A6F5B', // Sage (Meetings)
  '#E85D3F', // Terracotta (Personal)
  '#7C3AED', // Violet
  '#0D9488', // Teal
  '#DB2777', // Berry
  '#4F46E5', // Indigo
  '#65A30D', // Olive
  '#52525B', // Graphite
];

export const DEFAULT_CALENDARS = [
  {
    id: 'college' as const,
    label: 'College Classes',
    group: 'my' as const,
    color: '#D9822B',
    visible: true,
  },
  {
    id: 'work' as const,
    label: 'Work & Sprints',
    group: 'my' as const,
    color: '#2B59C3',
    visible: true,
  },
  {
    id: 'meetings' as const,
    label: 'Team Meetings',
    group: 'my' as const,
    color: '#2A6F5B',
    visible: true,
  },
  {
    id: 'personal' as const,
    label: 'Personal & Life',
    group: 'my' as const,
    color: '#E85D3F',
    visible: true,
  },
  {
    id: 'clubs' as const,
    label: 'Campus Clubs',
    group: 'other' as const,
    color: '#7C3AED',
    visible: true,
  },
  {
    id: 'holidays' as const,
    label: 'Academic Holidays',
    group: 'other' as const,
    color: '#0D9488',
    visible: true,
  },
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

export function startOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() - copy.getDay()); // Sunday start like Google Calendar
  return copy;
}

export function getMonthGridDays(year: number, month: number): Date[] {
  const firstDay = new Date(year, month, 1);
  const start = startOfWeek(firstDay);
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
