import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Search,
  Calendar,
  Clock,
  MapPin,
  ArrowLeft,
  Check,
} from 'lucide-react';
import type { PersonDirectoryItem, PersonSchedule } from '../types/dashboard';
import { formatTimeDisplay } from '../utils/calendarUtils';

interface PeopleSchedulesPanelProps {
  token: string;
  onReturnToFullCalendar: () => void;
}

export const PeopleSchedulesPanel: React.FC<PeopleSchedulesPanelProps> = ({
  token,
  onReturnToFullCalendar,
}) => {
  const [people, setPeople] = useState<PersonDirectoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [schedules, setSchedules] = useState<PersonSchedule[]>([]);
  const [compareMode, setCompareMode] = useState(false);

  useEffect(() => {
    fetch('/api/people', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        if (r.ok) {
          const data = (await r.json()) as { people: PersonDirectoryItem[] };
          setPeople(data.people);
          if (data.people[0]) {
            setSelectedIds([data.people[0].id]);
          }
        }
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (selectedIds.length === 0) return;
    fetch(
      `/api/people/schedule?userIds=${encodeURIComponent(
        selectedIds.join(',')
      )}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
      .then(async (r) => {
        if (r.ok) {
          const data = (await r.json()) as { schedules: PersonSchedule[] };
          setSchedules(data.schedules);
        }
      })
      .catch(() => {});
  }, [selectedIds, token]);

  const departmentList = useMemo(
    () =>
      Array.from(new Set(people.map((p) => p.department).filter(Boolean))).sort(),
    [people]
  );

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    return people.filter((p) => {
      if (selectedDept && p.department !== selectedDept) return false;
      if (!q) return true;
      return `${p.fullName} ${p.email} ${p.department} ${p.role}`
        .toLowerCase()
        .includes(q);
    });
  }, [people, search, selectedDept]);

  const togglePerson = (id: string) => {
    if (!compareMode) {
      setSelectedIds([id]);
    } else {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#2B59C3]" />
            <h2 className="font-display text-xl font-bold text-[#171412]">
              Individual Person &amp; Schedule Viewer
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#635B52]">
            Inspect an individual&apos;s calendar, organized &amp; participating
            events, or compare multiple schedules side-by-side.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCompareMode((p) => !p)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              compareMode
                ? 'border-[#2B59C3] bg-[#EBF0FA] text-[#1E4193]'
                : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52]'
            }`}
          >
            {compareMode ? 'Comparing Multiple' : 'Compare Schedules'}
          </button>
          <button
            type="button"
            onClick={onReturnToFullCalendar}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#171412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2C2622]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#E85D3F]" />
            Return to Full Calendar
          </button>
        </div>
      </div>

      {/* Split Layout: Person Selector + Schedules */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-4 shadow-2xs lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8275]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, dept, role..."
              className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] py-2 pl-9 pr-3 text-xs focus:border-[#E85D3F] focus:bg-white focus:outline-none"
            />
          </div>
          {departmentList.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDept('')}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                  selectedDept === ''
                    ? 'bg-[#171412] text-white'
                    : 'bg-[#FAF7F2] text-[#635B52] hover:bg-[#EFE9DE]'
                }`}
              >
                All Depts
              </button>
              {departmentList.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDept(d)}
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                    selectedDept === d
                      ? 'bg-[#E85D3F] text-white'
                      : 'bg-[#FAF7F2] text-[#635B52] hover:bg-[#EFE9DE]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 max-h-96 space-y-3 overflow-y-auto">
            {Object.entries(
              filteredPeople.reduce<Record<string, PersonDirectoryItem[]>>(
                (acc, p) => {
                  const dept = p.department || 'Department';
                  if (!acc[dept]) acc[dept] = [];
                  acc[dept].push(p);
                  return acc;
                },
                {}
              )
            ).map(([deptName, members]) => (
              <div key={deptName} className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#635B52]">
                    {deptName}
                  </span>
                  <span className="font-mono text-[10px] text-[#8C8275]">
                    {members.length}
                  </span>
                </div>
                {members.map((p) => {
                  const selected = selectedIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePerson(p.id)}
                      className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition-all ${
                        selected
                          ? 'border-[#E85D3F] bg-[#FDF3F0]'
                          : 'border-[#EFE9DE] bg-[#FAF7F2] hover:border-[#CFC5B4]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-display text-xs font-bold text-[#171412]">
                          {p.fullName}
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#635B52]">
                          {p.role} · {p.department}
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#8C8275]">
                          {p.email}
                        </p>
                      </div>
                      {selected && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E85D3F] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        <section className="space-y-5 lg:col-span-8">
          {schedules.length === 0 ? (
            <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-10 text-center text-sm text-[#8C8275]">
              Select a person on the left to view their schedule.
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-5 ${
                schedules.length > 1 ? 'xl:grid-cols-2' : ''
              }`}
            >
              {schedules.map((sch) => (
                <div
                  key={sch.person.id}
                  className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5 shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-[#EFE9DE] pb-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#171412]">
                        {sch.person.fullName}
                      </h3>
                      <p className="font-mono text-[11px] text-[#635B52]">
                        {sch.person.role} · {sch.person.department} ·{' '}
                        {sch.person.email}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#EBF0FA] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1E4193]">
                      {sch.organizedEvents.length +
                        sch.participatingEvents.length}{' '}
                      events
                    </span>
                  </div>

                  <div className="mt-4 space-y-4">
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8C8275]">
                        Organized Events ({sch.organizedEvents.length})
                      </p>
                      <div className="mt-2 space-y-2">
                        {sch.organizedEvents.length === 0 ? (
                          <p className="text-xs text-[#8C8275]">None</p>
                        ) : (
                          sch.organizedEvents.map((e) => (
                            <div
                              key={e.id}
                              className="rounded-xl border border-[#EFE9DE] bg-[#FAF7F2] px-3 py-2 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-[#171412]">
                                  {e.title}
                                </span>
                                <span className="font-mono text-[10px] text-[#635B52]">
                                  {e.eventDate}
                                </span>
                              </div>
                              <div className="mt-1 flex items-center gap-3 font-mono text-[10px] text-[#8C8275]">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {e.isAllDay
                                    ? 'All day'
                                    : `${formatTimeDisplay(
                                        e.startTime
                                      )} – ${formatTimeDisplay(e.endTime)}`}
                                </span>
                                {e.location && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {e.location}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8C8275]">
                        Participating Events ({sch.participatingEvents.length})
                      </p>
                      <div className="mt-2 space-y-2">
                        {sch.participatingEvents.length === 0 ? (
                          <p className="text-xs text-[#8C8275]">None</p>
                        ) : (
                          sch.participatingEvents.map((e) => (
                            <div
                              key={e.id}
                              className="flex items-center justify-between rounded-xl border border-[#EFE9DE] bg-[#FAF7F2] px-3 py-2 text-xs"
                            >
                              <div>
                                <p className="font-semibold text-[#171412]">
                                  {e.title}
                                </p>
                                <p className="font-mono text-[10px] text-[#8C8275]">
                                  <Calendar className="mr-1 inline h-3 w-3" />
                                  {e.eventDate} · {e.startTime}
                                </p>
                              </div>
                              <span className="rounded-full bg-[#E9F3EF] px-2 py-0.5 font-mono text-[10px] capitalize text-[#1F5444]">
                                {e.rsvpStatus}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
