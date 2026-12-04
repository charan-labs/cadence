import React from 'react';
import {
  BarChart3,
  Calendar,
  CheckSquare,
  Clock,
  Download,
  Building2,
} from 'lucide-react';
import type { DashboardAnalytics } from '../../types/dashboard';

interface AnalyticsPanelProps {
  analytics: DashboardAnalytics | null;
  token: string;
  isCentralAdmin?: boolean;
  userDepartment?: string;
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  analytics,
  token,
  isCentralAdmin = false,
  userDepartment = '',
}) => {
  if (!analytics) {
    return (
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-8 text-center text-sm text-[#635B52]">
        Loading analytics...
      </div>
    );
  }

  const handleExportCsv = async () => {
    const res = await fetch('/api/reports/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'college-department-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const deptRows = analytics.departmentReports ?? [];
  const maxDeptCount = Math.max(1, ...deptRows.map((d) => d.totalEvents));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#635B52]">
            <span>Today&apos;s Schedule</span>
            <Clock className="h-4 w-4 text-[#E85D3F]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-[#171412]">
            {analytics.todayEvents}
          </p>
          <p className="mt-1 text-xs text-[#8C8275]">Events scheduled today</p>
        </div>

        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#635B52]">
            <span>This Month</span>
            <Calendar className="h-4 w-4 text-[#2B59C3]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-[#171412]">
            {analytics.monthEvents}
          </p>
          <p className="mt-1 text-xs text-[#8C8275]">Events in current month</p>
        </div>

        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#635B52]">
            <span>Total Events</span>
            <BarChart3 className="h-4 w-4 text-[#D9822B]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-[#171412]">
            {analytics.totalEvents}
          </p>
          <p className="mt-1 text-xs text-[#8C8275]">
            {isCentralAdmin
              ? 'Across all departments'
              : `In ${userDepartment || 'your department'}`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#635B52]">
            <span>Tasks Completed</span>
            <CheckSquare className="h-4 w-4 text-[#2A6F5B]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-[#171412]">
            {analytics.completedTasks}/{analytics.totalTasks}
          </p>
          <p className="mt-1 text-xs text-[#8C8275]">Personal task progress</p>
        </div>
      </div>

      {analytics.collegeSummary && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCEEE9] text-[#E85D3F]">
                  <Building2 className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#171412]">
                    {isCentralAdmin
                      ? 'College-Wide & Department-Wise Reports'
                      : `${userDepartment || deptRows[0]?.department || 'Department'} Report`}
                  </h3>
                  <p className="text-xs text-[#635B52]">
                    {isCentralAdmin
                      ? `${analytics.collegeSummary.totalDepartments} departments · `
                      : deptRows[0]?.hodName
                      ? `HOD: ${deptRows[0].hodName} · `
                      : ''}
                    {analytics.collegeSummary.verifiedUsers} verified ·{' '}
                    {analytics.collegeSummary.pendingUsers} pending verification
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleExportCsv()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#171412] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2C2622]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#CBE2D8] bg-[#E9F3EF] p-3.5">
                <p className="font-display text-2xl font-bold text-[#1F5444]">
                  {analytics.collegeSummary.totalApproved}
                </p>
                <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase text-[#1F5444]">
                  Approved
                </p>
              </div>
              <div className="rounded-xl border border-[#F0D3B4] bg-[#FDF4EB] p-3.5">
                <p className="font-display text-2xl font-bold text-[#9A5212]">
                  {analytics.collegeSummary.totalPending}
                </p>
                <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase text-[#9A5212]">
                  Pending HOD
                </p>
              </div>
              <div className="rounded-xl border border-[#F3D2C9] bg-[#FCEEE9] p-3.5">
                <p className="font-display text-2xl font-bold text-[#B83B20]">
                  {analytics.collegeSummary.totalRejected}
                </p>
                <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase text-[#B83B20]">
                  Rejected
                </p>
              </div>
            </div>

            {!isCentralAdmin && (
              <div className="mt-4 space-y-2 border-t border-[#EFE9DE] pt-4">
                <div className="flex justify-between font-mono text-[11px] text-[#635B52]">
                  <span>Approval Rate</span>
                  <span className="font-semibold text-[#171412]">
                    {analytics.totalEvents > 0
                      ? `${Math.round(
                          (analytics.collegeSummary.totalApproved /
                            analytics.totalEvents) *
                            100
                        )}%`
                      : '0%'}
                  </span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-[#EFE9DE]">
                  <div
                    className="h-full bg-[#2A6F5B]"
                    style={{
                      width: `${
                        (analytics.collegeSummary.totalApproved /
                          Math.max(1, analytics.totalEvents)) *
                        100
                      }%`,
                    }}
                  />
                  <div
                    className="h-full bg-[#D9822B]"
                    style={{
                      width: `${
                        (analytics.collegeSummary.totalPending /
                          Math.max(1, analytics.totalEvents)) *
                        100
                      }%`,
                    }}
                  />
                  <div
                    className="h-full bg-[#B83B20]"
                    style={{
                      width: `${
                        (analytics.collegeSummary.totalRejected /
                          Math.max(1, analytics.totalEvents)) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            {isCentralAdmin &&
              analytics.departmentReports &&
              analytics.departmentReports.length > 0 && (
                <div className="mt-4 overflow-x-auto rounded-xl border border-[#EFE9DE]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#EFE9DE] bg-[#FAF7F2] font-mono text-[10px] uppercase tracking-wider text-[#635B52]">
                        <th className="px-3.5 py-2.5">Department</th>
                        <th className="px-3.5 py-2.5">HOD</th>
                        <th className="px-3.5 py-2.5">Members</th>
                        <th className="px-3.5 py-2.5">Approved</th>
                        <th className="px-3.5 py-2.5">Pending</th>
                        <th className="px-3.5 py-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE9DE]">
                      {analytics.departmentReports.map((row) => (
                        <tr key={row.code} className="hover:bg-[#FAF7F2]/60">
                          <td className="px-3.5 py-2.5 font-semibold text-[#171412]">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: row.color }}
                              />
                              {row.department}{' '}
                              <span className="font-mono text-[10px] text-[#8C8275]">
                                ({row.code})
                              </span>
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 text-[#635B52]">
                            {row.hodName}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono">
                            {row.memberCount}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[#1F5444]">
                            {row.approvedEvents}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[#9A5212]">
                            {row.pendingEvents}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-semibold">
                            {row.totalEvents}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </div>

          <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-[#171412]">
              Recently Created &amp; Updated
            </h3>
            <div className="mt-4 space-y-2.5">
              {analytics.recentEvents.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#8C8275]">
                  No recent events yet.
                </p>
              ) : (
                analytics.recentEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between rounded-xl border border-[#EFE9DE] bg-[#FAF7F2] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-semibold text-[#171412]">
                        {evt.title}
                      </p>
                      <p className="font-mono text-[10px] text-[#8C8275]">
                        {evt.eventDate} · {evt.startTime}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[#635B52]">
                      {evt.updatedAt.slice(0, 10)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {isCentralAdmin && deptRows.length > 0 && (
        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
          <h3 className="font-display text-base font-bold text-[#171412]">
            Events by Department
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {deptRows.map((dept) => (
              <div key={dept.code}>
                <div className="flex justify-between text-xs font-medium text-[#171412]">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: dept.color }}
                    />
                    <span>
                      {dept.department}{' '}
                      <span className="font-mono text-[10px] text-[#8C8275]">
                        ({dept.code})
                      </span>
                    </span>
                  </span>
                  <span className="font-mono">{dept.totalEvents}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EFE9DE]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(dept.totalEvents / maxDeptCount) * 100}%`,
                      backgroundColor: dept.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
