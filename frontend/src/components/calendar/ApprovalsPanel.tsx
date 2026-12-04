import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  MapPin,
  User as UserIcon,
  Inbox,
} from 'lucide-react';
import type { DashboardEvent } from '../../types/dashboard';
import { formatTimeDisplay } from '../../utils/calendarUtils';

interface ApprovalsPanelProps {
  events: DashboardEvent[];
  currentUserId: string;
  userDepartment: string;
  canApprove: boolean;
  isCentralAdmin: boolean;
  onReviewEvent: (
    eventId: string,
    decision: 'approved' | 'rejected',
    reason?: string
  ) => Promise<void>;
  onSelectEvent: (event: DashboardEvent) => void;
}

const APPROVAL_BADGE: Record<string, string> = {
  pending: 'border-[#F0D3B4] bg-[#FDF4EB] text-[#9A5212]',
  approved: 'border-[#CBE2D8] bg-[#E9F3EF] text-[#1F5444]',
  rejected: 'border-[#F3D2C9] bg-[#FCEEE9] text-[#B83B20]',
};

export const ApprovalsPanel: React.FC<ApprovalsPanelProps> = ({
  events,
  currentUserId,
  userDepartment,
  canApprove,
  isCentralAdmin,
  onReviewEvent,
  onSelectEvent,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [selectedDept, setSelectedDept] = useState('');

  const pendingQueue = canApprove
    ? events.filter(
        (e) =>
          e.approvalStatus === 'pending' &&
          (isCentralAdmin ||
            e.department.toLowerCase() === userDepartment.toLowerCase())
      )
    : [];

  const deptNames = Array.from(
    new Set(pendingQueue.map((e) => e.department).filter(Boolean))
  ).sort();

  const visiblePending = selectedDept
    ? pendingQueue.filter((e) => e.department === selectedDept)
    : pendingQueue;

  const groupedPending = visiblePending.reduce<Record<string, DashboardEvent[]>>(
    (acc, evt) => {
      const key = evt.department || 'Department';
      if (!acc[key]) acc[key] = [];
      acc[key].push(evt);
      return acc;
    },
    {}
  );

  const mySubmissions = events.filter(
    (e) =>
      e.createdBy === currentUserId &&
      (e.approvalStatus === 'pending' || e.approvalStatus === 'rejected')
  );

  const handleDecision = async (
    eventId: string,
    decision: 'approved' | 'rejected',
    reason?: string
  ) => {
    setBusyId(eventId);
    try {
      await onReviewEvent(eventId, decision, reason);
      setRejectingId(null);
      setRejectReason('');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#171412]">
              {canApprove
                ? isCentralAdmin
                  ? 'Central Event Approval Queue'
                  : `${userDepartment} — Event Approvals`
                : 'My Event Submissions'}
            </h2>
            <p className="mt-1 text-sm text-[#635B52]">
              {canApprove
                ? 'Review faculty and staff event submissions. Approved events become visible to all college departments.'
                : `Events submitted to ${userDepartment} appear on the centralized calendar once approved by your coordinator.`}
            </p>
          </div>
          {canApprove && (
            <span className="rounded-full bg-[#FDF4EB] px-3 py-1 font-mono text-xs font-semibold text-[#9A5212] border border-[#F0D3B4]">
              {pendingQueue.length} pending
            </span>
          )}
        </div>
      </div>

      {canApprove && (
        <div className="space-y-4">
          {isCentralAdmin && deptNames.length > 1 && (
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
                All Departments ({pendingQueue.length})
              </button>
              {deptNames.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDept(d)}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                    selectedDept === d
                      ? 'bg-[#E85D3F] text-white'
                      : 'border border-[#E4DDD0] bg-[#FFFDF9] text-[#635B52]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          {visiblePending.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] py-12 text-center">
              <Inbox className="h-8 w-8 text-[#C5BDB0]" />
              <p className="mt-2 text-sm font-semibold text-[#171412]">
                No pending event submissions
              </p>
              <p className="mt-0.5 text-xs text-[#8C8275]">
                All faculty and staff submissions have been reviewed.
              </p>
            </div>
          ) : (
            Object.entries(groupedPending).map(([deptName, deptEvents]) => (
              <div key={deptName} className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#E4DDD0] pb-1.5">
                  <h3 className="font-display text-sm font-bold text-[#171412]">
                    {deptName}
                  </h3>
                  <span className="rounded-full bg-[#FDF4EB] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#9A5212] border border-[#F0D3B4]">
                    {deptEvents.length} pending
                  </span>
                </div>
                {deptEvents.map((evt) => {
              const isBusy = busyId === evt.id;
              const isRejecting = rejectingId === evt.id;
              return (
                <div
                  key={evt.id}
                  className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[#D4DFEE] bg-[#EBF0FA] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#1E4193]">
                          {evt.department}
                        </span>
                        <span className="rounded-full border border-[#F0D3B4] bg-[#FDF4EB] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#9A5212]">
                          Pending Approval
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectEvent(evt)}
                        className="text-left font-display text-base font-bold text-[#171412] hover:text-[#E85D3F]"
                      >
                        {evt.title}
                      </button>
                      {evt.description && (
                        <p className="text-xs text-[#635B52]">
                          {evt.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px] text-[#635B52]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#8C8275]" />
                          {evt.eventDate}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#8C8275]" />
                          {evt.isAllDay
                            ? 'All day'
                            : `${formatTimeDisplay(
                                evt.startTime
                              )} – ${formatTimeDisplay(evt.endTime)}`}
                        </span>
                        {evt.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#8C8275]" />
                            {evt.location}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <UserIcon className="h-3.5 w-3.5 text-[#8C8275]" />
                          Submitted by {evt.organizerName || 'Faculty/Staff'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecision(evt.id, 'approved')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2A6F5B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#215747] disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(isRejecting ? null : evt.id);
                          setRejectReason('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#F3D2C9] bg-[#FCEEE9] px-3.5 py-2 text-xs font-semibold text-[#B83B20] transition-colors hover:bg-[#F9DDD5] disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>

                  {isRejecting && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EFE9DE] pt-3">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Optional reason for rejection..."
                        className="min-w-56 flex-1 rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3 py-1.5 text-xs focus:border-[#E85D3F] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleDecision(evt.id, 'rejected', rejectReason)
                        }
                        className="rounded-xl bg-[#B83B20] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#992F18]"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
              </div>
            ))
          )}
        </div>
      )}

      {mySubmissions.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#635B52]">
            Your Pending &amp; Rejected Submissions
          </h3>
          {mySubmissions.map((evt) => (
            <div
              key={evt.id}
              onClick={() => onSelectEvent(evt)}
              className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-4 transition-colors hover:border-[#CFC5B4]"
            >
              <div>
                <p className="font-display text-sm font-bold text-[#171412]">
                  {evt.title}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#635B52]">
                  {evt.department} · {evt.eventDate} ·{' '}
                  {evt.isAllDay
                    ? 'All day'
                    : `${formatTimeDisplay(evt.startTime)} – ${formatTimeDisplay(
                        evt.endTime
                      )}`}
                </p>
                {evt.approvalStatus === 'rejected' && evt.rejectionReason && (
                  <p className="mt-1 text-xs text-[#B83B20]">
                    Reason: {evt.rejectionReason}
                  </p>
                )}
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold capitalize ${
                  APPROVAL_BADGE[evt.approvalStatus] ?? APPROVAL_BADGE.pending
                }`}
              >
                {evt.approvalStatus}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
