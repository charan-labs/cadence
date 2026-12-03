import React from 'react';
import { BarChart3, Calendar, CheckSquare, Clock } from 'lucide-react';
import type { DashboardAnalytics } from '../../types/dashboard';

interface AnalyticsPanelProps {
  analytics: DashboardAnalytics | null;
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ analytics }) => {
  if (!analytics) {
    return (
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-8 text-center text-sm text-[#635B52]">
        Loading analytics...
      </div>
    );
  }

  const categories = Object.entries(analytics.byCategory);
  const maxCatCount = Math.max(1, ...categories.map(([, c]) => c));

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
          <p className="mt-1 text-xs text-[#8C8275]">Across all calendars</p>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
          <h3 className="font-display text-base font-bold text-[#171412]">
            Total Events by Category
          </h3>
          <div className="mt-4 space-y-3">
            {categories.map(([cat, count]) => (
              <div key={cat}>
                <div className="flex justify-between text-xs font-medium text-[#171412]">
                  <span className="capitalize">{cat}</span>
                  <span className="font-mono">{count}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EFE9DE]">
                  <div
                    className="h-full rounded-full bg-[#E85D3F]"
                    style={{ width: `${(count / maxCatCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
          <h3 className="font-display text-base font-bold text-[#171412]">
            Recently Created &amp; Updated
          </h3>
          <div className="mt-4 space-y-2.5">
            {analytics.recentEvents.map((evt) => (
              <div
                key={evt.id}
                className="flex items-center justify-between rounded-xl border border-[#EFE9DE] bg-[#FAF7F2] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#171412]">{evt.title}</p>
                  <p className="font-mono text-[10px] text-[#8C8275] capitalize">
                    {evt.category} · {evt.eventDate} {evt.startTime}
                  </p>
                </div>
                <span className="font-mono text-[10px] text-[#635B52]">
                  {evt.updatedAt.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
