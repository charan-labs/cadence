import React, { useState } from 'react';
import { Shield, Lock, Trash2, Users, CheckCircle2 } from 'lucide-react';
import type { Department, ManagedUser } from '../types/dashboard';
import { CustomSelect } from './ui/CustomPickers';
import { ConfirmDeleteModal } from './ui/ConfirmDeleteModal';

interface UserManagementPanelProps {
  users: ManagedUser[];
  departments: Department[];
  isDepartmentHod?: boolean;
  canPromoteSuperAdmin: boolean;
  canPromoteAdmin: boolean;
  canDeleteSuperAdmin: boolean;
  canDeleteAdmin: boolean;
  onVerifyUser: (userId: string) => Promise<void>;
  onChangeRole: (userId: string, roleName: string) => Promise<void>;
  onChangeDepartment: (userId: string, department: string) => Promise<void>;
  onDeleteUser: (userId: string) => Promise<void>;
}

const ROLE_BADGE: Record<string, string> = {
  Developer: 'bg-[#171412] text-[#FFFDF9]',
  'Super Admin': 'bg-[#FCEEE9] text-[#B83B20] border border-[#F3D2C9]',
  Manager: 'bg-[#FDF4EB] text-[#9A5212] border border-[#F0D3B4]',
  Admin: 'bg-[#EBF0FA] text-[#1E4193] border border-[#D4DFEE]',
  User: 'bg-[#F2EDE4] text-[#635B52] border border-[#E4DDD0]',
};

const ROLE_DISPLAY: Record<string, string> = {
  Developer: 'Developer',
  'Super Admin': 'Super Admin (Mgmt)',
  Manager: 'Manager (HOD)',
  Admin: 'Admin (Coordinator / Faculty)',
  User: 'User (Student / Viewer)',
};

export const UserManagementPanel: React.FC<UserManagementPanelProps> = ({
  users,
  departments,
  isDepartmentHod = false,
  canPromoteSuperAdmin,
  canPromoteAdmin,
  canDeleteSuperAdmin,
  canDeleteAdmin,
  onVerifyUser,
  onChangeRole,
  onChangeDepartment,
  onDeleteUser,
}) => {
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [selectedDept, setSelectedDept] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [confirmDeleteUser, setConfirmDeleteUser] =
    useState<ManagedUser | null>(null);

  const pendingCount = users.filter((u) => !u.isVerified).length;
  const filteredUsers = users.filter((u) => {
    if (selectedDept && (u.department || 'General') !== selectedDept) return false;
    if (statusFilter === 'pending' && u.isVerified) return false;
    if (statusFilter === 'verified' && !u.isVerified) return false;
    return true;
  });

  const groupedByDept = filteredUsers.reduce<Record<string, ManagedUser[]>>(
    (acc, u) => {
      const dept = u.department || 'General';
      if (!acc[dept]) acc[dept] = [];
      acc[dept].push(u);
      return acc;
    },
    {}
  );

  const userDeptNames = Array.from(
    new Set(users.map((u) => u.department || 'General'))
  ).sort();

  const assignableRoles = canPromoteSuperAdmin
    ? ['Super Admin', 'Manager', 'Admin', 'User']
    : canPromoteAdmin
    ? ['Manager', 'Admin', 'User']
    : isDepartmentHod
    ? ['Admin', 'User']
    : [];

  const canDeleteTarget = (u: ManagedUser) => {
    if (u.isProtected || u.role === 'Developer') return false;
    if (u.role === 'Super Admin') return canDeleteSuperAdmin;
    return canDeleteAdmin || canDeleteSuperAdmin;
  };

  const handleRoleSelect = async (userId: string, roleName: string) => {
    setBusyUserId(userId);
    try {
      await onChangeRole(userId, roleName);
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDelete = async (userId: string) => {
    setBusyUserId(userId);
    try {
      await onDeleteUser(userId);
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#E85D3F]" />
          <h2 className="font-display text-xl font-bold text-[#171412]">
            {canPromoteSuperAdmin
              ? 'All Users, Super Admins & Admins'
              : isDepartmentHod
              ? 'Department Registrations & Members'
              : 'Admin & User Accounts'}
          </h2>
        </div>
        <p className="mt-1 text-sm text-[#635B52]">
          {canPromoteSuperAdmin
            ? 'Verify new registrations, assign departments and roles, and appoint HODs (Managers) per department.'
            : isDepartmentHod
            ? 'Verify new registrations in your department and assign Faculty/Coordinator (Admin) or Student (User) roles.'
            : 'Verify registrations, assign departments, and appoint HODs (Managers) or Faculty/Coordinators.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE9DE] pt-3">
          {!isDepartmentHod && userDeptNames.length > 1 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDept('')}
                className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                  selectedDept === ''
                    ? 'bg-[#171412] text-white'
                    : 'border border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52]'
                }`}
              >
                All Departments ({users.length})
              </button>
              {userDeptNames.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDept(d)}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                    selectedDept === d
                      ? 'bg-[#E85D3F] text-white'
                      : 'border border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-1.5">
            {(
              [
                ['all', `All (${users.length})`],
                ['pending', `Pending (${pendingCount})`],
                ['verified', `Verified (${users.length - pendingCount})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStatusFilter(k)}
                className={`rounded-xl px-2.5 py-1 font-mono text-[11px] font-semibold ${
                  statusFilter === k
                    ? 'bg-[#171412] text-white'
                    : 'border border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {Object.keys(groupedByDept).length === 0 ? (
        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] py-12 text-center text-sm text-[#8C8275]">
          No users match the selected department or verification filter.
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedByDept).map(([deptName, deptUsers]) => {
            const deptPending = deptUsers.filter((u) => !u.isVerified).length;
            return (
              <div
                key={deptName}
                className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] bg-[#FAF7F2] px-5 py-3">
                  <h3 className="font-display text-sm font-bold text-[#171412]">
                    {deptName}
                  </h3>
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    {deptPending > 0 && (
                      <span className="rounded-full border border-[#F0D3B4] bg-[#FDF4EB] px-2.5 py-0.5 font-semibold text-[#9A5212]">
                        {deptPending} pending verification
                      </span>
                    )}
                    <span className="rounded-full border border-[#E4DDD0] bg-[#FFFDF9] px-2.5 py-0.5 font-semibold text-[#635B52]">
                      {deptUsers.length}{' '}
                      {deptUsers.length === 1 ? 'member' : 'members'}
                    </span>
                  </div>
                </div>
                <div className="overflow-visible">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#EFE9DE] bg-[#FAF7F2]/60 font-mono text-[11px] uppercase tracking-wider text-[#635B52]">
                        <th className="px-5 py-3">User &amp; Designation</th>
                        <th className="px-5 py-3">Department</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3">Role</th>
                        <th className="px-5 py-3">Change Role</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE9DE]">
                      {deptUsers.map((u) => {
                const isBusy = busyUserId === u.id;
                const badgeClass =
                  ROLE_BADGE[u.role] ?? ROLE_BADGE.User;
                const canModifyRole =
                  !u.isProtected &&
                  u.role !== 'Developer' &&
                  assignableRoles.length > 0;

                return (
                  <tr
                    key={u.id}
                    className="transition-colors hover:bg-[#FAF7F2]/60"
                  >
                    <td className="px-5 py-4">
                      <div className="font-semibold text-[#171412]">
                        {u.fullName}{' '}
                        <span className="ml-1 rounded-full bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] font-medium text-[#635B52] border border-[#E4DDD0]">
                          {u.designation || 'Faculty'}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-[#8C8275]">
                        {u.username ? `@${u.username} · ` : ''}
                        {u.email}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {departments.length > 0 && (canPromoteSuperAdmin || canPromoteAdmin) ? (
                        <CustomSelect
                          value={u.department || departments[0].name}
                          options={departments.map((d) => ({
                            value: d.name,
                            label: `${d.name} (${d.code})`,
                          }))}
                          onChange={(nextDept) => {
                            if (!isBusy && nextDept !== u.department) {
                              void onChangeDepartment(u.id, nextDept);
                            }
                          }}
                          className="w-48"
                        />
                      ) : (
                        <span className="font-mono text-xs text-[#635B52]">
                          {u.department || 'General'}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {u.isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#CBE2D8] bg-[#E9F3EF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1F5444]">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#F0D3B4] bg-[#FDF4EB] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#9A5212]">
                          Not Verified
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                      >
                        {u.isProtected && <Lock className="h-3 w-3" />}
                        {ROLE_DISPLAY[u.role] ?? u.role}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {u.isProtected || u.role === 'Developer' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C8275]">
                          <Shield className="h-3.5 w-3.5 text-[#E85D3F]" />
                          Permanently Protected
                        </span>
                      ) : canModifyRole ? (
                        <CustomSelect
                          value={u.role}
                          options={assignableRoles.map((r) => ({
                            value: r,
                            label: ROLE_DISPLAY[r] ?? r,
                          }))}
                          onChange={(nextRole) => {
                            if (!isBusy && nextRole !== u.role) {
                              void handleRoleSelect(u.id, nextRole);
                            }
                          }}
                          className="w-38"
                        />
                      ) : (
                        <span className="text-xs text-[#8C8275]">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {!u.isVerified && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyUserId(u.id);
                              try {
                                await onVerifyUser(u.id);
                              } finally {
                                setBusyUserId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#2A6F5B] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#215747] disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve &amp; Verify
                          </button>
                        )}
                        {canDeleteTarget(u) ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#F3D2C9] px-2.5 py-1.5 text-xs font-medium text-[#B83B20] transition-colors hover:bg-[#FCEEE9] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        ) : u.isProtected || u.role === 'Developer' ? (
                          <span className="text-xs text-[#C5BDB0]">Locked</span>
                        ) : u.isVerified ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#1F5444]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approved
                          </span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={confirmDeleteUser !== null}
        title="Delete User Account?"
        description={
          confirmDeleteUser
            ? `Are you sure you want to permanently delete "${confirmDeleteUser.fullName}" (${confirmDeleteUser.email})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Account"
        onCancel={() => setConfirmDeleteUser(null)}
        onConfirm={() => {
          const target = confirmDeleteUser;
          setConfirmDeleteUser(null);
          if (target) void handleDelete(target.id);
        }}
      />
    </div>
  );
};
