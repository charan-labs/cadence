import React from 'react';
import { X, Sparkles } from 'lucide-react';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#E4DDD0] bg-[#FFFDF9] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#8C8275] transition-colors hover:bg-[#F2EDE4] hover:text-[#171412]"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FCEEE9] text-[#E85D3F]">
          <Sparkles className="h-5 w-5" />
        </div>

        <h3
          id="preview-modal-title"
          className="mt-4 font-display text-xl font-bold text-[#171412]"
        >
          Landing Page Preview
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#635B52]">
          This is a frontend landing page showcase for Cadence. Authentication and the
          full calendar workspace are intentionally disabled in this preview.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E4DDD0] px-4 py-2 text-sm font-medium text-[#171412] transition-colors hover:bg-[#F2EDE4]"
          >
            Close
          </button>
          <a
            href="#cta"
            onClick={onClose}
            className="rounded-xl bg-[#E85D3F] px-4 py-2 text-sm font-semibold text-[#FFFDF9] transition-colors hover:bg-[#D44A2C]"
          >
            Join Early Access
          </a>
        </div>
      </div>
    </div>
  );
};
