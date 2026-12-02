export type EventCategory = 'work' | 'college' | 'meetings' | 'personal';

export interface CalendarEvent {
  id: string;
  title: string;
  time: string;
  duration: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  category: EventCategory;
  location?: string;
  syncedFromGoogle?: boolean;
}

export interface PreviewTask {
  id: string;
  title: string;
  due: string;
  category: EventCategory;
  completed: boolean;
}

export const CATEGORY_STYLES: Record<
  EventCategory,
  {
    label: string;
    badgeBg: string;
    badgeText: string;
    cardBg: string;
    cardBorder: string;
    dot: string;
  }
> = {
  work: {
    label: 'Work',
    badgeBg: 'bg-[#EBF0FA]',
    badgeText: 'text-[#1E4193]',
    cardBg: 'bg-[#F3F6FC]',
    cardBorder: 'border-[#D4DFEE]',
    dot: 'bg-[#2B59C3]',
  },
  college: {
    label: 'College',
    badgeBg: 'bg-[#FDF4E7]',
    badgeText: 'text-[#9A5814]',
    cardBg: 'bg-[#FDF7EE]',
    cardBorder: 'border-[#F0DEC0]',
    dot: 'bg-[#D9822B]',
  },
  meetings: {
    label: 'Meetings',
    badgeBg: 'bg-[#E9F3EF]',
    badgeText: 'text-[#1F5444]',
    cardBg: 'bg-[#F1F8F5]',
    cardBorder: 'border-[#CBE2D8]',
    dot: 'bg-[#2A6F5B]',
  },
  personal: {
    label: 'Personal',
    badgeBg: 'bg-[#FCEEE9]',
    badgeText: 'text-[#B83B20]',
    cardBg: 'bg-[#FDF3F0]',
    cardBorder: 'border-[#F3D2C9]',
    dot: 'bg-[#E85D3F]',
  },
};

export const SAMPLE_EVENTS: CalendarEvent[] = [
  {
    id: '1',
    title: 'CS 301: Algorithms Lecture',
    time: '09:00 AM',
    duration: '1h 15m',
    day: 'Mon',
    category: 'college',
    location: 'Hall 204',
    syncedFromGoogle: true,
  },
  {
    id: '2',
    title: 'Product Design Sync',
    time: '11:00 AM',
    duration: '45m',
    day: 'Mon',
    category: 'meetings',
    location: 'Google Meet',
    syncedFromGoogle: true,
  },
  {
    id: '3',
    title: 'Sprint Planning & Specs',
    time: '10:00 AM',
    duration: '1h 30m',
    day: 'Tue',
    category: 'work',
    location: 'Studio B',
  },
  {
    id: '4',
    title: 'Evening Run & Meal Prep',
    time: '05:30 PM',
    duration: '1h',
    day: 'Tue',
    category: 'personal',
    location: 'Riverside Park',
  },
  {
    id: '5',
    title: 'HCI Research Lab',
    time: '09:30 AM',
    duration: '2h',
    day: 'Wed',
    category: 'college',
    location: 'Innovation Wing',
    syncedFromGoogle: true,
  },
  {
    id: '6',
    title: '1:1 Mentor Check-in',
    time: '02:00 PM',
    duration: '30m',
    day: 'Wed',
    category: 'meetings',
    location: 'Zoom',
  },
  {
    id: '7',
    title: 'Frontend Architecture Review',
    time: '11:00 AM',
    duration: '1h',
    day: 'Thu',
    category: 'work',
    location: 'Linear Room',
    syncedFromGoogle: true,
  },
  {
    id: '8',
    title: 'Study Group: Systems',
    time: '03:30 PM',
    duration: '1h 30m',
    day: 'Thu',
    category: 'college',
    location: 'Library 3F',
  },
  {
    id: '9',
    title: 'Weekly Demo & Retro',
    time: '10:30 AM',
    duration: '1h',
    day: 'Fri',
    category: 'meetings',
    location: 'Google Meet',
    syncedFromGoogle: true,
  },
  {
    id: '10',
    title: 'Coffee with Maya',
    time: '04:00 PM',
    duration: '1h',
    day: 'Fri',
    category: 'personal',
    location: 'Blue Bottle',
  },
];

export const SAMPLE_TASKS: PreviewTask[] = [
  {
    id: 't1',
    title: 'Submit CS 301 Problem Set 4',
    due: 'Today, 5:00 PM',
    category: 'college',
    completed: false,
  },
  {
    id: 't2',
    title: 'Finalize Q4 roadmap slides',
    due: 'Today, 3:00 PM',
    category: 'work',
    completed: true,
  },
  {
    id: 't3',
    title: 'Confirm Friday mentor agenda',
    due: 'Tomorrow, 10:00 AM',
    category: 'meetings',
    completed: false,
  },
  {
    id: 't4',
    title: 'Renew gym membership',
    due: 'Fri, 6:00 PM',
    category: 'personal',
    completed: false,
  },
];
