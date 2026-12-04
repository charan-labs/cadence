import React, { useMemo, useState } from 'react';
import {
  KeyRound,
  Lock,
  ShieldCheck,
  Shield,
  Crown,
  User as UserIcon,
  Calendar,
  Users,
  Settings2,
  Search,
  Check,
} from 'lucide-react';
import type { PermissionDefinition, RoleDefinition } from '../types/dashboard';

interface PermissionsPanelProps {
  roles: RoleDefinition[];
  permissions: PermissionDefinition[];
  onUpdateRolePermissions: (
    roleId: string,
    permissionIds: string[]
  ) => Promise<void>;
}

function formatPermissionTitle(key: string): string {
  const parts = key.split(':');
  return parts
    .map((p) =>
      p
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    )
    .join(' · ');
}

function getRoleIcon(roleName: string) {
  if (roleName === 'Developer') return Lock;
  if (roleName === 'Mgmt') return Crown;
  if (roleName === 'HOD' || roleName === 'Coordinator / Faculty') return Shield;
  return UserIcon;
}

export const PermissionsPanel: React.FC<PermissionsPanelProps> = ({
  roles,
  permissions,
  onUpdateRolePermissions,
}) => {
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    () => roles[0]?.id ?? ''
  );
  const [search, setSearch] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const selectedRole =
    roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null;

  const groupedPermissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? permissions.filter(
          (p) =>
            p.key.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
        )
      : permissions;

    const events = filtered.filter((p) => p.key.startsWith('events:'));
    const users = filtered.filter((p) => p.key.startsWith('users:'));
    const system = filtered.filter(
      (p) => !p.key.startsWith('events:') && !p.key.startsWith('users:')
    );

    return [
      {
        title: 'Calendar & Events',
        icon: Calendar,
        accent: 'text-[#D9822B]',
        items: events,
      },
      {
        title: 'User & Role Management',
        icon: Users,
        accent: 'text-[#2B59C3]',
        items: users,
      },
      {
        title: 'Permissions & System',
        icon: Settings2,
        accent: 'text-[#2A6F5B]',
        items: system,
      },
    ].filter((g) => g.items.length > 0);
  }, [permissions, search]);

  const handleToggle = async (permissionId: string) => {
    if (!selectedRole || selectedRole.isProtected) return;
    const hasIt = selectedRole.permissionIds.includes(permissionId);
    const nextIds = hasIt
      ? selectedRole.permissionIds.filter((id) => id !== permissionId)
      : [...selectedRole.permissionIds, permissionId];

    setSavingId(permissionId);
    try {
      await onUpdateRolePermissions(selectedRole.id, nextIds);
    } finally {
      setSavingId(null);
    }
  };

  const handleBulkSet = async (enableAll: boolean) => {
    if (!selectedRole || selectedRole.isProtected) return;
    const nextIds = enableAll ? permissions.map((p) => p.id) : [];
    setSavingId('__bulk__');
    try {
      await onUpdateRolePermissions(selectedRole.id, nextIds);
    } finally {
      setSavingId(null);
    }
  };

  if (!selectedRole) {
    return (
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-8 text-center text-sm text-[#635B52]">
        No roles available to manage.
      </div>
    );
  }

  const activeCount = selectedRole.permissionIds.length;
  const totalCount = permissions.length;
  const coveragePct =
    totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F3EF] text-[#2A6F5B]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#171412]">
                Access Control &amp; Permissions
              </h2>
              <p className="text-xs text-[#635B52]">
                Select a role on the left to inspect and configure its database
                permissions.
              </p>
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#CBE2D8] bg-[#E9F3EF] px-3.5 py-1.5 text-xs font-semibold text-[#1F5444]">
          <ShieldCheck className="h-4 w-4" />
          Live Turso RBAC
        </span>
      </div>

      {/* Split Layout: Role Rail + Permission Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Role Selector Rail */}
        <aside className="space-y-2.5 lg:col-span-4">
          {roles.map((role) => {
            const Icon = getRoleIcon(role.name);
            const isSelected = role.id === selectedRole.id;
            const pct =
              totalCount > 0
                ? Math.round((role.permissionIds.length / totalCount) * 100)
                : 0;

            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setSelectedRoleId(role.id)}
                className={`w-full rounded-2xl border p-4 text-left transition-all ${
                  isSelected
                    ? role.isProtected
                      ? 'border-[#171412] bg-[#171412] text-[#FFFDF9] shadow-lg shadow-[#171412]/15'
                      : 'border-[#E85D3F] bg-[#FFFDF9] text-[#171412] shadow-md ring-2 ring-[#E85D3F]/15'
                    : 'border-[#E4DDD0] bg-[#FFFDF9]/80 text-[#171412] hover:border-[#CFC5B4] hover:bg-[#FFFDF9]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                        isSelected && role.isProtected
                          ? 'bg-[#E85D3F] text-white'
                          : isSelected
                          ? 'bg-[#FCEEE9] text-[#E85D3F]'
                          : 'bg-[#FAF7F2] text-[#635B52]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold">
                        {role.name}
                      </p>
                      <p
                        className={`font-mono text-[10px] ${
                          isSelected && role.isProtected
                            ? 'text-[#B8AFA3]'
                            : 'text-[#8C8275]'
                        }`}
                      >
                        Rank {role.rank}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                      isSelected && role.isProtected
                        ? 'bg-white/15 text-white'
                        : isSelected
                        ? 'bg-[#FCEEE9] text-[#B83B20]'
                        : 'bg-[#FAF7F2] text-[#635B52]'
                    }`}
                  >
                    {role.permissionIds.length}/{totalCount}
                  </span>
                </div>

                <div
                  className={`mt-3 h-1.5 overflow-hidden rounded-full ${
                    isSelected && role.isProtected
                      ? 'bg-white/15'
                      : 'bg-[#EFE9DE]'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      role.isProtected ? 'bg-[#E85D3F]' : 'bg-[#2A6F5B]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right Permission Inspector */}
        <section className="space-y-5 lg:col-span-8">
          <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-2xs">
            {/* Role Header & Actions */}
            <div className="flex flex-col justify-between gap-4 border-b border-[#EFE9DE] pb-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-xl font-bold text-[#171412]">
                    {selectedRole.name} Permissions
                  </h3>
                  <span className="rounded-full bg-[#FAF7F2] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#635B52]">
                    {coveragePct}% coverage
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#635B52]">
                  {selectedRole.isProtected
                    ? 'Permanently protected role — permissions are locked and cannot be modified.'
                    : `Toggle capabilities below to update ${selectedRole.name} access in real time.`}
                </p>
              </div>

              {!selectedRole.isProtected && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingId !== null}
                    onClick={() => handleBulkSet(true)}
                    className="rounded-xl border border-[#CBE2D8] bg-[#E9F3EF] px-3 py-1.5 text-xs font-semibold text-[#1F5444] transition-colors hover:bg-[#D7ECE4] disabled:opacity-50"
                  >
                    Enable All
                  </button>
                  <button
                    type="button"
                    disabled={savingId !== null}
                    onClick={() => handleBulkSet(false)}
                    className="rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#635B52] transition-colors hover:bg-[#F2EDE4] disabled:opacity-50"
                  >
                    Revoke All
                  </button>
                </div>
              )}
            </div>

            {/* Search Filter */}
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter permissions by name or description..."
                className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] py-2 pl-9 pr-3 text-xs text-[#171412] placeholder:text-[#8C8275] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Grouped Permission Cards */}
            <div className="mt-5 space-y-6">
              {groupedPermissions.map((group) => {
                const GroupIcon = group.icon;
                return (
                  <div key={group.title}>
                    <div className="mb-3 flex items-center gap-2">
                      <GroupIcon className={`h-4 w-4 ${group.accent}`} />
                      <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#635B52]">
                        {group.title}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {group.items.map((perm) => {
                        const enabled = selectedRole.permissionIds.includes(
                          perm.id
                        );
                        const isSaving =
                          savingId === perm.id || savingId === '__bulk__';

                        return (
                          <button
                            key={perm.id}
                            type="button"
                            disabled={selectedRole.isProtected || isSaving}
                            onClick={() => handleToggle(perm.id)}
                            className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                              selectedRole.isProtected
                                ? 'cursor-not-allowed border-[#E4DDD0] bg-[#FAF7F2]/80'
                                : enabled
                                ? 'border-[#CBE2D8] bg-[#F1F8F5] shadow-2xs hover:border-[#2A6F5B]/50'
                                : 'border-[#EFE9DE] bg-[#FAF7F2]/60 hover:border-[#CFC5B4] hover:bg-[#FFFDF9]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-display text-xs font-bold text-[#171412]">
                                {formatPermissionTitle(perm.key)}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-snug text-[#635B52]">
                                {perm.description}
                              </p>
                              <span className="mt-1.5 inline-block rounded bg-black/5 px-1.5 py-0.5 font-mono text-[10px] text-[#635B52]">
                                {perm.key}
                              </span>
                            </div>

                            <span
                              className={`mt-0.5 flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                                selectedRole.isProtected
                                  ? 'bg-[#171412]'
                                  : enabled
                                  ? 'bg-[#2A6F5B]'
                                  : 'bg-[#DFD7C8]'
                              }`}
                            >
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-xs transition-transform ${
                                  enabled ? 'translate-x-4' : 'translate-x-0'
                                }`}
                              >
                                {enabled && (
                                  <Check className="h-3 w-3 text-[#2A6F5B]" />
                                )}
                              </span>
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
        </section>
      </div>
    </div>
  );
};
