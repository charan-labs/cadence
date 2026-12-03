import React, { useState } from 'react';
import { KeyRound, Lock, Check } from 'lucide-react';
import type { PermissionDefinition, RoleDefinition } from '../types/dashboard';

interface PermissionsPanelProps {
  roles: RoleDefinition[];
  permissions: PermissionDefinition[];
  onUpdateRolePermissions: (
    roleId: string,
    permissionIds: string[]
  ) => Promise<void>;
}

export const PermissionsPanel: React.FC<PermissionsPanelProps> = ({
  roles,
  permissions,
  onUpdateRolePermissions,
}) => {
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);

  const togglePermission = async (
    role: RoleDefinition,
    permissionId: string
  ) => {
    if (role.isProtected) return;

    const hasIt = role.permissionIds.includes(permissionId);
    const nextIds = hasIt
      ? role.permissionIds.filter((id) => id !== permissionId)
      : [...role.permissionIds, permissionId];

    setSavingRoleId(role.id);
    try {
      await onUpdateRolePermissions(role.id, nextIds);
    } finally {
      setSavingRoleId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#2A6F5B]" />
          <h2 className="font-display text-xl font-bold text-[#171412]">
            Role Permissions Matrix
          </h2>
        </div>
        <p className="mt-1 text-sm text-[#635B52]">
          Configure database-backed permissions for each role. Changes take
          effect immediately on the backend.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {roles.map((role) => {
          const isSaving = savingRoleId === role.id;
          return (
            <div
              key={role.id}
              className={`rounded-2xl border p-5 shadow-2xs ${
                role.isProtected
                  ? 'border-[#2C2622] bg-[#171412] text-[#FFFDF9]'
                  : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-current/10 pb-3.5">
                <div>
                  <h3 className="font-display text-lg font-bold">{role.name}</h3>
                  <p
                    className={`font-mono text-[11px] ${
                      role.isProtected ? 'text-[#B8AFA3]' : 'text-[#8C8275]'
                    }`}
                  >
                    Rank {role.rank} · {role.permissionIds.length} active
                    permissions
                  </p>
                </div>
                {role.isProtected && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E85D3F]/20 px-2.5 py-1 text-[11px] font-semibold text-[#F59A84]">
                    <Lock className="h-3 w-3" />
                    Immutable
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-2">
                {permissions.map((perm) => {
                  const enabled = role.permissionIds.includes(perm.id);
                  return (
                    <button
                      key={perm.id}
                      type="button"
                      disabled={role.isProtected || isSaving}
                      onClick={() => togglePermission(role, perm.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        role.isProtected
                          ? 'cursor-not-allowed border-white/10 bg-white/5'
                          : enabled
                          ? 'border-[#CBE2D8] bg-[#F1F8F5] hover:border-[#2A6F5B]/50'
                          : 'border-[#EFE9DE] bg-[#FAF7F2] hover:border-[#CFC5B4]'
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <p
                          className={`font-mono text-xs font-semibold ${
                            role.isProtected
                              ? 'text-[#FFFDF9]'
                              : 'text-[#171412]'
                          }`}
                        >
                          {perm.key}
                        </p>
                        <p
                          className={`text-[11px] ${
                            role.isProtected
                              ? 'text-[#B8AFA3]'
                              : 'text-[#635B52]'
                          }`}
                        >
                          {perm.description}
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          enabled
                            ? 'border-[#2A6F5B] bg-[#2A6F5B] text-white'
                            : 'border-[#CFC5B4] bg-white'
                        }`}
                      >
                        {enabled && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
