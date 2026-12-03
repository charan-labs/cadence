export type DashboardEventCategory =
  | 'college'
  | 'work'
  | 'meetings'
  | 'personal'
  | 'clubs'
  | 'holidays';

export interface DashboardEvent {
  id: string;
  title: string;
  description: string;
  category: DashboardEventCategory;
  eventDate: string;
  startTime: string;
  endTime: string;
  isAllDay: boolean;
  color: string;
  location: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarSource {
  id: DashboardEventCategory;
  label: string;
  group: 'my' | 'other';
  color: string;
  visible: boolean;
}

export interface ManagedUser {
  id: string;
  fullName: string;
  username: string | null;
  email: string;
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
