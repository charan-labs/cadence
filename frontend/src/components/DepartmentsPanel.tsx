import React, { useState } from 'react';
import { Building2, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import type { Department } from '../types/dashboard';
import { CALENDAR_COLOR_SWATCHES } from '../utils/calendarUtils';
import { ConfirmDeleteModal } from './ui/ConfirmDeleteModal';

interface DepartmentsPanelProps {
  departments: Department[];
  onCreateDepartment: (payload: {
    name: string;
    code: string;
    color: string;
  }) => Promise<void>;
  onUpdateDepartment: (
    id: string,
    payload: { name: string; code: string; color: string }
  ) => Promise<void>;
  onDeleteDepartment: (id: string) => Promise<void>;
}

export const DepartmentsPanel: React.FC<DepartmentsPanelProps> = ({
  departments,
  onCreateDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [color, setColor] = useState(CALENDAR_COLOR_SWATCHES[1]);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editColor, setEditColor] = useState('#2B59C3');

  const [confirmDeleteDept, setConfirmDeleteDept] = useState<Department | null>(
    null
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    setSaving(true);
    try {
      await onCreateDepartment({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        color,
      });
      setName('');
      setCode('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim() || !editCode.trim()) return;
    setSaving(true);
    try {
      await onUpdateDepartment(id, {
        name: editName.trim(),
        code: editCode.trim().toUpperCase(),
        color: editColor,
      });
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-5">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-[#E85D3F]" />
          <h2 className="font-display text-xl font-bold text-[#171412]">
            College Departments &amp; Shared Calendars
          </h2>
        </div>
        <p className="mt-1 text-sm text-[#635B52]">
          Each department automatically gets a shared centralized calendar.
          Department coordinators manage their own department&apos;s events, while
          all other departments have view-only access.
        </p>

        <form
          onSubmit={handleCreate}
          className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] p-3.5"
        >
          <div className="min-w-48 flex-1">
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#635B52]">
              Department Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Information Technology"
              className="mt-1 w-full rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-3 py-2 text-xs focus:border-[#E85D3F] focus:outline-none"
            />
          </div>
          <div className="w-28">
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#635B52]">
              Code
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. IT"
              className="mt-1 w-full rounded-xl border border-[#E4DDD0] bg-[#FFFDF9] px-3 py-2 font-mono text-xs uppercase focus:border-[#E85D3F] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#635B52]">
              Calendar Color
            </label>
            <div className="mt-1.5 flex items-center gap-1.5">
              {CALENDAR_COLOR_SWATCHES.slice(0, 6).map((sw) => (
                <button
                  key={sw}
                  type="button"
                  onClick={() => setColor(sw)}
                  className="flex h-6 w-6 items-center justify-center rounded-full"
                  style={{ backgroundColor: sw }}
                >
                  {color === sw && <Check className="h-3.5 w-3.5 text-white" />}
                </button>
              ))}
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E85D3F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D44A2C] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Department
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((dept) => {
          const isEditing = editingId === dept.id;
          return (
            <div
              key={dept.id}
              className="rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-4 shadow-2xs"
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-3 py-1.5 font-mono text-xs uppercase"
                  />
                  <div className="flex gap-1.5">
                    {CALENDAR_COLOR_SWATCHES.slice(0, 6).map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => setEditColor(sw)}
                        className="flex h-5 w-5 items-center justify-center rounded-full"
                        style={{ backgroundColor: sw }}
                      >
                        {editColor === sw && (
                          <Check className="h-3 w-3 text-white" />
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E4DDD0] px-2.5 py-1 text-xs font-medium text-[#635B52]"
                    >
                      <X className="h-3 w-3" />
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveEdit(dept.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#171412] px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      <Check className="h-3 w-3" />
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{ backgroundColor: dept.color }}
                    />
                    <div>
                      <p className="font-display text-sm font-bold text-[#171412]">
                        {dept.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#8C8275]">
                        Code: {dept.code}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(dept.id);
                        setEditName(dept.name);
                        setEditCode(dept.code);
                        setEditColor(dept.color);
                      }}
                      className="rounded-lg p-1.5 text-[#8C8275] hover:bg-[#FAF7F2] hover:text-[#171412]"
                      aria-label={`Edit ${dept.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteDept(dept)}
                      className="rounded-lg p-1.5 text-[#B83B20] hover:bg-[#FCEEE9]"
                      aria-label={`Delete ${dept.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ConfirmDeleteModal
        isOpen={confirmDeleteDept !== null}
        title="Delete Department?"
        description={
          confirmDeleteDept
            ? `Delete "${confirmDeleteDept.name}" and its shared department calendar?`
            : ''
        }
        confirmLabel="Delete Department"
        onCancel={() => setConfirmDeleteDept(null)}
        onConfirm={() => {
          const target = confirmDeleteDept;
          setConfirmDeleteDept(null);
          if (target) void onDeleteDepartment(target.id);
        }}
      />
    </div>
  );
};
