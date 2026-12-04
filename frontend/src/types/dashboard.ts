export type DashboardEventCategory =
  | 'college'
  | 'work'
  | 'meetings'
  | 'personal'
  | 'clubs'
  | 'holidays';

export type EventType =
  | 'event'
  | 'focus'
  | 'out_of_office'
  | 'working_location'
  | 'appointment';

export type RecurrenceRule =
  | 'none'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'custom';

export interface EventAttachment {
  label: string;
  url: string;
}

export interface EventParticipant {
  id: string;
  email: string;
  status: 'pending' | 'accepted' | 'declined' | 'tentative';
}

export interface DashboardEvent {
  id: string;
  calendarId: string;
  title: string;
  description: string;
  category: DashboardEventCategory;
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
  googleEventId: string;
  status: 'upcoming' | 'completed' | 'cancelled';
  department: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  reviewedBy: string;
  reviewedAt: string;
  rejectionReason: string;
  organizerName: string;
  participants: EventParticipant[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  department?: string;
  actionType: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  previousValues: Record<string, unknown>;
  updatedValues: Record<string, unknown>;
  createdAt: string;
}

export interface CalendarFiltersState {
  dateFrom: string;
  dateTo: string;
  category: string;
  color: string;
  status: string;
  calendarId: string;
  organizer: string;
  participant: string;
  department: string;
}

export const EMPTY_FILTERS: CalendarFiltersState = {
  dateFrom: '',
  dateTo: '',
  category: '',
  color: '',
  status: '',
  calendarId: '',
  organizer: '',
  participant: '',
  department: '',
};

export interface SavedFilterPreset {
  id: string;
  name: string;
  filter: Partial<CalendarFiltersState>;
  createdAt: string;
}

export interface PersonDirectoryItem {
  id: string;
  fullName: string;
  username: string | null;
  email: string;
  department: string;
  role: string;
}

export interface PersonSchedule {
  person: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    department: string;
  };
  organizedEvents: Array<{
    id: string;
    title: string;
    category: string;
    status: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    isAllDay: boolean;
    location: string;
  }>;
  participatingEvents: Array<{
    id: string;
    title: string;
    category: string;
    status: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    isAllDay: boolean;
    location: string;
    rsvpStatus: string;
  }>;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  color: string;
  createdAt: string;
}

export interface CalendarSource {
  id: string;
  ownerId: string;
  name: string;
  category: DashboardEventCategory;
  color: string;
  groupType: 'my' | 'other' | 'shared' | 'department';
  isVisible: boolean;
  permissionLevel: string;
  isDepartmentCalendar?: boolean;
  departmentId?: string;
  departmentName?: string;
  sharedBy: string | null;
}

export interface CalendarShare {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  permissionLevel: 'view_only' | 'view_details' | 'make_changes' | 'manage_sharing';
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  notes: string;
  dueDate: string;
  dueTime: string;
  reminderMinutes: number;
  completed: boolean;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  weekStartsOn: 0 | 1;
  hideWeekends: boolean;
  showDeclined: boolean;
  density: 'comfortable' | 'compact';
  workingHoursStart: string;
  workingHoursEnd: string;
  timezone: string;
  browserNotifications: boolean;
  emailReminders: boolean;
  dailyAgenda: boolean;
  weeklyAgenda: boolean;
}

export interface GoogleIntegration {
  connected: boolean;
  googleEmail: string;
  calendarId: string;
  syncEnabled: boolean;
  lastSyncedAt: string;
  lastError: string;
}

export interface EmailNotification {
  id: string;
  recipientUserId: string;
  recipientEmail: string;
  subject: string;
  message: string;
  type: string;
  relatedEventId: string;
  isRead: boolean;
  emailStatus: string;
  createdAt: string;
}

export interface DepartmentReportRow {
  department: string;
  code: string;
  color: string;
  hodName: string;
  totalEvents: number;
  approvedEvents: number;
  pendingEvents: number;
  rejectedEvents: number;
  memberCount: number;
}

export interface DashboardAnalytics {
  totalEvents: number;
  todayEvents: number;
  monthEvents: number;
  byCategory: Record<string, number>;
  totalTasks: number;
  completedTasks: number;
  recentEvents: Array<{
    id: string;
    title: string;
    category: string;
    eventDate: string;
    startTime: string;
    updatedAt: string;
  }>;
  collegeSummary?: {
    totalApproved: number;
    totalPending: number;
    totalRejected: number;
    totalDepartments: number;
    verifiedUsers: number;
    pendingUsers: number;
  };
  departmentReports?: DepartmentReportRow[];
}

export interface ManagedUser {
  id: string;
  fullName: string;
  username: string | null;
  email: string;
  department: string;
  designation: string;
  isVerified: boolean;
  roleId: string;
  role: string;
  roleRank: number;
  isProtected: boolean;
  createdAt: string;
}

export interface RoleDefinition {
  id: string;
  name: string;
  rank: number;
  isProtected: boolean;
  permissionIds: string[];
}

export interface PermissionDefinition {
  id: string;
  key: string;
  description: string;
}
