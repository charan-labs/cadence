import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  KeyRound,
  LogOut,
  Shield,
  Users,
  AlertCircle,
  Loader2,
  History,
  UserCheck,
  CheckSquare,
  Building2,
} from 'lucide-react';
import type { AuthUser } from '../types/auth';
import type {
  CalendarFiltersState,
  CalendarSource,
  DashboardAnalytics,
  DashboardEvent,
  Department,
  EmailNotification,
  GoogleIntegration,
  ManagedUser,
  PermissionDefinition,
  RoleDefinition,
  SavedFilterPreset,
  TaskItem,
  UserPreferences,
} from '../types/dashboard';
import { DashboardCalendar } from '../components/DashboardCalendar';
import { UserManagementPanel } from '../components/UserManagementPanel';
import { PermissionsPanel } from '../components/PermissionsPanel';
import { AnalyticsPanel } from '../components/calendar/AnalyticsPanel';
import { ActivityLogsPanel } from '../components/ActivityLogsPanel';
import { PeopleSchedulesPanel } from '../components/PeopleSchedulesPanel';
import { ApprovalsPanel } from '../components/calendar/ApprovalsPanel';
import { DepartmentsPanel } from '../components/DepartmentsPanel';

interface DashboardPageProps {
  user: AuthUser;
  token: string;
  onBackHome: () => void;
  onLogout: () => void;
}

type DashboardTab =
  | 'calendar'
  | 'approvals'
  | 'departments'
  | 'people'
  | 'analytics'
  | 'logs'
  | 'users'
  | 'permissions';

const DEFAULT_PREFS: UserPreferences = {
  theme: 'light',
  weekStartsOn: 0,
  hideWeekends: false,
  showDeclined: true,
  density: 'comfortable',
  workingHoursStart: '09:00',
  workingHoursEnd: '17:00',
  timezone: 'Asia/Kolkata',
  browserNotifications: true,
  emailReminders: true,
  dailyAgenda: true,
  weeklyAgenda: false,
};

const DEFAULT_GOOGLE: GoogleIntegration = {
  connected: false,
  googleEmail: '',
  calendarId: 'primary',
  syncEnabled: false,
  lastSyncedAt: '',
  lastError: '',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  token,
  onBackHome,
  onLogout,
}) => {
  const canManageDepartments =
    user.role === 'Developer' ||
    user.role === 'Mgmt' ||
    user.permissions.includes('departments:manage');
  const isCentralAdmin = canManageDepartments;
  const canApprove =
    (isCentralAdmin || user.role === 'HOD') &&
    user.permissions.includes('events:approve');
  const canSubmit = user.permissions.includes('events:submit');
  const canReadUsers =
    user.permissions.includes('users:read:all') ||
    user.permissions.includes('users:read:admins') ||
    canApprove;
  const canManagePermissions =
    user.role === 'Developer' &&
    user.permissions.includes('permissions:manage:all');
  const canReadLogs =
    user.permissions.includes('logs:read:all') ||
    user.permissions.includes('logs:read:admin') ||
    canApprove;

  const [activeTab, setActiveTab] = useState<DashboardTab>('calendar');
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [calendars, setCalendars] = useState<CalendarSource[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [notifications, setNotifications] = useState<EmailNotification[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [savedPresets, setSavedPresets] = useState<SavedFilterPreset[]>([]);
  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFS);
  const [googleIntegration, setGoogleIntegration] =
    useState<GoogleIntegration>(DEFAULT_GOOGLE);
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [permissions, setPermissions] = useState<PermissionDefinition[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  useEffect(() => {
    let cancelled = false;

    const handleFetchJson = async <T,>(endpoint: string): Promise<T | null> => {
      const r = await fetch(endpoint, { headers: authHeaders });
      if (r.status === 401) {
        if (!cancelled) onLogout();
        return null;
      }
      if (!r.ok) {
        throw new Error(
          'Backend server is not responding on port 3001. Run "cd backend && bun run dev".'
        );
      }
      return (await r.json()) as T;
    };

    const load = async () => {
      try {
        const requests: Promise<void>[] = [
          handleFetchJson<{ calendars: CalendarSource[] }>('/api/calendars').then(
            (d) => {
              if (d && !cancelled) setCalendars(d.calendars);
            }
          ),
          handleFetchJson<{ departments: Department[] }>(
            '/api/departments'
          ).then((d) => {
            if (d && !cancelled) setDepartments(d.departments);
          }),
          handleFetchJson<{ notifications: EmailNotification[] }>(
            '/api/notifications'
          ).then((d) => {
            if (d && !cancelled) setNotifications(d.notifications);
          }),
          handleFetchJson<{ tasks: TaskItem[] }>('/api/tasks').then((d) => {
            if (d && !cancelled) setTasks(d.tasks);
          }),
          handleFetchJson<{ filters: SavedFilterPreset[] }>('/api/filters').then(
            (d) => {
              if (d && !cancelled) setSavedPresets(d.filters);
            }
          ),
          handleFetchJson<{ preferences: UserPreferences }>(
            '/api/preferences'
          ).then((d) => {
            if (d && !cancelled) setPreferences(d.preferences);
          }),
          handleFetchJson<{ integration: GoogleIntegration }>(
            '/api/integrations/google'
          ).then((d) => {
            if (d && !cancelled) setGoogleIntegration(d.integration);
          }),
        ];

        if (user.permissions.includes('events:read')) {
          requests.push(
            handleFetchJson<{ events: DashboardEvent[] }>('/api/events').then(
              (d) => {
                if (d && !cancelled) setEvents(d.events);
              }
            ),
            handleFetchJson<{ analytics: DashboardAnalytics }>(
              '/api/analytics'
            ).then((d) => {
              if (d && !cancelled) setAnalytics(d.analytics);
            })
          );
        }

        if (canReadUsers) {
          requests.push(
            handleFetchJson<{ users: ManagedUser[] }>('/api/users').then(
              (d) => {
                if (d && !cancelled) setUsers(d.users);
              }
            )
          );
        }

        if (canManagePermissions) {
          requests.push(
            handleFetchJson<{
              roles: RoleDefinition[];
              permissions: PermissionDefinition[];
            }>('/api/roles').then((d) => {
              if (d && !cancelled) {
                setRoles(d.roles);
                setPermissions(d.permissions);
              }
            })
          );
        }

        await Promise.all(requests);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load dashboard data from backend.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [
    authHeaders,
    user.permissions,
    canReadUsers,
    canManagePermissions,
    refreshTick,
    onLogout,
  ]);

  const handleCreateEvent = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      event?: DashboardEvent;
      conflicts?: Array<{ id: string; title: string }>;
      error?: string;
    };
    if (!res.ok || !data.event) {
      throw new Error(data.error ?? 'Failed to create event.');
    }
    setEvents((prev) => [...prev, data.event!]);
    return { event: data.event, conflicts: data.conflicts ?? [] };
  };

  const handleUpdateEvent = async (
    id: string,
    payload: Record<string, unknown>
  ) => {
    const res = await fetch(`/api/events/${id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      event?: DashboardEvent;
      conflicts?: Array<{ id: string; title: string }>;
      error?: string;
    };
    if (!res.ok || !data.event) {
      throw new Error(data.error ?? 'Failed to update event.');
    }
    setEvents((prev) => prev.map((e) => (e.id === id ? data.event! : e)));
    return { event: data.event, conflicts: data.conflicts ?? [] };
  };

  const handleDuplicateEvent = async (id: string) => {
    const res = await fetch(`/api/events/${id}/duplicate`, {
      method: 'POST',
      headers: authHeaders,
    });
    const data = (await res.json()) as { event?: DashboardEvent };
    if (res.ok && data.event) {
      setEvents((prev) => [...prev, data.event!]);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    setError(null);
    const res = await fetch(`/api/events/${id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? 'Failed to delete event.');
      return;
    }
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const handleRsvpEvent = async (
    eventId: string,
    status: 'accepted' | 'declined' | 'tentative'
  ) => {
    const res = await fetch(`/api/events/${eventId}/rsvp`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        participants: DashboardEvent['participants'];
      };
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId ? { ...e, participants: data.participants } : e
        )
      );
    }
  };

  const handleCreateCalendar = async (payload: {
    name: string;
    category: string;
    color: string;
    groupType: 'my' | 'other';
  }) => {
    const res = await fetch('/api/calendars', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { calendar?: CalendarSource };
    if (res.ok && data.calendar) {
      setCalendars((prev) => [...prev, data.calendar!]);
    }
  };

  const handleDeleteCalendar = async (id: string) => {
    const res = await fetch(`/api/calendars/${id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) {
      setCalendars((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const handleToggleCalendar = async (cal: CalendarSource) => {
    const nextVis = !cal.isVisible;
    setCalendars((prev) =>
      prev.map((c) => (c.id === cal.id ? { ...c, isVisible: nextVis } : c))
    );
    await fetch(`/api/calendars/${cal.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ isVisible: nextVis }),
    });
  };

  const handleChangeCalendarColor = async (calId: string, color: string) => {
    setCalendars((prev) =>
      prev.map((c) => (c.id === calId ? { ...c, color } : c))
    );
    await fetch(`/api/calendars/${calId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ color }),
    });
  };

  const handleCreateTask = async (payload: {
    title: string;
    dueDate: string;
    dueTime: string;
    reminderMinutes: number;
  }) => {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { task?: TaskItem };
    if (res.ok && data.task) {
      setTasks((prev) => [data.task!, ...prev]);
    }
  };

  const handleToggleTask = async (task: TaskItem) => {
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ completed: !task.completed }),
    });
    const data = (await res.json()) as { task?: TaskItem };
    if (res.ok && data.task) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task! : t)));
    }
  };

  const handleDeleteTask = async (id: string) => {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE', headers: authHeaders });
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleUpdatePreferences = async (patch: Partial<UserPreferences>) => {
    const res = await fetch('/api/preferences', {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { preferences?: UserPreferences };
    if (res.ok && data.preferences) {
      setPreferences(data.preferences);
    }
  };

  const handleResetPreferences = async () => {
    const res = await fetch('/api/preferences/reset', {
      method: 'POST',
      headers: authHeaders,
    });
    const data = (await res.json()) as { preferences?: UserPreferences };
    if (res.ok && data.preferences) {
      setPreferences(data.preferences);
    }
  };

  const handleSaveFilterPreset = async (
    name: string,
    filter: CalendarFiltersState
  ) => {
    const res = await fetch('/api/filters', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name, filter }),
    });
    const data = (await res.json()) as { savedFilter?: SavedFilterPreset };
    if (res.ok && data.savedFilter) {
      setSavedPresets((prev) => [data.savedFilter!, ...prev]);
    }
  };

  const handleDeleteFilterPreset = async (id: string) => {
    await fetch(`/api/filters/${id}`, { method: 'DELETE', headers: authHeaders });
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleVerifyUser = async (userId: string) => {
    setError(null);
    const res = await fetch(`/api/users/${userId}/verify`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({}),
    });
    const data = (await res.json()) as { user?: ManagedUser; error?: string };
    if (!res.ok || !data.user) {
      setError(data.error ?? 'Failed to verify user.');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? data.user! : u)));
  };

  const handleMarkAllNotificationsRead = async () => {
    const res = await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: authHeaders,
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    }
  };

  const handleChangeRole = async (userId: string, roleName: string) => {
    setError(null);
    const res = await fetch(`/api/users/${userId}/role`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ roleName }),
    });
    const data = (await res.json()) as { user?: ManagedUser; error?: string };
    if (!res.ok || !data.user) {
      setError(data.error ?? 'Failed to update user role.');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? data.user! : u)));
  };

  const handleChangeDepartment = async (
    userId: string,
    department: string
  ) => {
    setError(null);
    const res = await fetch(`/api/users/${userId}/department`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ department }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? 'Failed to update user department.');
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, department } : u))
    );
  };

  const handleReviewEvent = async (
    eventId: string,
    decision: 'approved' | 'rejected',
    reason?: string
  ) => {
    setError(null);
    const res = await fetch(`/api/events/${eventId}/review`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ decision, reason }),
    });
    const data = (await res.json()) as {
      event?: DashboardEvent;
      error?: string;
    };
    if (!res.ok || !data.event) {
      setError(data.error ?? 'Failed to review event.');
      return;
    }
    setEvents((prev) => prev.map((e) => (e.id === eventId ? data.event! : e)));
  };

  const handleCreateDepartment = async (payload: {
    name: string;
    code: string;
    color: string;
  }) => {
    setError(null);
    const res = await fetch('/api/departments', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      department?: Department;
      error?: string;
    };
    if (!res.ok || !data.department) {
      setError(data.error ?? 'Failed to create department.');
      return;
    }
    setDepartments((prev) =>
      [...prev, data.department!].sort((a, b) => a.name.localeCompare(b.name))
    );
    setRefreshTick((t) => t + 1);
  };

  const handleUpdateDepartment = async (
    id: string,
    payload: { name: string; code: string; color: string }
  ) => {
    setError(null);
    const res = await fetch(`/api/departments/${id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      department?: Department;
      error?: string;
    };
    if (!res.ok || !data.department) {
      setError(data.error ?? 'Failed to update department.');
      return;
    }
    setDepartments((prev) =>
      prev.map((d) => (d.id === id ? data.department! : d))
    );
    setRefreshTick((t) => t + 1);
  };

  const handleDeleteDepartment = async (id: string) => {
    setError(null);
    const res = await fetch(`/api/departments/${id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? 'Failed to delete department.');
      return;
    }
    setDepartments((prev) => prev.filter((d) => d.id !== id));
    setRefreshTick((t) => t + 1);
  };

  const handleDeleteUser = async (userId: string) => {
    setError(null);
    const res = await fetch(`/api/users/${userId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? 'Failed to delete user.');
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const handleUpdateRolePermissions = async (
    roleId: string,
    permissionIds: string[]
  ) => {
    setError(null);
    const res = await fetch(`/api/roles/${roleId}/permissions`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ permissionIds }),
    });
    const data = (await res.json()) as {
      permissionIds?: string[];
      error?: string;
    };
    if (!res.ok || !data.permissionIds) {
      setError(data.error ?? 'Failed to update permissions.');
      return;
    }
    setRoles((prev) =>
      prev.map((r) =>
        r.id === roleId ? { ...r, permissionIds: data.permissionIds! } : r
      )
    );
  };

  const isDark = preferences.theme === 'dark';

  return (
    <div
      className={`min-h-screen transition-colors print:min-h-0 print:bg-white print:text-[#171412] ${
        isDark
          ? 'bg-[#141210] text-[#FFFDF9]'
          : 'bg-[#F9F6F0] text-[#171412]'
      }`}
    >
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl print:hidden ${
          isDark
            ? 'border-white/10 bg-[#141210]/90'
            : 'border-[#E4DDD0] bg-[#F9F6F0]/90'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-360 items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-current/15 px-3 py-1.5 text-xs font-medium hover:text-[#E85D3F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E85D3F] text-[#FFFDF9]">
                <Shield className="h-4 w-4" />
              </div>
              <span className="font-display text-sm font-bold sm:text-base">
                Cadence
                <span className="hidden sm:inline"> Workspace</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-current/15 px-3 py-1.5 text-xs sm:inline-flex">
              <span className="font-semibold">{user.fullName}</span>
              <span className="rounded-full bg-[#E85D3F] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                {user.role}
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-current/15 px-3 py-1.5 text-xs font-medium hover:text-[#E85D3F]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-360 px-3 py-4 sm:px-6 sm:py-6 lg:px-8 print:max-w-none print:px-0 print:py-0">
        <div className="mb-5 grid grid-cols-3 gap-1.5 border-b border-current/10 pb-3 sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:pb-4 print:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all sm:px-4 sm:text-sm ${
              activeTab === 'calendar'
                ? 'bg-[#E85D3F] text-white shadow-xs'
                : 'border border-current/15 hover:text-[#E85D3F]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span className="truncate">Calendar</span>
          </button>

          {(canApprove || canSubmit) && (
            <button
              type="button"
              onClick={() => setActiveTab('approvals')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all sm:px-4 sm:text-sm ${
                activeTab === 'approvals'
                  ? 'bg-[#E85D3F] text-white shadow-xs'
                  : 'border border-current/15 hover:text-[#E85D3F]'
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">
                {canApprove ? 'Approvals' : 'Submissions'}
              </span>
            </button>
          )}

          {canManageDepartments && (
            <button
              type="button"
              onClick={() => setActiveTab('departments')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all sm:px-4 sm:text-sm ${
                activeTab === 'departments'
                  ? 'bg-[#E85D3F] text-white shadow-xs'
                  : 'border border-current/15 hover:text-[#E85D3F]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">Departments</span>
            </button>
          )}

          {user.role !== 'Student' && (
            <button
              type="button"
              onClick={() => setActiveTab('people')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all sm:px-4 sm:text-sm ${
                activeTab === 'people'
                  ? 'bg-[#E85D3F] text-white shadow-xs'
                  : 'border border-current/15 hover:text-[#E85D3F]'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate sm:hidden">People</span>
              <span className="hidden sm:inline">People &amp; Schedules</span>
            </button>
          )}

          {user.role !== 'Student' && (
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all sm:px-4 sm:text-sm ${
                activeTab === 'analytics'
                  ? 'bg-[#E85D3F] text-white shadow-xs'
                  : 'border border-current/15 hover:text-[#E85D3F]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">Analytics</span>
            </button>
          )}

          {canReadLogs && (
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all sm:px-4 sm:text-sm ${
                activeTab === 'logs'
                  ? 'bg-[#E85D3F] text-white shadow-xs'
                  : 'border border-current/15 hover:text-[#E85D3F]'
              }`}
            >
              <History className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate sm:hidden">Logs</span>
              <span className="hidden sm:inline">Activity Logs</span>
            </button>
          )}

          {canReadUsers && (
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all sm:px-4 sm:text-sm ${
                activeTab === 'users'
                  ? 'bg-[#E85D3F] text-white shadow-xs'
                  : 'border border-current/15 hover:text-[#E85D3F]'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate sm:hidden">Users</span>
              <span className="hidden sm:inline">
                {user.permissions.includes('users:read:all')
                  ? 'Users & Roles'
                  : user.permissions.includes('users:read:admins')
                  ? 'Admin Accounts'
                  : 'Dept Registrations'}
              </span>
            </button>
          )}

          {canManagePermissions && (
            <button
              type="button"
              onClick={() => setActiveTab('permissions')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all sm:px-4 sm:text-sm ${
                activeTab === 'permissions'
                  ? 'bg-[#E85D3F] text-white shadow-xs'
                  : 'border border-current/15 hover:text-[#E85D3F]'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">Permissions</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-[#F3D2C9] bg-[#FCEEE9] px-4 py-3 text-sm font-medium text-[#B83B20]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24 text-sm text-[#8C8275]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#E85D3F]" />
            Loading workspace...
          </div>
        ) : (
          <>
            {activeTab === 'calendar' && (
              <DashboardCalendar
                events={events}
                calendars={calendars}
                departments={departments}
                notifications={notifications}
                tasks={tasks}
                preferences={preferences}
                googleIntegration={googleIntegration}
                savedPresets={savedPresets}
                userId={user.id}
                userEmail={user.email}
                userDepartment={user.department || 'Computer Science'}
                isCentralAdmin={isCentralAdmin}
                token={token}
                canCreate={user.permissions.includes('events:create')}
                canSubmit={canSubmit}
                canUpdate={user.permissions.includes('events:update')}
                canDelete={user.permissions.includes('events:delete')}
                canApprove={canApprove}
                onCreateEvent={handleCreateEvent}
                onUpdateEvent={handleUpdateEvent}
                onDuplicateEvent={handleDuplicateEvent}
                onDeleteEvent={handleDeleteEvent}
                onReviewEvent={handleReviewEvent}
                onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
                onRsvpEvent={handleRsvpEvent}
                onCreateCalendar={handleCreateCalendar}
                onDeleteCalendar={handleDeleteCalendar}
                onToggleCalendar={handleToggleCalendar}
                onChangeCalendarColor={handleChangeCalendarColor}
                onCreateTask={handleCreateTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onUpdatePreferences={handleUpdatePreferences}
                onResetPreferences={handleResetPreferences}
                onSaveFilterPreset={handleSaveFilterPreset}
                onDeleteFilterPreset={handleDeleteFilterPreset}
                onRefreshAll={() => setRefreshTick((t) => t + 1)}
              />
            )}

            {activeTab === 'approvals' && (canApprove || canSubmit) && (
              <ApprovalsPanel
                events={events}
                currentUserId={user.id}
                userDepartment={user.department || 'Computer Science'}
                canApprove={canApprove}
                isCentralAdmin={isCentralAdmin}
                onReviewEvent={handleReviewEvent}
                onSelectEvent={() => setActiveTab('calendar')}
              />
            )}

            {activeTab === 'departments' && canManageDepartments && (
              <DepartmentsPanel
                departments={departments}
                onCreateDepartment={handleCreateDepartment}
                onUpdateDepartment={handleUpdateDepartment}
                onDeleteDepartment={handleDeleteDepartment}
              />
            )}

            {activeTab === 'people' && user.role !== 'Student' && (
              <PeopleSchedulesPanel
                token={token}
                onReturnToFullCalendar={() => setActiveTab('calendar')}
              />
            )}

            {activeTab === 'logs' && canReadLogs && (
              <ActivityLogsPanel
                token={token}
                departments={departments}
                isCentralAdmin={isCentralAdmin}
              />
            )}

            {activeTab === 'analytics' && user.role !== 'Student' && (
              <AnalyticsPanel
                analytics={analytics}
                token={token}
                isCentralAdmin={isCentralAdmin}
                userDepartment={user.department || ''}
              />
            )}

            {activeTab === 'users' && canReadUsers && (
              <UserManagementPanel
                users={users}
                departments={departments}
                isDepartmentHod={!isCentralAdmin && canApprove}
                canPromoteSuperAdmin={user.permissions.includes(
                  'users:promote:super_admin'
                )}
                canPromoteAdmin={user.permissions.includes(
                  'users:promote:admin'
                )}
                canDeleteSuperAdmin={user.permissions.includes(
                  'users:delete:super_admin'
                )}
                canDeleteAdmin={user.permissions.includes(
                  'users:delete:admin'
                )}
                onVerifyUser={handleVerifyUser}
                onChangeRole={handleChangeRole}
                onChangeDepartment={handleChangeDepartment}
                onDeleteUser={handleDeleteUser}
              />
            )}

            {activeTab === 'permissions' && canManagePermissions && (
              <PermissionsPanel
                roles={roles}
                permissions={permissions}
                onUpdateRolePermissions={handleUpdateRolePermissions}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};
