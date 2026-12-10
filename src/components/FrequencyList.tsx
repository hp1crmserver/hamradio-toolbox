import React, { useMemo, useState } from 'react';
import { Calculator, Search } from 'lucide-react';
import type { HamBand } from '../types/ham';
import { CollapsibleSection } from './CollapsibleSection';

interface FrequencyEntry {
  freqMHz: string;
  band: HamBand;
  mode: string;
  category: 'Digital' | 'CW' | 'Fonía' | 'Emergencia' | 'Balizas' | 'Satélites';
  description: string;
  region: string;
}

const FREQUENCY_DIRECTORY: FrequencyEntry[] = [
  { freqMHz: '1.836', band: '160m', mode: 'CW QRP', category: 'CW', description: 'Frecuencia internacional de llamada QRP en 160m', region: 'Global' },
  { freqMHz: '1.840', band: '160m', mode: 'FT8', category: 'Digital', description: 'Sub-banda estándar FT8 Top Band', region: 'Global' },
  { freqMHz: '3.560', band: '80m', mode: 'CW QRP', category: 'CW', description: 'Llamada internacional CW QRP', region: 'Global' },
  { freqMHz: '3.573', band: '80m', mode: 'FT8', category: 'Digital', description: 'Canal principal FT8 80 metros', region: 'Global' },
  { freqMHz: '3.750', band: '80m', mode: 'SSB', category: 'Emergencia', description: 'Centro de actividad de emergencias IARU Región 2', region: 'Región 2' },
  { freqMHz: '3.795', band: '80m', mode: 'SSB', category: 'Fonía', description: 'Ventana DX SSB 80 metros', region: 'Global' },
  { freqMHz: '5.357', band: '60m', mode: 'FT8', category: 'Digital', description: 'Canal digital 60 metros (WRC-15)', region: 'Global' },
  { freqMHz: '7.030', band: '40m', mode: 'CW QRP', category: 'CW', description: 'Frecuencia clásica QRP CW', region: 'Global' },
  { freqMHz: '7.040', band: '40m', mode: 'RTTY / PSK', category: 'Digital', description: 'Centro actividad teletipo y PSK31', region: 'Global' },
  { freqMHz: '7.060', band: '40m', mode: 'SSB', category: 'Emergencia', description: 'Centro de actividad de emergencias IARU', region: 'Global' },
  { freqMHz: '7.074', band: '40m', mode: 'FT8', category: 'Digital', description: 'Canal estándar FT8 40 metros', region: 'Global' },
  { freqMHz: '7.078', band: '40m', mode: 'JS8Call', category: 'Digital', description: 'Red mensajería débil JS8Call', region: 'Global' },
  { freqMHz: '7.171', band: '40m', mode: 'SSTV', category: 'Digital', description: 'Televisión de barrido lento SSTV', region: 'Global' },
  { freqMHz: '7.200', band: '40m', mode: 'SSB / AM', category: 'Fonía', description: 'Llamada general fonía 40 metros', region: 'Región 2' },
  { freqMHz: '10.106', band: '30m', mode: 'CW QRP', category: 'CW', description: 'Llamada QRP CW 30 metros (solo CW/Digital)', region: 'Global' },
  { freqMHz: '10.136', band: '30m', mode: 'FT8', category: 'Digital', description: 'Canal principal FT8 30 metros', region: 'Global' },
  { freqMHz: '14.060', band: '20m', mode: 'CW QRP', category: 'CW', description: 'Frecuencia internacional QRP / SOTA CW', region: 'Global' },
  { freqMHz: '14.074', band: '20m', mode: 'FT8', category: 'Digital', description: 'Canal principal FT8 20 metros', region: 'Global' },
  { freqMHz: '14.080', band: '20m', mode: 'FT4', category: 'Digital', description: 'Canal rápido FT4 para concursos y DX', region: 'Global' },
  { freqMHz: '14.100', band: '20m', mode: 'CW', category: 'Balizas', description: 'Red mundial de balizas IBP / NCDXF (100W-0.1W)', region: 'Global' },
  { freqMHz: '14.230', band: '20m', mode: 'SSTV', category: 'Digital', description: 'Frecuencia mundial SSTV analógica/digital', region: 'Global' },
  { freqMHz: '14.300', band: '20m', mode: 'USB', category: 'Emergencia', description: 'Red Intercontinental de Emergencias y Marítima', region: 'Global' },
  { freqMHz: '14.325', band: '20m', mode: 'USB', category: 'Emergencia', description: 'Red de Huracanes (Hurricane Watch Net)', region: 'Región 2' },
  { freqMHz: '18.100', band: '17m', mode: 'FT8', category: 'Digital', description: 'Canal estándar FT8 17 metros', region: 'Global' },
  { freqMHz: '18.110', band: '17m', mode: 'CW', category: 'Balizas', description: 'Red mundial de balizas IBP / NCDXF', region: 'Global' },
  { freqMHz: '18.130', band: '17m', mode: 'USB', category: 'Fonía', description: 'Llamada general SSB 17 metros', region: 'Global' },
  { freqMHz: '21.060', band: '15m', mode: 'CW QRP', category: 'CW', description: 'Llamada QRP CW 15 metros', region: 'Global' },
  { freqMHz: '21.074', band: '15m', mode: 'FT8', category: 'Digital', description: 'Canal principal FT8 15 metros', region: 'Global' },
  { freqMHz: '21.150', band: '15m', mode: 'CW', category: 'Balizas', description: 'Red mundial de balizas IBP / NCDXF', region: 'Global' },
  { freqMHz: '21.360', band: '15m', mode: 'USB', category: 'Emergencia', description: 'Centro global de emergencias IARU 15m', region: 'Global' },
  { freqMHz: '24.915', band: '12m', mode: 'FT8', category: 'Digital', description: 'Canal principal FT8 12 metros', region: 'Global' },
  { freqMHz: '24.930', band: '12m', mode: 'CW', category: 'Balizas', description: 'Red mundial de balizas IBP / NCDXF', region: 'Global' },
  { freqMHz: '28.060', band: '10m', mode: 'CW QRP', category: 'CW', description: 'Llamada QRP CW 10 metros', region: 'Global' },
  { freqMHz: '28.074', band: '10m', mode: 'FT8', category: 'Digital', description: 'Canal principal FT8 10 metros', region: 'Global' },
  { freqMHz: '28.200', band: '10m', mode: 'CW', category: 'Balizas', description: 'Red mundial de balizas IBP / NCDXF', region: 'Global' },
  { freqMHz: '28.400', band: '10m', mode: 'USB', category: 'Fonía', description: 'Frecuencia internacional de llamada SSB 10m', region: 'Global' },
  { freqMHz: '29.600', band: '10m', mode: 'FM', category: 'Fonía', description: 'Canal internacional Simplex FM 10 metros', region: 'Global' },
  { freqMHz: '50.110', band: '6m', mode: 'USB / CW', category: 'Fonía', description: 'Llamada DX internacional 6 metros', region: 'Global' },
  { freqMHz: '50.313', band: '6m', mode: 'FT8', category: 'Digital', description: 'Canal principal FT8 Banda Mágica', region: 'Global' },
  { freqMHz: '52.525', band: '6m', mode: 'FM', category: 'Fonía', description: 'Llamada nacional Simplex FM 6m', region: 'Región 2' },
  { freqMHz: '144.174', band: '2m', mode: 'FT8', category: 'Digital', description: 'Canal DX troposférico / EME FT8', region: 'Global' },
  { freqMHz: '144.200', band: '2m', mode: 'USB', category: 'Fonía', description: 'Llamada internacional SSB 2 metros', region: 'Global' },
  { freqMHz: '144.390', band: '2m', mode: 'AFSK', category: 'Digital', description: 'Red APRS Norte/Centroamérica', region: 'Región 2' },
  { freqMHz: '144.800', band: '2m', mode: 'AFSK', category: 'Digital', description: 'Red APRS Europa / África', region: 'Región 1' },
  { freqMHz: '145.800', band: '2m', mode: 'FM', category: 'Satélites', description: 'Bajada voz FM Estación Espacial Internacional (ISS)', region: 'Global' },
  { freqMHz: '145.825', band: '2m', mode: 'APRS', category: 'Satélites', description: 'Digipeater APRS Estación Espacial Internacional (ISS)', region: 'Global' },
  { freqMHz: '146.520', band: '2m', mode: 'FM', category: 'Fonía', description: 'Llamada nacional Simplex FM 2 metros', region: 'Región 2' },
  { freqMHz: '432.100', band: '70cm', mode: 'USB / CW', category: 'Fonía', description: 'Llamada DX señales débiles 70cm', region: 'Global' },
  { freqMHz: '437.800', band: '70cm', mode: 'FM', category: 'Satélites', description: 'Repetidor cruzado UHF Estación Espacial Internacional', region: 'Global' },
  { freqMHz: '446.000', band: '70cm', mode: 'FM', category: 'Fonía', description: 'Llamada nacional Simplex FM 70cm', region: 'Región 2' },
];

interface FrequencyListProps {
  onSendToAntennaCalc: (freqMHz: number) => void;
}

const CATEGORIES: Array<'Todas' | FrequencyEntry['category']> = [
  'Todas',
  'Digital',
  'Fonía',
  'CW',
  'Balizas',
  'Emergencia',
  'Satélites',
];

const BANDS: Array<'Todas' | HamBand> = [
  'Todas',
  '160m',
  '80m',
  '60m',
  '40m',
  '30m',
  '20m',
  '17m',
  '15m',
  '12m',
  '10m',
  '6m',
  '2m',
  '70cm',
];

export const FrequencyList: React.FC<FrequencyListProps> = ({ onSendToAntennaCalc }) => {
  const [search, setSearch] = useState('');
  const [bandFilter, setBandFilter] = useState<'Todas' | HamBand>('Todas');
  const [catFilter, setCatFilter] = useState<'Todas' | FrequencyEntry['category']>('Todas');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FREQUENCY_DIRECTORY.filter((item) => {
      if (bandFilter !== 'Todas' && item.band !== bandFilter) return false;
      if (catFilter !== 'Todas' && item.category !== catFilter) return false;
      if (q) {
        const hay = `${item.freqMHz} ${item.band} ${item.mode} ${item.description} ${item.region}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [search, bandFilter, catFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            Directorio de Frecuencias
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Llamada internacional, modos digitales, balizas IBP, emergencias y satélites.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {filtered.length} de {FREQUENCY_DIRECTORY.length} frecuencias
        </span>
      </div>

      {/* Compact Search & Category Filter Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar frecuencia, modo, ISS, QRP, APRS..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  catFilter === cat
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                    : 'bg-slate-50 dark:bg-[#0B0E14] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Auto-collapsible Band Filter Strip on Mobile */}
      <CollapsibleSection
        title="Filtrar por banda (160m–70cm)"
        summary={bandFilter === 'Todas' ? 'Todas las bandas' : `Banda: ${bandFilter}`}
        autoCollapseMobile={true}
      >
        <div className="flex flex-wrap gap-1.5">
          {BANDS.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBandFilter(b)}
              className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                bandFilter === b
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-slate-50 dark:bg-[#0B0E14] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </CollapsibleSection>

      {/* Results: Mobile Cards + Desktop Sticky Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No se encontraron frecuencias con esos criterios.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
              {filtered.map((item) => (
                <div key={`${item.freqMHz}-${item.mode}`} className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                        {item.freqMHz} MHz
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">· {item.band}</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-400">· {item.mode}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSendToAntennaCalc(parseFloat(item.freqMHz))}
                      className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 font-semibold whitespace-nowrap shrink-0"
                    >
                      <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Antena</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">{item.description}</p>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.category} · {item.region}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table with Sticky Header */}
            <div className="hidden md:block overflow-x-auto max-h-[520px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0D111A]">
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                    <th className="py-2.5 px-4 text-right">Frec (MHz)</th>
                    <th className="py-2.5 px-4">Banda</th>
                    <th className="py-2.5 px-4">Modo</th>
                    <th className="py-2.5 px-4">Categoría</th>
                    <th className="py-2.5 px-4">Descripción</th>
                    <th className="py-2.5 px-4">Ámbito</th>
                    <th className="py-2.5 px-4 text-right">Antena</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filtered.map((item) => (
                    <tr
                      key={`${item.freqMHz}-${item.mode}`}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2 px-4 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {item.freqMHz}
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-700 dark:text-slate-300">{item.band}</td>
                      <td className="py-2 px-4 font-mono font-semibold text-amber-700 dark:text-amber-400">
                        {item.mode}
                      </td>
                      <td className="py-2 px-4 text-slate-600 dark:text-slate-300">{item.category}</td>
                      <td className="py-2 px-4 text-slate-700 dark:text-slate-200">{item.description}</td>
                      <td className="py-2 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{item.region}</td>
                      <td className="py-2 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSendToAntennaCalc(parseFloat(item.freqMHz))}
                          className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:underline font-semibold whitespace-nowrap"
                        >
                          <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Calcular antena</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

