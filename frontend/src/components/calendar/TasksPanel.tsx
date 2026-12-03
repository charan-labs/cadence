import React, { useState } from 'react';
import { Check, Plus, Trash2, X, CheckSquare, Clock } from 'lucide-react';
import type { TaskItem } from '../../types/dashboard';
import { CustomDatePicker, CustomTimePicker } from '../ui/CustomPickers';
import { ConfirmDeleteModal } from '../ui/ConfirmDeleteModal';

interface TasksPanelProps {
  isOpen: boolean;
  tasks: TaskItem[];
  isDark: boolean;
  onClose: () => void;
  onCreateTask: (payload: {
    title: string;
    dueDate: string;
    dueTime: string;
    reminderMinutes: number;
  }) => Promise<void>;
  onToggleTask: (task: TaskItem) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
}

export const TasksPanel: React.FC<TasksPanelProps> = ({
  isOpen,
  tasks,
  isDark,
  onClose,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [dueTime, setDueTime] = useState('17:00');
  const [adding, setAdding] = useState(false);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState<TaskItem | null>(
    null
  );

  if (!isOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) return;
    setAdding(true);
    try {
      await onCreateTask({
        title: title.trim(),
        dueDate,
        dueTime,
        reminderMinutes: 15,
      });
      setTitle('');
    } finally {
      setAdding(false);
    }
  };

  const surface = isDark
    ? 'border-white/10 bg-[#1F1C19] text-[#FFFDF9]'
    : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]';

  return (
    <aside
      className={`w-full shrink-0 rounded-2xl border p-4 shadow-xl lg:w-72 ${surface}`}
    >
      <div className="flex items-center justify-between border-b border-current/10 pb-3">
        <div className="flex items-center gap-2">
          <CheckSquare className="h-4 w-4 text-[#2A6F5B]" />
          <h3 className="font-display text-sm font-bold">
            Tasks &amp; Personal Plan
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-[#8C8275] hover:text-[#E85D3F]"
          aria-label="Close tasks"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleAdd} className="mt-3 space-y-2">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task or deadline..."
          className={`w-full rounded-xl border px-3 py-2 text-xs focus:border-[#E85D3F] focus:outline-none ${
            isDark
              ? 'border-white/15 bg-white/5 text-white'
              : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#171412]'
          }`}
        />
        <div className="flex items-center gap-1.5">
          <CustomDatePicker
            value={dueDate}
            onChange={setDueDate}
            isDark={isDark}
            align="right"
            className="flex-1"
          />
          <CustomTimePicker
            value={dueTime}
            onChange={setDueTime}
            isDark={isDark}
            className="w-22"
          />
          <button
            type="submit"
            disabled={adding}
            className="inline-flex h-8 items-center justify-center rounded-xl bg-[#2A6F5B] px-2.5 text-white hover:bg-[#215747]"
            aria-label="Add task"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </form>

      <div className="mt-4 max-h-96 space-y-2 overflow-y-auto">
        {tasks.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#8C8275]">
            No tasks yet. Add your daily priorities above.
          </p>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 ${
                isDark
                  ? 'border-white/10 bg-white/5'
                  : 'border-[#EFE9DE] bg-[#FAF7F2]'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleTask(task)}
                className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    task.completed
                      ? 'border-[#2A6F5B] bg-[#2A6F5B] text-white'
                      : 'border-[#CFC5B4]'
                  }`}
                >
                  {task.completed && <Check className="h-3 w-3" />}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-medium ${
                      task.completed ? 'line-through opacity-50' : ''
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-[#8C8275]">
                    <Clock className="h-2.5 w-2.5" />
                    {task.dueDate} {task.dueTime && `· ${task.dueTime}`}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteTask(task)}
                className="rounded p-1 text-[#B83B20] hover:bg-[#FCEEE9]"
                aria-label="Delete task"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      <ConfirmDeleteModal
        isOpen={confirmDeleteTask !== null}
        title="Delete Task?"
        description={
          confirmDeleteTask
            ? `Are you sure you want to delete "${confirmDeleteTask.title}"?`
            : ''
        }
        confirmLabel="Delete Task"
        isDark={isDark}
        onCancel={() => setConfirmDeleteTask(null)}
        onConfirm={() => {
          const target = confirmDeleteTask;
          setConfirmDeleteTask(null);
          if (target) void onDeleteTask(target.id);
        }}
      />
    </aside>
  );
};
