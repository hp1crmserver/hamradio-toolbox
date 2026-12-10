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
      <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {operator.callsign}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">Grid {operator.location.grid}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[220px]">{operator.location.cityLabel}</span>
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:underline font-medium whitespace-nowrap shrink-0"
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Establecer ubicación</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
            <span className="text-slate-900 dark:text-slate-100 font-medium">
              Local {localStr}
            </span>
            <span aria-hidden="true">·</span>
            <span>UTC {utcStr}</span>
            <span aria-hidden="true">·</span>
            <span>SFI {solar.sfi}</span>
            <span aria-hidden="true">·</span>
            <span>Kp {solar.kp}</span>
            <span aria-hidden="true">·</span>
            <span>SSN {solar.ssn}</span>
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
                <span>Modo claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>Modo oscuro</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
