import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Move,
  ArrowUpDown,
  Pencil,
  Lock,
  Eye,
  Copy,
} from 'lucide-react';

type CursorMode =
  | 'default'
  | 'pointer'
  | 'text'
  | 'add'
  | 'details'
  | 'duplicate'
  | 'delete'
  | 'edit'
  | 'grab'
  | 'resize'
  | 'disabled';

function detectCursorMode(target: EventTarget | null): CursorMode {
  if (!(target instanceof Element)) return 'default';

  const explicit = target.closest<HTMLElement>('[data-cursor]');
  if (explicit) {
    const val = explicit.dataset.cursor as CursorMode | undefined;
    if (val) return val;
  }

  const disabledEl = target.closest<HTMLElement>(
    'button:disabled, input:disabled, select:disabled, [aria-disabled="true"]'
  );
  if (disabledEl) return 'disabled';

  if (
    target.closest(
      'input:not([type="checkbox"]):not([type="radio"]):not([type="date"]):not([type="time"]), textarea'
    )
  ) {
    return 'text';
  }

  if (target.closest('.cursor-ns-resize')) return 'resize';

  const labelledEl = target.closest<HTMLElement>('[aria-label], [title]');
  const ariaLabel =
    labelledEl?.getAttribute('aria-label') ??
    labelledEl?.getAttribute('title') ??
    '';
  const btnText =
    target.closest<HTMLElement>('button, a')?.textContent?.trim() ?? '';

  if (/duplicate|copy/i.test(ariaLabel)) {
    return 'duplicate';
  }
  if (/delete|remove|revoke/i.test(ariaLabel) || /^delete/i.test(btnText)) {
    return 'delete';
  }
  if (/edit/i.test(ariaLabel)) {
    return 'edit';
  }
  if (/create|add/i.test(ariaLabel) || /^(create|new event|add)$/i.test(btnText)) {
    return 'add';
  }

  if (target.closest('[draggable="true"]')) return 'grab';

  if (target.closest('a, button, select, label, [role="button"]')) {
    return 'pointer';
  }

  return 'default';
}

const ACTION_BADGES: Partial<
  Record<CursorMode, { bg: string; icon: React.ReactNode }>
> = {
  add: {
    bg: 'bg-[#2A6F5B] text-white',
    icon: <Plus className="h-2.5 w-2.5" />,
  },
  details: {
    bg: 'bg-[#171412] text-white',
    icon: <Eye className="h-2.5 w-2.5" />,
  },
  duplicate: {
    bg: 'bg-[#7C3AED] text-white',
    icon: <Copy className="h-2.5 w-2.5" />,
  },
  delete: {
    bg: 'bg-[#B83B20] text-white',
    icon: <Trash2 className="h-2.5 w-2.5" />,
  },
  edit: {
    bg: 'bg-[#2B59C3] text-white',
    icon: <Pencil className="h-2.5 w-2.5" />,
  },
  grab: {
    bg: 'bg-[#171412] text-white',
    icon: <Move className="h-2.5 w-2.5" />,
  },
  resize: {
    bg: 'bg-[#D9822B] text-white',
    icon: <ArrowUpDown className="h-2.5 w-2.5" />,
  },
  disabled: {
    bg: 'bg-[#635B52] text-white',
    icon: <Lock className="h-2.5 w-2.5" />,
  },
};

export const CustomCursor: React.FC = () => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<CursorMode>('default');
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [isFinePointer, setIsFinePointer] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)');
    const updatePointer = () => {
      const fine = mq.matches;
      setIsFinePointer(fine);
      if (fine) {
        document.documentElement.classList.add('custom-cursor-active');
      } else {
        document.documentElement.classList.remove('custom-cursor-active');
      }
    };
    updatePointer();
    mq.addEventListener('change', updatePointer);
    return () => {
      mq.removeEventListener('change', updatePointer);
      document.documentElement.classList.remove('custom-cursor-active');
    };
  }, []);

  useEffect(() => {
    if (!isFinePointer) return;

    let rafId = 0;
    let latestX = -100;
    let latestY = -100;

    const move = () => {
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${latestX}px, ${latestY}px, 0)`;
      }
      rafId = 0;
    };

    const onMouseMove = (e: MouseEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (!visible) setVisible(true);
      if (!rafId) {
        rafId = requestAnimationFrame(move);
      }
      setMode(detectCursorMode(e.target));
    };

    const onMouseDown = () => setPressed(true);
    const onMouseUp = () => setPressed(false);
    const onMouseLeave = () => setVisible(false);

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [isFinePointer, visible]);

  if (!isFinePointer || !visible) return null;

  if (mode === 'text') {
    return (
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-100 will-change-transform"
      >
        <div className="-translate-x-1/2 -translate-y-1/2">
          <div className="h-4.5 w-0.5 rounded-full bg-[#E85D3F] shadow-xs" />
        </div>
      </div>
    );
  }

  const badge = ACTION_BADGES[mode];
  const arrowFill = mode === 'pointer' ? '#E85D3F' : '#171412';

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-100 will-change-transform"
    >
      <div
        className={`relative transition-transform duration-100 ${
          pressed ? 'scale-90' : 'scale-100'
        }`}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          className="drop-shadow-sm"
        >
          <path
            d="M3 2L19 11L11.5 13.2L8.5 20.5L3 2Z"
            fill={arrowFill}
            stroke="#FFFDF9"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>

        {badge && (
          <span
            className={`absolute left-3.5 top-3.5 flex h-4 w-4 items-center justify-center rounded-full ring-1 ring-white shadow-sm ${badge.bg}`}
          >
            {badge.icon}
          </span>
        )}
      </div>
    </div>
  );
};
