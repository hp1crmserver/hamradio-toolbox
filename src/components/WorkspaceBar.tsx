import React, { useEffect, useState } from 'react';
import { MapPin, Moon, Sun } from 'lucide-react';
import type { OperatorProfile, SolarIndices, ThemeMode } from '../types/ham';

interface WorkspaceBarProps {
  operator: OperatorProfile;
  solar: SolarIndices;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenLocationModal: () => void;
}

function formatLocalTime(date: Date): string {
  return date.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export const WorkspaceBar: React.FC<WorkspaceBarProps> = ({
  operator,
  solar,
  theme,
  onToggleTheme,
  onOpenLocationModal,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const utcStr = now.toISOString().slice(11, 19);
  const localStr = formatLocalTime(now);

  return (
    <div className="w-full border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0D111A]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-slate-600 dark:text-slate-300 min-w-0">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {operator.callsign}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">Grid {operator.location.grid}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline truncate max-w-[200px]">{operator.location.cityLabel}</span>
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:underline font-medium whitespace-nowrap shrink-0"
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ubicación</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 text-slate-600 dark:text-slate-300 w-full sm:w-auto">
          <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px] sm:text-xs">
            <span className="text-slate-900 dark:text-slate-100 font-medium">
              Loc {localStr}
            </span>
            <span aria-hidden="true">·</span>
            <span>UTC {utcStr}</span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">SFI {solar.sfi}</span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">Kp {solar.kp}</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>Oscuro</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
