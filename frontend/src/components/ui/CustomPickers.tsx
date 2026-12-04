import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { formatYMD, getMonthGridDays, parseYMD } from '../../utils/calendarUtils';

/* -------------------------------------------------------------------------- */
/* CustomSelect                                                               */
/* -------------------------------------------------------------------------- */
interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface CustomSelectProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  icon?: React.ReactNode;
  isDark?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

export function CustomSelect<T extends string>({
  value,
  options,
  onChange,
  icon,
  isDark = false,
  align = 'left',
  className = '',
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`inline-flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
          isDark
            ? 'border-white/15 bg-[#1F1C19] text-[#FFFDF9] hover:border-[#E85D3F]/60'
            : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#171412] hover:border-[#CFC5B4] hover:bg-[#FFFDF9]'
        }`}
      >
        <span className="flex items-center gap-1.5 truncate">
          {icon}
          <span className="truncate">{current?.label}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#8C8275] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } top-full z-50 mt-1.5 max-h-60 min-w-44 overflow-y-auto rounded-2xl border p-1.5 shadow-xl ${
            isDark
              ? 'border-white/15 bg-[#1F1C19] text-[#FFFDF9]'
              : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]'
          }`}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left font-mono text-[11px] transition-colors ${
                  active
                    ? 'bg-[#FCEEE9] font-semibold text-[#B83B20]'
                    : isDark
                    ? 'hover:bg-white/10'
                    : 'hover:bg-[#FAF7F2]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#E85D3F]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CustomDatePicker                                                           */
/* -------------------------------------------------------------------------- */
const MONTH_NAMES = [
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

const TODAY_YMD = formatYMD(new Date());

interface CustomDatePickerProps {
  value: string;
  onChange: (ymd: string) => void;
  isDark?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  isDark = false,
  align = 'left',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const parsed = value ? parseYMD(value) : new Date();
    return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const days = getMonthGridDays(viewMonth.getFullYear(), viewMonth.getMonth());
  const displayLabel = value
    ? parseYMD(value).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : 'Select date';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          if (!open && value) {
            const d = parseYMD(value);
            setViewMonth(new Date(d.getFullYear(), d.getMonth(), 1));
          }
          setOpen((p) => !p);
        }}
        className={`inline-flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
          isDark
            ? 'border-white/15 bg-[#1F1C19] text-[#FFFDF9] hover:border-[#E85D3F]/60'
            : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#171412] hover:border-[#CFC5B4] hover:bg-[#FFFDF9]'
        }`}
      >
        <span>{displayLabel}</span>
        <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#8C8275]" />
      </button>

      {open && (
        <div
          className={`absolute top-full z-50 mt-1.5 w-64 rounded-2xl border p-4 shadow-2xl ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${
            isDark
              ? 'border-white/15 bg-[#1F1C19] text-[#FFFDF9]'
              : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold">
              {MONTH_NAMES[viewMonth.getMonth()]} {viewMonth.getFullYear()}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() =>
                  setViewMonth(
                    new Date(
                      viewMonth.getFullYear(),
                      viewMonth.getMonth() - 1,
                      1
                    )
                  )
                }
                className="rounded-lg p-1 text-[#8C8275] hover:bg-[#E85D3F]/10 hover:text-[#E85D3F]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setViewMonth(
                    new Date(
                      viewMonth.getFullYear(),
                      viewMonth.getMonth() + 1,
                      1
                    )
                  )
                }
                className="rounded-lg p-1 text-[#8C8275] hover:bg-[#E85D3F]/10 hover:text-[#E85D3F]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-y-1 text-center font-mono text-[10px]">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <span key={d} className="py-1 font-semibold text-[#8C8275]">
                {d}
              </span>
            ))}
            {days.map((day, idx) => {
              const ymd = formatYMD(day);
              const inMonth = day.getMonth() === viewMonth.getMonth();
              const isSelected = ymd === value;
              const isToday = ymd === TODAY_YMD;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onChange(ymd);
                    setOpen(false);
                  }}
                  className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] transition-colors ${
                    isSelected
                      ? 'bg-[#E85D3F] font-bold text-white shadow-xs'
                      : isToday
                      ? 'border border-[#E85D3F] font-semibold text-[#E85D3F]'
                      : inMonth
                      ? 'hover:bg-[#E85D3F]/15'
                      : 'opacity-35 hover:opacity-70'
                  }`}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-current/10 pt-2.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => {
                onChange(TODAY_YMD);
                setOpen(false);
              }}
              className="text-[#E85D3F] hover:underline"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[#8C8275] hover:text-[#171412]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* CustomTimePicker                                                           */
/* -------------------------------------------------------------------------- */
const TIME_SLOTS = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, '0');
  const m = i % 2 === 0 ? '00' : '30';
  return `${h}:${m}`;
});

interface CustomTimePickerProps {
  value: string;
  onChange: (hhmm: string) => void;
  isDark?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

export const CustomTimePicker: React.FC<CustomTimePickerProps> = ({
  value,
  onChange,
  isDark = false,
  align = 'left',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`inline-flex w-full items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
          isDark
            ? 'border-white/15 bg-[#1F1C19] text-[#FFFDF9] hover:border-[#E85D3F]/60'
            : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#171412] hover:border-[#CFC5B4] hover:bg-[#FFFDF9]'
        }`}
      >
        <span>{value || '09:00'}</span>
        <Clock className="h-3 w-3 shrink-0 text-[#8C8275]" />
      </button>

      {open && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } top-full z-50 mt-1.5 max-h-56 w-32 overflow-y-auto rounded-2xl border p-1.5 shadow-2xl ${
            isDark
              ? 'border-white/15 bg-[#1F1C19] text-[#FFFDF9]'
              : 'border-[#E4DDD0] bg-[#FFFDF9] text-[#171412]'
          }`}
        >
          {TIME_SLOTS.map((slot) => {
            const active = slot === value;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  onChange(slot);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                  active
                    ? 'bg-[#E85D3F] font-semibold text-white'
                    : isDark
                    ? 'hover:bg-white/10'
                    : 'hover:bg-[#FAF7F2]'
                }`}
              >
                <span>{slot}</span>
                {active && <Check className="h-3 w-3" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
