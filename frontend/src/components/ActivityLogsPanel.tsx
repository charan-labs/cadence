import React, { useEffect, useState } from 'react';
import {
  History,
  Search,
  Download,
  X,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import type { ActivityLogEntry, Department } from '../types/dashboard';
import { CustomDatePicker, CustomSelect } from './ui/CustomPickers';

interface ActivityLogsPanelProps {
  token: string;
  departments: Department[];
  isCentralAdmin?: boolean;
}

const ACTION_OPTIONS = [
  { value: '', label: 'All Actions' },
  { value: 'event:create', label: 'Event Created' },
  { value: 'event:approve', label: 'Event Approved' },
  { value: 'event:reject', label: 'Event Rejected' },
  { value: 'event:update', label: 'Event Updated' },
  { value: 'event:delete', label: 'Event Deleted' },
  { value: 'user:register', label: 'User Registered' },
  { value: 'user:verify', label: 'User Verified' },
  { value: 'user:role_change', label: 'Role Changed' },
  { value: 'user:delete', label: 'User Deleted' },
  { value: 'permissions:update', label: 'Permissions Updated' },
];

const ROLE_OPTIONS = [
  { value: '', label: 'All Roles' },
  { value: 'Developer', label: 'Developer' },
  { value: 'Super Admin', label: 'Super Admin' },
  { value: 'Manager', label: 'Manager (HOD)' },
  { value: 'Admin', label: 'Admin (Faculty/Coord)' },
  { value: 'User', label: 'User (Student)' },
];

export const ActivityLogsPanel: React.FC<ActivityLogsPanelProps> = ({
  token,
  departments,
  isCentralAdmin = false,
}) => {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [actionType, setActionType] = useState('');
  const [role, setRole] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedLog, setSelectedLog] = useState<ActivityLogEntry | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (actionType) params.set('actionType', actionType);
        if (role) params.set('role', role);
        if (from) params.set('from', from);
        if (to) params.set('to', to);

        const res = await fetch(`/api/logs?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as { logs: ActivityLogEntry[] };
          setLogs(data.logs);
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
  }, [token, q, actionType, role, from, to]);

  const handleExportCsv = async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (actionType) params.set('actionType', actionType);
    if (role) params.set('role', role);
    if (from) params.set('from', from);
    if (to) params.set('to', to);

    const res = await fetch(`/api/logs/export?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cadence-activity-logs.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#E85D3F]" />
            <h2 className="font-display text-xl font-bold text-[#171412]">
              Activity Logs &amp; Audit History
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#635B52]">
            Immutable, database-enforced audit trail of all platform actions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE2D8] bg-[#E9F3EF] px-3 py-1 text-[11px] font-semibold text-[#1F5444]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Immutable
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#171412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2C2622]"
          >
            <Download className="h-3.5 w-3.5 text-[#E85D3F]" />
            Export CSV / Excel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search user, action, event, date..."
            className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] py-1.5 pl-8 pr-3 text-xs focus:border-[#E85D3F] focus:bg-white focus:outline-none"
          />
        </div>
        <CustomSelect
          value={actionType}
          options={ACTION_OPTIONS}
          onChange={setActionType}
        />
        <CustomSelect value={role} options={ROLE_OPTIONS} onChange={setRole} />
        <CustomDatePicker value={from} onChange={setFrom} />
        <div className="flex items-center gap-1.5">
          <CustomDatePicker value={to} onChange={setTo} className="flex-1" />
          {(q || actionType || role || from || to) && (
            <button
              type="button"
              onClick={() => {
                setQ('');
                setActionType('');
                setRole('');
                setFrom('');
                setTo('');
              }}
              className="rounded-xl border border-[#E4DDD0] px-2.5 py-1.5 text-xs font-semibold text-[#B83B20] hover:bg-[#FCEEE9]"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Department Filter Pills (Central Admin only) */}
      {isCentralAdmin && (() => {
        const deptNames = Array.from(
          new Set([
            ...departments.map((d) => d.name),
            ...logs.map((l) => l.department || 'System'),
          ])
        ).sort();
        const deptColorMap = new Map(
          departments.map((d) => [d.name.toLowerCase(), d.color])
        );
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDept('')}
              className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                selectedDept === ''
                  ? 'bg-[#171412] text-white'
                  : 'border border-[#E4DDD0] bg-[#FFFDF9] text-[#635B52]'
              }`}
            >
              All Departments ({logs.length})
            </button>
            {deptNames.map((d) => {
              const color = deptColorMap.get(d.toLowerCase()) ?? '#E85D3F';
              const active = selectedDept === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDept(active ? '' : d)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                    active
                      ? 'text-white'
                      : 'border border-[#E4DDD0] bg-[#FFFDF9] text-[#635B52]'
                  }`}
                  style={active ? { backgroundColor: color } : undefined}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: active ? '#ffffff' : color }}
                  />
                  {d}
                </button>
              );
            })}
          </div>
        );
      })()}

      {/* Logs Grouped by Department */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] py-16 text-xs text-[#635B52]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#E85D3F]" />
          Loading audit logs...
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] py-12 text-center text-sm text-[#8C8275]">
          No activity logs match your filters.
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(
            logs
              .filter((l) => !selectedDept || (l.department || 'System') === selectedDept)
              .reduce<Record<string, ActivityLogEntry[]>>((acc, log) => {
                const dept = log.department || 'System';
                if (!acc[dept]) acc[dept] = [];
                acc[dept].push(log);
                return acc;
              }, {})
          ).map(([deptName, deptLogs]) => (
            <div
              key={deptName}
              className="overflow-hidden rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] shadow-2xs"
            >
              <div className="flex items-center justify-between border-b border-[#E4DDD0] bg-[#FAF7F2] px-4 py-2.5">
                <h3 className="font-display text-sm font-bold text-[#171412]">
                  {deptName}
                </h3>
                <span className="rounded-full border border-[#E4DDD0] bg-[#FFFDF9] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#635B52]">
                  {deptLogs.length} {deptLogs.length === 1 ? 'log' : 'logs'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EFE9DE] bg-[#FAF7F2]/60 font-mono text-[10px] uppercase tracking-wider text-[#635B52]">
                      <th className="px-4 py-2.5">Timestamp</th>
                      <th className="px-4 py-2.5">Department</th>
                      <th className="px-4 py-2.5">Actor</th>
                      <th className="px-4 py-2.5">Action</th>
                      <th className="px-4 py-2.5">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE9DE]">
                    {deptLogs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className="cursor-pointer transition-colors hover:bg-[#FAF7F2]"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#635B52]">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full border border-[#D4DFEE] bg-[#EBF0FA] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1E4193]">
                            {log.department || 'System'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-[#171412]">
                            {log.actorName}
                          </span>{' '}
                          <span className="ml-1 rounded-full bg-[#F2EDE4] px-2 py-0.5 font-mono text-[10px] text-[#635B52]">
                            {log.actorRole}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-[#FCEEE9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#B83B20]">
                            {log.actionType}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#171412]">
                          {log.targetLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Log Detail Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-lg rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-6 text-[#171412] shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedLog(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-[#8C8275] hover:bg-[#F2EDE4]"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="rounded-full bg-[#FCEEE9] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B83B20]">
              {selectedLog.actionType}
            </span>
            <h3 className="mt-2 font-display text-lg font-bold">
              {selectedLog.targetLabel}
            </h3>
            <p className="mt-1 font-mono text-xs text-[#635B52]">
              {selectedLog.actorName} ({selectedLog.actorRole}) ·{' '}
              {new Date(selectedLog.createdAt).toLocaleString()}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#EFE9DE] bg-[#FAF7F2] p-3.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8C8275]">
                  Previous Values
                </p>
                <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-[#635B52]">
                  {JSON.stringify(selectedLog.previousValues, null, 2)}
                </pre>
              </div>
              <div className="rounded-2xl border border-[#CBE2D8] bg-[#F1F8F5] p-3.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1F5444]">
                  Updated Values
                </p>
                <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-[#171412]">
                  {JSON.stringify(selectedLog.updatedValues, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
