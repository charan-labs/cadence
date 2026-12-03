import React, { useState } from 'react';
import { Filter, BookmarkPlus, Trash2, X } from 'lucide-react';
import {
  EMPTY_FILTERS,
  type CalendarFiltersState,
  type CalendarSource,
  type SavedFilterPreset,
} from '../../types/dashboard';
import { CALENDAR_COLOR_SWATCHES } from '../../utils/calendarUtils';
import { CustomDatePicker, CustomSelect } from '../ui/CustomPickers';

interface AdvancedFiltersBarProps {
  isOpen: boolean;
  filters: CalendarFiltersState;
  calendars: CalendarSource[];
  savedPresets: SavedFilterPreset[];
  isDark: boolean;
  onChangeFilters: (next: CalendarFiltersState) => void;
  onClearAll: () => void;
  onSavePreset: (name: string) => Promise<void>;
  onDeletePreset: (id: string) => Promise<void>;
  onClose: () => void;
}

export const AdvancedFiltersBar: React.FC<AdvancedFiltersBarProps> = ({
  isOpen,
  filters,
  calendars,
  savedPresets,
  isDark,
  onChangeFilters,
  onClearAll,
  onSavePreset,
  onDeletePreset,
  onClose,
}) => {
  const [presetName, setPresetName] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const setField = <K extends keyof CalendarFiltersState>(
    key: K,
    val: CalendarFiltersState[K]
  ) => {
    onChangeFilters({ ...filters, [key]: val });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (presetName.trim().length < 2) return;
    setSaving(true);
    try {
      await onSavePreset(presetName.trim());
      setPresetName('');
    } finally {
      setSaving(false);
    }
  };

  const surface = isDark
    ? 'border-white/10 bg-[#1F1C19] text-[#FFFDF9]'
    : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]';

  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${surface}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-current/10 pb-3">
        <div className="flex items-center gap-2 text-xs font-bold">
          <Filter className="h-4 w-4 text-[#E85D3F]" />
          <span>Advanced Calendar Filters</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-lg border border-current/15 px-2.5 py-1 text-[11px] font-semibold text-[#B83B20] hover:bg-[#FCEEE9]"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#8C8275] hover:text-[#E85D3F]"
            aria-label="Close filters"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-[#8C8275]">
            From Date
          </label>
          <CustomDatePicker
            value={filters.dateFrom}
            onChange={(v) => setField('dateFrom', v)}
            isDark={isDark}
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-[#8C8275]">
            To Date
          </label>
          <CustomDatePicker
            value={filters.dateTo}
            onChange={(v) => setField('dateTo', v)}
            isDark={isDark}
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-[#8C8275]">
            Category
          </label>
          <CustomSelect
            value={filters.category}
            isDark={isDark}
            onChange={(v) => setField('category', v)}
            options={[
              { value: '', label: 'All Categories' },
              { value: 'college', label: 'College' },
              { value: 'work', label: 'Work' },
              { value: 'meetings', label: 'Meetings' },
              { value: 'personal', label: 'Personal' },
              { value: 'clubs', label: 'Campus Clubs' },
              { value: 'holidays', label: 'Holidays' },
            ]}
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-[#8C8275]">
            Status
          </label>
          <CustomSelect
            value={filters.status}
            isDark={isDark}
            onChange={(v) => setField('status', v)}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-[#8C8275]">
            Calendar
          </label>
          <CustomSelect
            value={filters.calendarId}
            isDark={isDark}
            onChange={(v) => setField('calendarId', v)}
            options={[
              { value: '', label: 'All Calendars' },
              ...calendars.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-[#8C8275]">
            Organizer
          </label>
          <input
            type="text"
            value={filters.organizer}
            onChange={(e) => setField('organizer', e.target.value)}
            placeholder="Organizer name..."
            className="w-full rounded-xl border border-current/15 bg-transparent px-3 py-1.5 text-xs focus:border-[#E85D3F] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-[#8C8275]">
            Participant
          </label>
          <input
            type="text"
            value={filters.participant}
            onChange={(e) => setField('participant', e.target.value)}
            placeholder="Participant email..."
            className="w-full rounded-xl border border-current/15 bg-transparent px-3 py-1.5 text-xs focus:border-[#E85D3F] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-[#8C8275]">
            Department / Group
          </label>
          <input
            type="text"
            value={filters.department}
            onChange={(e) => setField('department', e.target.value)}
            placeholder="e.g., CS, Design, General"
            className="w-full rounded-xl border border-current/15 bg-transparent px-3 py-1.5 text-xs focus:border-[#E85D3F] focus:outline-none"
          />
        </div>
      </div>

      {/* Color filter + Save Preset */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-current/10 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase text-[#8C8275]">
            Color:
          </span>
          <button
            type="button"
            onClick={() => setField('color', '')}
            className={`rounded-full border px-2 py-0.5 text-[10px] ${
              filters.color === '' ? 'bg-[#171412] text-white' : 'border-current/15'
            }`}
          >
            Any
          </button>
          {CALENDAR_COLOR_SWATCHES.slice(0, 6).map((sw) => (
            <button
              key={sw}
              type="button"
              onClick={() => setField('color', sw)}
              className={`h-4 w-4 rounded-full ${
                filters.color === sw ? 'ring-2 ring-[#171412] ring-offset-1' : ''
              }`}
              style={{ backgroundColor: sw }}
            />
          ))}
        </div>

        <form onSubmit={handleSave} className="flex items-center gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Save filter preset..."
            className="w-36 rounded-xl border border-current/15 bg-transparent px-2.5 py-1 text-xs focus:border-[#E85D3F] focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1 rounded-xl bg-[#2A6F5B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#215747]"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Save
          </button>
        </form>
      </div>

      {/* Saved Presets */}
      {savedPresets.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase text-[#8C8275]">
            Saved:
          </span>
          {savedPresets.map((p) => (
            <div
              key={p.id}
              className="inline-flex items-center gap-1 rounded-full border border-current/15 px-2.5 py-0.5 text-[11px]"
            >
              <button
                type="button"
                onClick={() =>
                  onChangeFilters({ ...EMPTY_FILTERS, ...p.filter })
                }
                className="font-semibold hover:text-[#E85D3F]"
              >
                {p.name}
              </button>
              <button
                type="button"
                onClick={() => void onDeletePreset(p.id)}
                className="text-[#8C8275] hover:text-[#B83B20]"
                aria-label={`Delete preset ${p.name}`}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
