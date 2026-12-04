import React, { useState } from 'react';
import { Shield, Lock, Trash2, Users, CheckCircle2 } from 'lucide-react';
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
  Admin: 'Admin (Faculty/Coord)',
  User: 'User (Student/Viewer)',
};

export const UserManagementPanel: React.FC<UserManagementPanelProps> = ({
  users,
  departments,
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
  const [confirmDeleteUser, setConfirmDeleteUser] =
    useState<ManagedUser | null>(null);

  const assignableRoles = canPromoteSuperAdmin
    ? ['Super Admin', 'Manager', 'Admin', 'User']
    : canPromoteAdmin
    ? ['Manager', 'Admin', 'User']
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
                <th className="px-5 py-3.5">User &amp; Designation</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Status</th>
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
                          className="inline-flex items-center gap-1 rounded-lg bg-[#2A6F5B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#215747] disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verify User
                        </button>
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
