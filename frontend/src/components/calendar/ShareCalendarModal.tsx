import React, { useEffect, useState } from 'react';
import { X, Share2, Trash2, UserPlus } from 'lucide-react';
import type { CalendarShare, CalendarSource } from '../../types/dashboard';
import { ConfirmDeleteModal } from '../ui/ConfirmDeleteModal';

interface ShareCalendarModalProps {
  calendar: CalendarSource | null;
  token: string;
  onClose: () => void;
}

export const ShareCalendarModal: React.FC<ShareCalendarModalProps> = ({
  calendar,
  token,
  onClose,
}) => {
  const [shares, setShares] = useState<CalendarShare[]>([]);
  const [email, setEmail] = useState('');
  const [permissionLevel, setPermissionLevel] =
    useState<CalendarShare['permissionLevel']>('view_details');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmRemoveShare, setConfirmRemoveShare] =
    useState<CalendarShare | null>(null);

  useEffect(() => {
    if (!calendar) return;
    fetch(`/api/calendars/${calendar.id}/shares`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        if (r.ok) {
          const d = (await r.json()) as { shares: CalendarShare[] };
          setShares(d.shares);
        }
      })
      .catch(() => {});
  }, [calendar, token]);

  if (!calendar) return null;

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/calendars/${calendar.id}/share`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: email.trim(), permissionLevel }),
      });
      const data = (await res.json()) as {
        share?: CalendarShare;
        error?: string;
      };
      if (!res.ok || !data.share) {
        setError(data.error ?? 'Could not share calendar.');
        return;
      }
      setShares((prev) => [
        ...prev.filter((s) => s.email !== data.share!.email),
        data.share!,
      ]);
      setEmail('');
    } catch {
      setError('Network error while sharing.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveShare = async (shareId: string) => {
    await fetch(`/api/calendars/${calendar.id}/shares/${shareId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setShares((prev) => prev.filter((s) => s.id !== shareId));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-6 text-[#171412] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#8C8275] hover:bg-[#F2EDE4]"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <Share2 className="h-5 w-5 text-[#E85D3F]" />
          <h3 className="font-display text-lg font-bold">
            Share &ldquo;{calendar.name}&rdquo;
          </h3>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-[#F3D2C9] bg-[#FCEEE9] px-3 py-2 text-xs font-medium text-[#B83B20]">
            {error}
          </p>
        )}

        <form onSubmit={handleShare} className="mt-4 space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Colleague or student email"
            className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#E85D3F] focus:outline-none"
          />
          <div className="flex gap-2">
            <select
              value={permissionLevel}
              onChange={(e) =>
                setPermissionLevel(
                  e.target.value as CalendarShare['permissionLevel']
                )
              }
              className="flex-1 rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3 py-2 text-xs font-medium"
            >
              <option value="view_only">View only (Free/Busy)</option>
              <option value="view_details">View event details</option>
              <option value="make_changes">Make changes to events</option>
              <option value="manage_sharing">Manage sharing</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E85D3F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D44A2C]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Share
            </button>
          </div>
        </form>

        <div className="mt-5 space-y-2 border-t border-[#EFE9DE] pt-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C8275]">
            People with access ({shares.length})
          </p>
          {shares.length === 0 ? (
            <p className="text-xs text-[#8C8275]">
              Only you can access this calendar right now.
            </p>
          ) : (
            shares.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-[#EFE9DE] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#171412]">{s.fullName}</p>
                  <p className="font-mono text-[10px] text-[#635B52]">
                    {s.email} · {s.permissionLevel.replace('_', ' ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmRemoveShare(s)}
                  className="rounded p-1 text-[#B83B20] hover:bg-[#FCEEE9]"
                  aria-label="Remove access"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={confirmRemoveShare !== null}
        title="Remove Calendar Access?"
        description={
          confirmRemoveShare
            ? `Are you sure you want to remove ${confirmRemoveShare.fullName} (${confirmRemoveShare.email}) from "${calendar.name}"?`
            : ''
        }
        confirmLabel="Remove Access"
        onCancel={() => setConfirmRemoveShare(null)}
        onConfirm={() => {
          const target = confirmRemoveShare;
          setConfirmRemoveShare(null);
          if (target) void handleRemoveShare(target.id);
        }}
      />
    </div>
  );
};
