import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  isDark?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Delete',
  isDark = false,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#171412]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-sm rounded-2xl border p-6 shadow-2xl ${
          isDark
            ? 'border-white/15 bg-[#1F1C19] text-[#FFFDF9]'
            : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]'
        }`}
      >
        <button
          type="button"
          onClick={onCancel}
          className="absolute right-4 top-4 rounded-lg p-1 text-[#8C8275] hover:bg-black/5"
          aria-label="Cancel"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FCEEE9] text-[#B83B20]">
          <AlertTriangle className="h-5 w-5" />
        </div>

        <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#635B52]">
          {description}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
              isDark
                ? 'border-white/15 hover:bg-white/10'
                : 'border-[#E4DDD0] hover:bg-[#F2EDE4]'
            }`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-[#B83B20] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#9E2F18]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
