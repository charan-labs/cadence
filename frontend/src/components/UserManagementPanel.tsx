import React, { useState } from 'react';
import { Shield, Lock, Trash2, Users } from 'lucide-react';
import type { Department, ManagedUser } from '../types/dashboard';
import { CustomSelect } from './ui/CustomPickers';
import { ConfirmDeleteModal } from './ui/ConfirmDeleteModal';

interface UserManagementPanelProps {
  users: ManagedUser[];
  departments: Department[];
  canPromoteSuperAdmin: boolean;
  canPromoteAdmin: boolean;
  canDeleteSuperAdmin: boolean;
  canDeleteAdmin: boolean;
  onChangeRole: (userId: string, roleName: string) => Promise<void>;
  onChangeDepartment: (userId: string, department: string) => Promise<void>;
  onDeleteUser: (userId: string) => Promise<void>;
}

const ROLE_BADGE: Record<string, string> = {
  Developer: 'bg-[#171412] text-[#FFFDF9]',
  'Super Admin': 'bg-[#FCEEE9] text-[#B83B20] border border-[#F3D2C9]',
  Admin: 'bg-[#EBF0FA] text-[#1E4193] border border-[#D4DFEE]',
  User: 'bg-[#F2EDE4] text-[#635B52] border border-[#E4DDD0]',
};

export const UserManagementPanel: React.FC<UserManagementPanelProps> = ({
  users,
  departments,
  canPromoteSuperAdmin,
  canPromoteAdmin,
  canDeleteSuperAdmin,
  canDeleteAdmin,
  onChangeRole,
  onChangeDepartment,
  onDeleteUser,
}) => {
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] =
    useState<ManagedUser | null>(null);

  const assignableRoles = canPromoteSuperAdmin
    ? ['Super Admin', 'Admin', 'User']
    : canPromoteAdmin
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
              : 'Admin & User Accounts'}
          </h2>
        </div>
        <p className="mt-1 text-sm text-[#635B52]">
          {canPromoteSuperAdmin
            ? 'Full control over user roles. The Developer account is permanently protected.'
            : 'Promote or demote users to Admin, or remove Admin accounts.'}
        </p>
      </div>

      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] shadow-2xs">
        <div className="overflow-visible">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4DDD0] bg-[#FAF7F2] font-mono text-[11px] uppercase tracking-wider text-[#635B52]">
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Change Role</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DE]">
              {users.map((u) => {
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
                        {u.fullName}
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
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                      >
                        {u.isProtected && <Lock className="h-3 w-3" />}
                        {u.role}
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
                            label: r,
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
                      ) : (
                        <span className="text-xs text-[#C5BDB0]">Locked</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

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
