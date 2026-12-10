/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AntennaCalculator } from './components/AntennaCalculator';
import { FrequencyList } from './components/FrequencyList';
import { Header } from './components/Header';
import { LocationModal } from './components/LocationModal';
import { LoginGate } from './components/LoginGate';
import { PropagationMap } from './components/PropagationMap';
import { QSLGenerator } from './components/QSLGenerator';
import { QSOLogbook } from './components/QSOLogbook';
import { ResourcesHub } from './components/ResourcesHub';
import { WorkspaceBar } from './components/WorkspaceBar';
import type {
  NavCategory,
  OperatorProfile,
  PropagationSpot,
  QSORecord,
  ResourceTab,
  SolarIndices,
  ThemeMode,
  ToolSection,
} from './types/ham';
import { fetchSolarIndices } from './utils/hamMath';
import {
  clearCurrentOperator,
  loadCurrentOperator,
  loadQSOs,
  loadTheme,
  saveOperatorProfile,
  saveQSOs,
  saveTheme,
} from './utils/storage';

const CATEGORY_SECTIONS: Record<NavCategory, Array<{ id: ToolSection; label: string }>> = {
  tools: [
    { id: 'propagation', label: 'Propagación' },
    { id: 'antennas', label: 'Cálculo de Antenas' },
    { id: 'frequencies', label: 'Frequency List' },
  ],
  station: [
    { id: 'logbook', label: 'Libro QSO' },
    { id: 'qsl', label: 'Tarjetas QSL' },
  ],
  resources: [],
};

const RESOURCE_SUBTABS: Array<{ id: ResourceTab; label: string }> = [
  { id: 'qcode', label: 'Q Code' },
  { id: 'bandplan', label: 'Bandplan' },
  { id: 'morse', label: 'Morse Code' },
  { id: 'formulas', label: 'Fórmulas' },
  { id: 'abbreviations', label: 'Abreviaciones' },
  { id: 'glossary', label: 'Glosario' },
];

function getCategoryForTool(tool: ToolSection): NavCategory {
  if (tool === 'logbook' || tool === 'qsl') return 'station';
  if (tool === 'resources') return 'resources';
  return 'tools';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [operator, setOperator] = useState<OperatorProfile | null>(() => loadCurrentOperator());
  const [activeTool, setActiveTool] = useState<ToolSection>('propagation');
  const [activeResourceTab, setActiveResourceTab] = useState<ResourceTab>('qcode');
  const [showLocationModal, setShowLocationModal] = useState(false);

  const [qsos, setQsos] = useState<QSORecord[]>(() => {
    const op = loadCurrentOperator();
    return op ? loadQSOs(op.callsign) : [];
  });

  const [prefillSpot, setPrefillSpot] = useState<PropagationSpot | null>(null);
  const [qslTargetQso, setQslTargetQso] = useState<QSORecord | null>(null);
  const [antennaInitialFreqMHz, setAntennaInitialFreqMHz] = useState<number | null>(null);

  const [solar, setSolar] = useState<SolarIndices>({
    sfi: 148,
    kp: 2.3,
    aIndex: 9,
    ssn: 108,
    source: 'Estimado Solar',
    updatedAtUtc: new Date().toISOString().slice(11, 16) + ' UTC',
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  const refreshSolar = useCallback(async () => {
    const next = await fetchSolarIndices();
    setSolar(next);
  }, []);

  useEffect(() => {
    void refreshSolar();
  }, [refreshSolar]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogin = (profile: OperatorProfile) => {
    saveOperatorProfile(profile);
    setOperator(profile);
    setQsos(loadQSOs(profile.callsign));
    setActiveTool('propagation');
  };

  const handleLogout = () => {
    clearCurrentOperator();
    setOperator(null);
    setShowLocationModal(false);
  };

  const handleUpdateOperator = (updated: OperatorProfile) => {
    saveOperatorProfile(updated);
    setOperator(updated);
  };

  const handleSaveQSOs = (next: QSORecord[]) => {
    if (!operator) return;
    setQsos(next);
    saveQSOs(operator.callsign, next);
  };

  const handlePrefillQSOFromMap = (spot: PropagationSpot) => {
    setPrefillSpot(spot);
    setActiveTool('logbook');
  };

  const handleCreateQSLFromQSO = (qso: QSORecord) => {
    setQslTargetQso(qso);
    setActiveTool('qsl');
  };

  const handleSendFreqToAntenna = (freqMHz: number) => {
    setAntennaInitialFreqMHz(freqMHz);
    setActiveTool('antennas');
  };

  const activeCategory = getCategoryForTool(activeTool);

  const handleSelectCategory = (cat: NavCategory) => {
    if (cat === 'tools' && activeCategory !== 'tools') setActiveTool('propagation');
    else if (cat === 'station' && activeCategory !== 'station') setActiveTool('logbook');
    else if (cat === 'resources') setActiveTool('resources');
  };

  if (!operator) {
    return (
      <LoginGate
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100">
      <Header
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
        operator={operator}
        onLogout={handleLogout}
      />

      {/* Category Sub-Navigation Bar */}
      <div className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-1.5 flex items-center gap-1.5 overflow-x-auto">
          {activeCategory !== 'resources'
            ? CATEGORY_SECTIONS[activeCategory].map((item) => {
                const active = activeTool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTool(item.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })
            : RESOURCE_SUBTABS.map((tab) => {
                const active = activeResourceTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveResourceTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
        </div>
      </div>

      <WorkspaceBar
        operator={operator}
        solar={solar}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenLocationModal={() => setShowLocationModal(true)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-5">
        {activeTool === 'propagation' && (
          <PropagationMap
            operator={operator}
            solar={solar}
            onRefreshSolar={() => void refreshSolar()}
            onPrefillQSO={handlePrefillQSOFromMap}
          />
        )}

        {activeTool === 'antennas' && (
          <AntennaCalculator
            initialFreqMHz={antennaInitialFreqMHz}
            onConsumeInitialFreq={() => setAntennaInitialFreqMHz(null)}
          />
        )}

        {activeTool === 'frequencies' && (
          <FrequencyList onSendToAntennaCalc={handleSendFreqToAntenna} />
        )}

        {activeTool === 'logbook' && (
          <QSOLogbook
            operator={operator}
            qsos={qsos}
            onSaveQSOs={handleSaveQSOs}
            prefillSpot={prefillSpot}
            onClearPrefill={() => setPrefillSpot(null)}
            onCreateQSLFromQSO={handleCreateQSLFromQSO}
          />
        )}

        {activeTool === 'qsl' && (
          <QSLGenerator
            operator={operator}
            qsos={qsos}
            initialQso={qslTargetQso}
            onClearInitialQso={() => setQslTargetQso(null)}
          />
        )}

        {activeTool === 'resources' && (
          <ResourcesHub activeTab={activeResourceTab} />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E]">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>HamRadio-Toolbox · Beta 1 · Almacenamiento local en navegador</span>
          <span>
            Operador: {operator.callsign} · Grid {operator.location.grid} · 73
          </span>
        </div>
      </footer>

      {showLocationModal && (
        <LocationModal
          operator={operator}
          onClose={() => setShowLocationModal(false)}
          onSave={handleUpdateOperator}
        />
      )}
    </div>
  );
}
