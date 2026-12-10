import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleSectionProps {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  autoCollapseMobile?: boolean;
  controlledOpen?: boolean;
  onControlledToggle?: () => void;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  summary,
  defaultOpen = true,
  autoCollapseMobile = false,
  controlledOpen,
  onControlledToggle,
  rightAction,
  children,
  className = '',
}) => {
  const [internalOpen, setInternalOpen] = useState<boolean>(() => {
    if (autoCollapseMobile && typeof window !== 'undefined' && window.innerWidth < 1024) {
      return false;
    }
    return defaultOpen;
  });

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const handleToggle = () => {
    if (onControlledToggle) onControlledToggle();
    else setInternalOpen((prev) => !prev);
  };

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-50/70 dark:bg-[#0D111A]/80">
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={isOpen}
          className="flex-1 min-w-0 flex items-center justify-between gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
        >
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </span>
            {summary && (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                {summary}
              </span>
            )}
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
        {rightAction && <div className="shrink-0">{rightAction}</div>}
      </div>

      {isOpen && (
        <div className="p-4 border-t border-slate-200 dark:border-slate-800">{children}</div>
      )}
    </div>
  );
};
