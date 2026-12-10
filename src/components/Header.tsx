import React from 'react';
import type { NavCategory, OperatorProfile } from '../types/ham';

interface HeaderProps {
  activeCategory: NavCategory;
  onSelectCategory: (cat: NavCategory) => void;
  operator: OperatorProfile;
  onLogout: () => void;
}

const CATEGORIES: Array<{ id: NavCategory; label: string }> = [
  { id: 'tools', label: 'Herramientas' },
  { id: 'station', label: 'Estación' },
  { id: 'resources', label: 'Recursos' },
];

export const Header: React.FC<HeaderProps> = ({
  activeCategory,
  onSelectCategory,
  operator,
  onLogout,
}) => {
  return (
    <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectCategory('tools')}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
        >
          HamRadio-Toolbox
        </button>

        {/* Zone 2: 3 organized top-level sections */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Secciones principales">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`text-sm font-medium pb-0.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-amber-600 dark:border-amber-400 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={onLogout}
          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
        >
          Salir ({operator.callsign})
        </button>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        className="md:hidden flex items-center justify-around border-t border-slate-200 dark:border-slate-800 px-2 py-1.5"
        aria-label="Navegación móvil"
      >
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`px-3.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
