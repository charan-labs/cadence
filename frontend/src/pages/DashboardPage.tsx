import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  KeyRound,
  LogOut,
  Shield,
  Users,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type { AuthUser } from '../types/auth';
import type {
  DashboardEvent,
  ManagedUser,
  PermissionDefinition,
  RoleDefinition,
} from '../types/dashboard';
import { DashboardCalendar } from '../components/DashboardCalendar';
import { UserManagementPanel } from '../components/UserManagementPanel';
import { PermissionsPanel } from '../components/PermissionsPanel';

interface DashboardPageProps {
  user: AuthUser;
  token: string;
  onBackHome: () => void;
  onLogout: () => void;
}

type DashboardTab = 'calendar' | 'users' | 'permissions';

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  token,
  onBackHome,
  onLogout,
}) => {
  const canReadUsers =
    user.permissions.includes('users:read:all') ||
    user.permissions.includes('users:read:admins');
  const canManagePermissions =
    user.permissions.includes('permissions:manage:all') ||
    user.permissions.includes('permissions:manage:admin');

  const [activeTab, setActiveTab] = useState<DashboardTab>('calendar');
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [permissions, setPermissions] = useState<PermissionDefinition[]>([]);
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

    const load = async () => {
      try {
        const requests: Promise<void>[] = [];

        if (user.permissions.includes('events:read')) {
          requests.push(
            fetch('/api/events', { headers: authHeaders }).then(async (r) => {
              if (r.ok && !cancelled) {
                const d = (await r.json()) as { events: DashboardEvent[] };
                setEvents(d.events);
              }
            })
          );
        }

        if (canReadUsers) {
          requests.push(
            fetch('/api/users', { headers: authHeaders }).then(async (r) => {
              if (r.ok && !cancelled) {
                const d = (await r.json()) as { users: ManagedUser[] };
                setUsers(d.users);
              }
            })
          );
        }

        if (canManagePermissions) {
          requests.push(
            fetch('/api/roles', { headers: authHeaders }).then(async (r) => {
              if (r.ok && !cancelled) {
                const d = (await r.json()) as {
                  roles: RoleDefinition[];
                  permissions: PermissionDefinition[];
                };
                setRoles(d.roles);
                setPermissions(d.permissions);
              }
            })
          );
        }

        await Promise.all(requests);
      } catch {
        if (!cancelled) {
          setError('Unable to load dashboard data from backend.');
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
  }, [authHeaders, user.permissions, canReadUsers, canManagePermissions]);

  const handleCreateEvent = async (
    payload: Omit<DashboardEvent, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { event?: DashboardEvent; error?: string };
    if (!res.ok || !data.event) {
      throw new Error(data.error ?? 'Failed to create event.');
    }
    setEvents((prev) => [...prev, data.event!]);
  };

  const handleUpdateEvent = async (
    id: string,
    payload: Partial<
      Omit<DashboardEvent, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
    >
  ) => {
    const res = await fetch(`/api/events/${id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { event?: DashboardEvent; error?: string };
    if (!res.ok || !data.event) {
      throw new Error(data.error ?? 'Failed to update event.');
    }
    setEvents((prev) => prev.map((e) => (e.id === id ? data.event! : e)));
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

  return (
    <div className="min-h-screen bg-[#F9F6F0] text-[#171412]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4DDD0] bg-[#F9F6F0]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#635B52] hover:text-[#171412]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E85D3F] text-[#FFFDF9]">
                <Shield className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-bold">
                Cadence Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-3 py-1.5 text-xs sm:inline-flex">
              <span className="font-semibold text-[#171412]">
                {user.fullName}
              </span>
              <span className="rounded-full bg-[#171412] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FFFDF9]">
                {user.role}
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#635B52] hover:bg-[#F2EDE4] hover:text-[#171412]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Role-scoped Navigation Tabs */}
        <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-[#E4DDD0] pb-4">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
              activeTab === 'calendar'
                ? 'bg-[#171412] text-[#FFFDF9] shadow-xs'
                : 'border border-[#E4DDD0] bg-[#FFFDF9] text-[#635B52] hover:text-[#171412]'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Calendar
          </button>

          {canReadUsers && (
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                activeTab === 'users'
                  ? 'bg-[#171412] text-[#FFFDF9] shadow-xs'
                  : 'border border-[#E4DDD0] bg-[#FFFDF9] text-[#635B52] hover:text-[#171412]'
              }`}
            >
              <Users className="h-4 w-4" />
              {user.permissions.includes('users:read:all')
                ? 'Users & Roles'
                : 'Admin Accounts'}
            </button>
          )}

          {canManagePermissions && (
            <button
              type="button"
              onClick={() => setActiveTab('permissions')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                activeTab === 'permissions'
                  ? 'bg-[#171412] text-[#FFFDF9] shadow-xs'
                  : 'border border-[#E4DDD0] bg-[#FFFDF9] text-[#635B52] hover:text-[#171412]'
              }`}
            >
              <KeyRound className="h-4 w-4" />
              Permissions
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
          <div className="flex items-center justify-center py-24 text-sm text-[#635B52]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#E85D3F]" />
            Loading workspace...
          </div>
        ) : (
          <>
            {activeTab === 'calendar' && (
              <DashboardCalendar
                events={events}
                canCreate={user.permissions.includes('events:create')}
                canUpdate={user.permissions.includes('events:update')}
                canDelete={user.permissions.includes('events:delete')}
                onCreateEvent={handleCreateEvent}
                onUpdateEvent={handleUpdateEvent}
                onDeleteEvent={handleDeleteEvent}
              />
            )}

            {activeTab === 'users' && canReadUsers && (
              <UserManagementPanel
                users={users}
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
                onChangeRole={handleChangeRole}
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
