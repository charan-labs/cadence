import React, { useState } from 'react';
import {
  X,
  Download,
  Upload,
  Printer,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { GoogleIntegration, UserPreferences } from '../../types/dashboard';
import { TIMEZONES } from '../../utils/calendarUtils';
import { CustomSelect, CustomTimePicker } from '../ui/CustomPickers';

interface SettingsAndSyncModalProps {
  isOpen: boolean;
  preferences: UserPreferences;
  googleIntegration: GoogleIntegration;
  token: string;
  currentYear: number;
  currentMonth: number;
  onClose: () => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  onResetPreferences: () => Promise<void>;
  onImportIcsSuccess: () => void;
  onGoogleSyncChange: () => void;
  onPrintMonths: (months: number[]) => void;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const SettingsAndSyncModal: React.FC<SettingsAndSyncModalProps> = ({
  isOpen,
  preferences,
  googleIntegration,
  token,
  currentYear,
  currentMonth,
  onClose,
  onUpdatePreferences,
  onResetPreferences,
  onImportIcsSuccess,
  onGoogleSyncChange,
  onPrintMonths,
}) => {
  const [tab, setTab] = useState<'general' | 'google' | 'import_export'>(
    'general'
  );
  const [googleEmail, setGoogleEmail] = useState(
    googleIntegration.googleEmail || ''
  );
  const [accessToken, setAccessToken] = useState('');
  const [calendarId, setCalendarId] = useState(
    googleIntegration.calendarId || 'primary'
  );
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [printScope, setPrintScope] = useState<
    'this_month' | 'select_months' | 'all_months'
  >('this_month');
  const [selectedPrintMonths, setSelectedPrintMonths] = useState<number[]>(() => [
    currentMonth,
  ]);

  if (!isOpen) return null;

  const handleExportIcs = async () => {
    const res = await fetch('/api/events/export/ics', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cadence-calendar.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportIcs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await fetch('/api/events/import/ics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ icsContent: text }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        importedCount: number;
        skippedCount: number;
      };
      setSyncMessage(
        `Imported ${data.importedCount} events (${data.skippedCount} duplicates skipped).`
      );
      onImportIcsSuccess();
    }
  };

  const handleConnectGoogle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncError(null);
    setSyncMessage(null);
    setBusy(true);
    try {
      const res = await fetch('/api/integrations/google/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ googleEmail, accessToken, calendarId }),
      });
      if (res.ok) {
        setSyncMessage('Google Calendar integration saved.');
        onGoogleSyncChange();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRunSync = async () => {
    setSyncError(null);
    setSyncMessage(null);
    setBusy(true);
    try {
      const res = await fetch('/api/integrations/google/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        imported?: number;
        exported?: number;
        error?: string;
      };
      if (!res.ok) {
        setSyncError(data.error ?? 'Sync failed.');
      } else {
        setSyncMessage(
          `Synced! Imported ${data.imported ?? 0}, Exported ${
            data.exported ?? 0
          } events.`
        );
        onGoogleSyncChange();
        onImportIcsSuccess();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    await fetch('/api/integrations/google', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setSyncMessage('Disconnected Google Calendar.');
    onGoogleSyncChange();
  };

  const handleRequestBrowserNotifications = async () => {
    if ('Notification' in window) {
      await Notification.requestPermission();
    }
    await onUpdatePreferences({
      browserNotifications: !preferences.browserNotifications,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/45 p-4 backdrop-blur-xs print:hidden"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E4DDD0] bg-[#FFFDF9] p-6 text-[#171412] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#8C8275] hover:bg-[#F2EDE4]"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="font-display text-xl font-bold">
          Calendar Settings &amp; Sync
        </h3>

        <div className="mt-4 flex gap-2 border-b border-[#EFE9DE] pb-3 text-xs font-semibold">
          {(
            [
              ['general', 'Preferences & Notifications'],
              ['google', 'Google Calendar Sync'],
              ['import_export', 'Import / Export / Print'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-xl px-3 py-1.5 ${
                tab === k
                  ? 'bg-[#171412] text-white'
                  : 'bg-[#FAF7F2] text-[#635B52]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {syncMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#CBE2D8] bg-[#E9F3EF] px-3 py-2 text-xs font-medium text-[#1F5444]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{syncMessage}</span>
          </div>
        )}
        {syncError && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#F3D2C9] bg-[#FCEEE9] px-3 py-2 text-xs font-medium text-[#B83B20]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{syncError}</span>
          </div>
        )}

        {tab === 'general' && (
          <div className="mt-5 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-[#635B52]">Theme</label>
                <CustomSelect
                  value={preferences.theme}
                  options={[
                    { value: 'light', label: 'Warm Light' },
                    { value: 'dark', label: 'Obsidian Dark' },
                  ]}
                  onChange={(val) =>
                    onUpdatePreferences({
                      theme: val as 'light' | 'dark',
                    })
                  }
                  className="mt-1 w-full"
                />
              </div>
              <div>
                <label className="font-semibold text-[#635B52]">
                  Week Starts On
                </label>
                <CustomSelect
                  value={String(preferences.weekStartsOn)}
                  options={[
                    { value: '0', label: 'Sunday' },
                    { value: '1', label: 'Monday' },
                  ]}
                  onChange={(val) =>
                    onUpdatePreferences({
                      weekStartsOn: Number(val) as 0 | 1,
                    })
                  }
                  align="right"
                  className="mt-1 w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-[#635B52]">
                  Time Zone
                </label>
                <CustomSelect
                  value={preferences.timezone}
                  options={TIMEZONES.map((tz) => ({
                    value: tz.value,
                    label: tz.label,
                  }))}
                  onChange={(val) => onUpdatePreferences({ timezone: val })}
                  className="mt-1 w-full"
                />
              </div>
              <div>
                <label className="font-semibold text-[#635B52]">Density</label>
                <CustomSelect
                  value={preferences.density}
                  options={[
                    { value: 'comfortable', label: 'Comfortable' },
                    { value: 'compact', label: 'Compact' },
                  ]}
                  onChange={(val) =>
                    onUpdatePreferences({
                      density: val as 'comfortable' | 'compact',
                    })
                  }
                  align="right"
                  className="mt-1 w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-[#635B52]">
                  Working Hours Start
                </label>
                <CustomTimePicker
                  value={preferences.workingHoursStart}
                  onChange={(val) =>
                    onUpdatePreferences({ workingHoursStart: val })
                  }
                  align="left"
                  className="mt-1 w-full"
                />
              </div>
              <div>
                <label className="font-semibold text-[#635B52]">
                  Working Hours End
                </label>
                <CustomTimePicker
                  value={preferences.workingHoursEnd}
                  onChange={(val) =>
                    onUpdatePreferences({ workingHoursEnd: val })
                  }
                  align="right"
                  className="mt-1 w-full"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-[#EFE9DE] pt-3">
              <label className="flex items-center justify-between">
                <span className="font-medium">Hide weekends (Sat &amp; Sun)</span>
                <input
                  type="checkbox"
                  checked={preferences.hideWeekends}
                  onChange={(e) =>
                    onUpdatePreferences({ hideWeekends: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#E85D3F]"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="font-medium">Show declined events</span>
                <input
                  type="checkbox"
                  checked={preferences.showDeclined}
                  onChange={(e) =>
                    onUpdatePreferences({ showDeclined: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#E85D3F]"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="font-medium">Browser notifications</span>
                <input
                  type="checkbox"
                  checked={preferences.browserNotifications}
                  onChange={handleRequestBrowserNotifications}
                  className="h-4 w-4 accent-[#E85D3F]"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="font-medium">Email reminders &amp; daily agenda</span>
                <input
                  type="checkbox"
                  checked={preferences.emailReminders}
                  onChange={(e) =>
                    onUpdatePreferences({ emailReminders: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#E85D3F]"
                />
              </label>

              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => {
                    void onResetPreferences();
                    setSyncMessage('Preferences reset to default.');
                  }}
                  className="rounded-xl border border-[#F3D2C9] px-3 py-1.5 text-xs font-semibold text-[#B83B20] hover:bg-[#FCEEE9]"
                >
                  Reset to Default
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'google' && (
          <div className="mt-5 space-y-4 text-xs">
            <form onSubmit={handleConnectGoogle} className="space-y-3">
              <div>
                <label className="font-semibold text-[#635B52]">
                  Google Account Email
                </label>
                <input
                  type="email"
                  required
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="mt-1 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#635B52]">
                  Google Calendar ID
                </label>
                <input
                  type="text"
                  value={calendarId}
                  onChange={(e) => setCalendarId(e.target.value)}
                  placeholder="primary"
                  className="mt-1 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#635B52]">
                  Google OAuth Access Token
                </label>
                <input
                  type="password"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  placeholder="ya29.a0..."
                  className="mt-1 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3.5 py-2 font-mono"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#171412] px-4 py-2 font-semibold text-white hover:bg-[#2C2622]"
                >
                  Save Connection
                </button>
                {googleIntegration.connected && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRunSync}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2A6F5B] px-4 py-2 font-semibold text-white hover:bg-[#215747]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Two-Way Sync Now
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectGoogle}
                      className="rounded-xl border border-[#F3D2C9] px-3 py-2 font-semibold text-[#B83B20]"
                    >
                      Disconnect
                    </button>
                  </>
                )}
              </div>
            </form>
            {googleIntegration.lastSyncedAt && (
              <p className="font-mono text-[11px] text-[#635B52]">
                Last synced: {googleIntegration.lastSyncedAt}
              </p>
            )}
          </div>
        )}

        {tab === 'import_export' && (
          <div className="mt-5 space-y-3 text-xs">
            <button
              type="button"
              onClick={handleExportIcs}
              className="flex w-full items-center justify-between rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-4 py-3 font-semibold hover:bg-[#F2EDE4]"
            >
              <span>Export Calendar (.ics)</span>
              <Download className="h-4 w-4 text-[#2B59C3]" />
            </button>

            <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-4 py-3 font-semibold hover:bg-[#F2EDE4]">
              <span>Import Calendar (.ics)</span>
              <Upload className="h-4 w-4 text-[#2A6F5B]" />
              <input
                type="file"
                accept=".ics,text/calendar"
                onChange={handleImportIcs}
                className="hidden"
              />
            </label>

            <div className="rounded-2xl border border-[#E4DDD0] bg-[#FAF7F2] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-[#171412]">
                    Print Calendar ({currentYear})
                  </h4>
                  <p className="mt-0.5 text-[11px] text-[#635B52]">
                    Choose which months to print in portrait layout.
                  </p>
                </div>
                <Printer className="h-4 w-4 shrink-0 text-[#E85D3F]" />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['this_month', 'This Month'],
                    ['select_months', 'Select Months'],
                    ['all_months', 'All Months'],
                  ] as const
                ).map(([scopeKey, label]) => (
                  <button
                    key={scopeKey}
                    type="button"
                    onClick={() => setPrintScope(scopeKey)}
                    className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                      printScope === scopeKey
                        ? 'border-[#171412] bg-[#171412] text-white'
                        : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#635B52] hover:border-[#CFC5B4]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {printScope === 'select_months' && (
                <div className="mt-3 space-y-2 rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#635B52]">
                      Select months ({selectedPrintMonths.length} selected)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedPrintMonths([
                            0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
                          ])
                        }
                        className="font-semibold text-[#E85D3F] hover:underline"
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPrintMonths([])}
                        className="font-semibold text-[#8C8275] hover:text-[#171412]"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SHORT_MONTHS.map((mLabel, mIdx) => {
                      const active = selectedPrintMonths.includes(mIdx);
                      return (
                        <button
                          key={mLabel}
                          type="button"
                          onClick={() =>
                            setSelectedPrintMonths((prev) =>
                              prev.includes(mIdx)
                                ? prev.filter((x) => x !== mIdx)
                                : [...prev, mIdx].sort((a, b) => a - b)
                            )
                          }
                          className={`rounded-lg border py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#E85D3F] bg-[#FCEEE9] text-[#B83B20]'
                              : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#635B52] hover:border-[#CFC5B4]'
                          }`}
                        >
                          {mLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={
                  printScope === 'select_months' &&
                  selectedPrintMonths.length === 0
                }
                onClick={() => {
                  const months =
                    printScope === 'all_months'
                      ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
                      : printScope === 'select_months'
                      ? [...selectedPrintMonths].sort((a, b) => a - b)
                      : [currentMonth];
                  onClose();
                  onPrintMonths(months);
                }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#E85D3F] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#D44A2C] disabled:opacity-50"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>
                  {printScope === 'all_months'
                    ? `Print All 12 Months (${currentYear})`
                    : printScope === 'select_months'
                    ? `Print Selected (${selectedPrintMonths.length} ${
                        selectedPrintMonths.length === 1 ? 'month' : 'months'
                      })`
                    : `Print ${FULL_MONTHS[currentMonth]} ${currentYear}`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
