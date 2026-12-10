import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Radio } from 'lucide-react';
import { detectAmateurBand, HAM_BANDS, SPEED_OF_LIGHT_MPS } from '../utils/hamMath';

interface AntennaCalculatorProps {
  initialFreqMHz?: number | null;
  onConsumeInitialFreq?: () => void;
}

type AntennaType = 'dipole' | 'vertical' | 'yagi3' | 'coax_swr';
type FreqUnit = 'Hz' | 'kHz' | 'MHz' | 'GHz';
type LengthUnit = 'm' | 'ft';

const COAX_CABLES = [
  { name: 'RG-58 / RG-174 (PE sólido)', vf: 0.66 },
  { name: 'RG-213 / RG-8 (PE sólido)', vf: 0.66 },
  { name: 'RG-8X / Mini-8 (Foam)', vf: 0.78 },
  { name: 'LMR-400 / Ultraflex', vf: 0.85 },
  { name: 'Línea abierta 450 Ω (Window)', vf: 0.91 },
];

export const AntennaCalculator: React.FC<AntennaCalculatorProps> = ({
  initialFreqMHz,
  onConsumeInitialFreq,
}) => {
  const [freqMHzStr, setFreqMHzStr] = useState<string>('14.200');
  const [freqUnit, setFreqUnit] = useState<FreqUnit>('MHz');
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>('m');

  const [antennaType, setAntennaType] = useState<AntennaType>('dipole');
  const [velocityFactor, setVelocityFactor] = useState<number>(0.95);
  const [dipoleAngle, setDipoleAngle] = useState<number>(180);
  const [coaxVf, setCoaxVf] = useState<number>(0.66);
  const [fwdWatts, setFwdWatts] = useState<number>(100);
  const [refWatts, setRefWatts] = useState<number>(4);

  useEffect(() => {
    if (initialFreqMHz && initialFreqMHz > 0) {
      setFreqUnit('MHz');
      setFreqMHzStr(initialFreqMHz.toFixed(3));
      onConsumeInitialFreq?.();
    }
  }, [initialFreqMHz, onConsumeInitialFreq]);

  const freqMHz = useMemo(() => {
    const raw = parseFloat(freqMHzStr);
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    if (freqUnit === 'Hz') return raw / 1e6;
    if (freqUnit === 'kHz') return raw / 1e3;
    if (freqUnit === 'GHz') return raw * 1000;
    return raw;
  }, [freqMHzStr, freqUnit]);

  const setFromMHz = (mhz: number) => {
    if (freqUnit === 'Hz') setFreqMHzStr(String(Math.round(mhz * 1e6)));
    else if (freqUnit === 'kHz') setFreqMHzStr((mhz * 1e3).toFixed(1));
    else if (freqUnit === 'GHz') setFreqMHzStr((mhz / 1000).toFixed(6));
    else setFreqMHzStr(mhz.toFixed(3));
  };

  const handleWavelengthInput = (metersStr: string) => {
    const meters = parseFloat(metersStr);
    if (!Number.isFinite(meters) || meters <= 0) return;
    const mhz = SPEED_OF_LIGHT_MPS / (meters * 1e6);
    setFromMHz(mhz);
  };

  const bandInfo = useMemo(() => detectAmateurBand(freqMHz), [freqMHz]);

  const formatLen = (meters: number) => {
    if (!Number.isFinite(meters) || meters <= 0) return '—';
    if (lengthUnit === 'ft') {
      const totalFeet = meters * 3.28084;
      const feet = Math.floor(totalFeet);
      const inches = ((totalFeet - feet) * 12).toFixed(1);
      return `${totalFeet.toFixed(2)} ft (${feet}' ${inches}")`;
    }
    return meters >= 1 ? `${meters.toFixed(3)} m` : `${(meters * 100).toFixed(1)} cm`;
  };

  // Antenna geometries
  const antennaMetrics = useMemo(() => {
    if (freqMHz <= 0) return null;
    const freeSpaceLambda = SPEED_OF_LIGHT_MPS / (freqMHz * 1e6);

    // 1. Half-wave dipole
    const dipoleTotalM = (150 * velocityFactor) / freqMHz; // exact k*c/(2f)
    const dipoleLegM = dipoleTotalM / 2;
    const angleFactor = 0.5 + 0.5 * Math.sin(((dipoleAngle / 2) * Math.PI) / 180);
    const estImpedanceDipole = Math.round(73 * (0.65 + 0.35 * angleFactor));

    // 2. Quarter-wave vertical + 4 radials
    const verticalElementM = (75 * velocityFactor) / freqMHz;
    const radialElementM = verticalElementM * 1.05;

    // 3. 3-Element Yagi
    const yagiDrivenM = (142.5 / freqMHz) * (velocityFactor / 0.95);
    const yagiReflectorM = yagiDrivenM * 1.05;
    const yagiDirectorM = yagiDrivenM * 0.95;
    const yagiSpaceRefDrivenM = 0.2 * freeSpaceLambda;
    const yagiSpaceDrivenDirM = 0.15 * freeSpaceLambda;
    const yagiBoomM = yagiSpaceRefDrivenM + yagiSpaceDrivenDirM;

    // 4. Coax Stub & SWR
    const coaxQuarterM = (freeSpaceLambda / 4) * coaxVf;
    const coaxHalfM = (freeSpaceLambda / 2) * coaxVf;
    const rho = fwdWatts > 0 && refWatts >= 0 ? Math.min(0.999, Math.sqrt(Math.min(fwdWatts, refWatts) / fwdWatts)) : 0;
    const swr = rho < 0.999 ? (1 + rho) / (1 - rho) : 99.9;
    const returnLossDb = rho > 0 ? -20 * Math.log10(rho) : 60;
    const reflectedPct = fwdWatts > 0 ? (Math.min(fwdWatts, refWatts) / fwdWatts) * 100 : 0;

    return {
      freeSpaceLambda,
      dipoleTotalM,
      dipoleLegM,
      estImpedanceDipole,
      verticalElementM,
      radialElementM,
      yagiDrivenM,
      yagiReflectorM,
      yagiDirectorM,
      yagiSpaceRefDrivenM,
      yagiSpaceDrivenDirM,
      yagiBoomM,
      coaxQuarterM,
      coaxHalfM,
      swr,
      returnLossDb,
      reflectedPct,
    };
  }, [freqMHz, velocityFactor, dipoleAngle, coaxVf, fwdWatts, refWatts]);

  return (
    <div className="space-y-6">
      {/* Header & Unit Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            Calculadora de Antenas y Conversor de Frecuencias
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Dimensionamiento físico exacto para HF, VHF y UHF con detección automática del plan de bandas IARU.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-1 bg-white dark:bg-[#111622]">
          <button
            type="button"
            onClick={() => setLengthUnit('m')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              lengthUnit === 'm'
                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Métrico (m / cm)
          </button>
          <button
            type="button"
            onClick={() => setLengthUnit('ft')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              lengthUnit === 'ft'
                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Imperial (ft / in)
          </button>
        </div>
      </div>

      {/* Frequency <-> Wavelength Converter Panel */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Conversor Bidireccional de Frecuencia y Longitud de Onda
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            c = 299,792,458 m/s
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
          <div className="md:col-span-5">
            <label htmlFor="calc-freq" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Frecuencia de Operación
            </label>
            <div className="flex gap-2">
              <input
                id="calc-freq"
                type="number"
                step="any"
                min="0.001"
                value={freqMHzStr}
                onChange={(e) => setFreqMHzStr(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <select
                value={freqUnit}
                onChange={(e) => {
                  const nextUnit = e.target.value as FreqUnit;
                  const currentMHz = freqMHz;
                  setFreqUnit(nextUnit);
                  if (currentMHz > 0) {
                    if (nextUnit === 'Hz') setFreqMHzStr(String(Math.round(currentMHz * 1e6)));
                    else if (nextUnit === 'kHz') setFreqMHzStr((currentMHz * 1e3).toFixed(1));
                    else if (nextUnit === 'GHz') setFreqMHzStr((currentMHz / 1000).toFixed(6));
                    else setFreqMHzStr(currentMHz.toFixed(3));
                  }
                }}
                aria-label="Unidad de frecuencia"
                className="px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                <option value="Hz">Hz</option>
                <option value="kHz">kHz</option>
                <option value="MHz">MHz</option>
                <option value="GHz">GHz</option>
              </select>
            </div>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="calc-lambda" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Longitud de Onda Libre (λ en metros)
            </label>
            <input
              id="calc-lambda"
              type="number"
              step="0.01"
              min="0.01"
              value={bandInfo.wavelengthM > 0 ? Number(bandInfo.wavelengthM.toFixed(4)) : ''}
              onChange={(e) => handleWavelengthInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="md:col-span-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14]">
            <div className="text-xs text-slate-500 dark:text-slate-400">Banda Detectada</div>
            <div className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {bandInfo.band ? bandInfo.band.label : 'Fuera de banda'}
            </div>
            <div className="text-xs text-amber-700 dark:text-amber-400 mt-0.5 truncate">
              {bandInfo.segmentHint}
            </div>
          </div>
        </div>

        {/* Unit Conversions Summary Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Kilohertz</span>
            <strong className="text-sm text-slate-900 dark:text-slate-100">
              {(freqMHz * 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} kHz
            </strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Megahertz</span>
            <strong className="text-sm text-slate-900 dark:text-slate-100">
              {freqMHz.toFixed(4)} MHz
            </strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Onda Completa (λ)</span>
            <strong className="text-sm text-slate-900 dark:text-slate-100">
              {formatLen(bandInfo.wavelengthM)}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Media Onda Libre (λ/2)</span>
            <strong className="text-sm text-slate-900 dark:text-slate-100">
              {formatLen(bandInfo.wavelengthM / 2)}
            </strong>
          </div>
        </div>

        {/* Quick Band Selector Bar */}
        <div className="pt-2">
          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Cargar frecuencia de referencia por banda
          </span>
          <div className="flex flex-wrap gap-1.5">
            {HAM_BANDS.map((b) => {
              const active = bandInfo.band?.band === b.band;
              return (
                <button
                  key={b.band}
                  type="button"
                  onClick={() => setFromMHz(b.defaultFreqMHz)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                      : 'bg-slate-50 dark:bg-[#0B0E14] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {b.band} ({b.defaultFreqMHz})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Antenna Geometry & Schematic Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Antenna Controls */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <Radio className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Diseño de Antena y Línea
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'dipole', label: 'Dipolo λ/2' },
              { id: 'vertical', label: 'Vertical λ/4' },
              { id: 'yagi3', label: 'Yagi 3 Elem.' },
              { id: 'coax_swr', label: 'Coaxial y ROE' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setAntennaType(item.id as AntennaType)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  antennaType === item.id
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                    : 'bg-slate-50 dark:bg-[#0B0E14] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {antennaType !== 'coax_swr' ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Factor de velocidad / acortamiento (k)</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {velocityFactor.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.9}
                  max={1.0}
                  step={0.01}
                  value={velocityFactor}
                  onChange={(e) => setVelocityFactor(Number(e.target.value))}
                  className="w-full accent-amber-600"
                />
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  <span>0.90 (Cable forrado)</span>
                  <span>0.95 (Estándar)</span>
                  <span>1.00 (Libre)</span>
                </div>
              </div>

              {antennaType === 'dipole' && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-600 dark:text-slate-400">Ángulo de vértice (Horizontal 180° / V-Inv)</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {dipoleAngle}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={90}
                    max={180}
                    step={5}
                    value={dipoleAngle}
                    onChange={(e) => setDipoleAngle(Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Tipo de Línea Coaxial (Factor de Velocidad)
                </label>
                <select
                  value={coaxVf}
                  onChange={(e) => setCoaxVf(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100"
                >
                  {COAX_CABLES.map((c) => (
                    <option key={c.name} value={c.vf}>
                      {c.name} · VF {c.vf}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Potencia Directa (W)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={fwdWatts}
                    onChange={(e) => setFwdWatts(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Potencia Reflejada (W)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={fwdWatts}
                    value={refWatts}
                    onChange={(e) => setRefWatts(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Numeric Results Table */}
          {antennaMetrics && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-sm">
              {antennaType === 'dipole' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Longitud total del dipolo</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatLen(antennaMetrics.dipoleTotalM)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Cada brazo (×2)</span>
                    <strong className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {formatLen(antennaMetrics.dipoleLegM)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Impedancia estimada</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      ~{antennaMetrics.estImpedanceDipole} Ω (Balun 1:1)
                    </strong>
                  </div>
                </>
              )}

              {antennaType === 'vertical' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Irradiante vertical (λ/4)</span>
                    <strong className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {formatLen(antennaMetrics.verticalElementM)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Radiales elevados (×4)</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatLen(antennaMetrics.radialElementM)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Ángulo radiales para 50 Ω</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">45° inclinados</strong>
                  </div>
                </>
              )}

              {antennaType === 'yagi3' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Reflector (+5%)</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatLen(antennaMetrics.yagiReflectorM)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Elemento excitado</span>
                    <strong className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {formatLen(antennaMetrics.yagiDrivenM)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Director (-5%)</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatLen(antennaMetrics.yagiDirectorM)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Largo mínimo de boom</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatLen(antennaMetrics.yagiBoomM)}
                    </strong>
                  </div>
                </>
              )}

              {antennaType === 'coax_swr' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">ROE / SWR calculada</span>
                    <strong
                      className={`font-mono tabular-nums ${
                        antennaMetrics.swr <= 1.5
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : antennaMetrics.swr <= 2.5
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {antennaMetrics.swr.toFixed(2)} : 1
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Pérdida de retorno / Reflejada</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {antennaMetrics.returnLossDb.toFixed(1)} dB ({antennaMetrics.reflectedPct.toFixed(1)}%)
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Tramo eléctrico λ/4</span>
                    <strong className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {formatLen(antennaMetrics.coaxQuarterM)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Repetidor eléctrico λ/2</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatLen(antennaMetrics.coaxHalfM)}
                    </strong>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right Dynamic SVG Schematic Blueprint */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Esquema Técnico de Cotas ({freqMHz.toFixed(3)} MHz)
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {bandInfo.band ? bandInfo.band.band : 'Custom'}
            </span>
          </div>

          <div className="my-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] p-4 flex items-center justify-center min-h-[300px]">
            {antennaMetrics && antennaType === 'dipole' && (
              <svg viewBox="0 0 600 260" className="w-full max-w-[560px] h-auto">
                {/* Dimension line */}
                <line x1="60" y1="55" x2="540" y2="55" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.2" strokeDasharray="4 4" />
                <text x="300" y="42" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-xs font-mono font-bold">
                  L total = {formatLen(antennaMetrics.dipoleTotalM)}
                </text>

                {/* Dipole legs adjusted by angle */}
                {(() => {
                  const drop = ((180 - dipoleAngle) / 90) * 70;
                  return (
                    <>
                      <line x1="60" y1={105 + drop} x2="290" y2="105" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="4" strokeLinecap="round" />
                      <line x1="310" y1="105" x2="540" y2={105 + drop} className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="4" strokeLinecap="round" />
                      {/* Insulators */}
                      <circle cx="60" cy={105 + drop} r="5" className="fill-slate-700 dark:fill-slate-300" />
                      <circle cx="540" cy={105 + drop} r="5" className="fill-slate-700 dark:fill-slate-300" />
                    </>
                  );
                })()}

                {/* Balun & Feedline */}
                <rect x="288" y="96" width="24" height="22" rx="3" className="fill-slate-800 dark:fill-slate-200" />
                <line x1="300" y1="118" x2="300" y2="235" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="3" />
                <text x="314" y="185" className="fill-slate-600 dark:fill-slate-400 text-[11px] font-mono">
                  Coax 50 Ω + Balun 1:1
                </text>

                <text x="175" y="90" textAnchor="middle" className="fill-amber-700 dark:fill-amber-300 text-xs font-mono font-semibold">
                  {formatLen(antennaMetrics.dipoleLegM)}
                </text>
                <text x="425" y="90" textAnchor="middle" className="fill-amber-700 dark:fill-amber-300 text-xs font-mono font-semibold">
                  {formatLen(antennaMetrics.dipoleLegM)}
                </text>
              </svg>
            )}

            {antennaMetrics && antennaType === 'vertical' && (
              <svg viewBox="0 0 600 260" className="w-full max-w-[560px] h-auto">
                {/* Mast */}
                <line x1="300" y1="165" x2="300" y2="245" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="5" />
                {/* Vertical radiator */}
                <line x1="300" y1="30" x2="300" y2="155" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="4.5" strokeLinecap="round" />
                <rect x="291" y="153" width="18" height="14" rx="2" className="fill-slate-800 dark:fill-slate-200" />
                {/* 45 deg radials */}
                <line x1="295" y1="165" x2="180" y2="235" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.5" />
                <line x1="305" y1="165" x2="420" y2="235" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2.5" />
                <line x1="298" y1="165" x2="225" y2="238" className="stroke-sky-600/60 dark:stroke-sky-400/60" strokeWidth="1.8" strokeDasharray="4 2" />
                <line x1="302" y1="165" x2="375" y2="238" className="stroke-sky-600/60 dark:stroke-sky-400/60" strokeWidth="1.8" strokeDasharray="4 2" />

                <text x="318" y="92" className="fill-amber-700 dark:fill-amber-300 text-xs font-mono font-bold">
                  Irradiante λ/4: {formatLen(antennaMetrics.verticalElementM)}
                </text>
                <text x="430" y="210" className="fill-sky-700 dark:fill-sky-300 text-xs font-mono">
                  Radiales (×4): {formatLen(antennaMetrics.radialElementM)}
                </text>
              </svg>
            )}

            {antennaMetrics && antennaType === 'yagi3' && (
              <svg viewBox="0 0 600 260" className="w-full max-w-[560px] h-auto">
                {/* Boom */}
                <line x1="120" y1="130" x2="480" y2="130" className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="5" />
                {/* Reflector */}
                <line x1="140" y1="25" x2="140" y2="235" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="4" strokeLinecap="round" />
                {/* Driven */}
                <line x1="300" y1="35" x2="300" y2="225" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="4.5" strokeLinecap="round" />
                {/* Director */}
                <line x1="440" y1="45" x2="440" y2="215" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="4" strokeLinecap="round" />

                {/* Direction arrow */}
                <line x1="490" y1="130" x2="565" y2="130" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2.5" />
                <polygon points="565,124 578,130 565,136" className="fill-emerald-600 dark:fill-emerald-400" />
                <text x="530" y="116" textAnchor="middle" className="fill-emerald-600 dark:fill-emerald-400 text-[11px] font-mono font-bold">
                  DX (~7.5 dBi)
                </text>

                <text x="140" y="252" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[11px] font-mono">
                  Ref: {formatLen(antennaMetrics.yagiReflectorM)}
                </text>
                <text x="300" y="252" textAnchor="middle" className="fill-amber-700 dark:fill-amber-300 text-[11px] font-mono font-bold">
                  Exc: {formatLen(antennaMetrics.yagiDrivenM)}
                </text>
                <text x="440" y="252" textAnchor="middle" className="fill-sky-700 dark:fill-sky-300 text-[11px] font-mono">
                  Dir: {formatLen(antennaMetrics.yagiDirectorM)}
                </text>
                <text x="220" y="120" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                  {formatLen(antennaMetrics.yagiSpaceRefDrivenM)}
                </text>
                <text x="370" y="120" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                  {formatLen(antennaMetrics.yagiSpaceDrivenDirM)}
                </text>
              </svg>
            )}

            {antennaMetrics && antennaType === 'coax_swr' && (
              <svg viewBox="0 0 600 260" className="w-full max-w-[560px] h-auto">
                {/* SWR Scale Bar */}
                <text x="50" y="45" className="fill-slate-700 dark:fill-slate-300 text-xs font-mono font-bold">
                  Medidor de ROE (SWR): {antennaMetrics.swr.toFixed(2)} : 1
                </text>
                <rect x="50" y="60" width="500" height="22" rx="4" className="fill-slate-200 dark:fill-slate-800" />
                <rect x="50" y="60" width="160" height="22" rx="4" className="fill-emerald-500/70" />
                <rect x="210" y="60" width="150" height="22" className="fill-amber-500/70" />
                <rect x="360" y="60" width="190" height="22" rx="4" className="fill-rose-500/70" />

                {(() => {
                  const clampedSwr = Math.min(5, Math.max(1, antennaMetrics.swr));
                  const needleX = 50 + ((clampedSwr - 1) / 4) * 500;
                  return (
                    <line
                      x1={needleX}
                      y1="52"
                      x2={needleX}
                      y2="90"
                      className="stroke-slate-900 dark:stroke-white"
                      strokeWidth="3"
                    />
                  );
                })()}

                <text x="50" y="108" className="fill-slate-500 text-[11px] font-mono">1.0:1 Óptima</text>
                <text x="210" y="108" className="fill-slate-500 text-[11px] font-mono">2.0:1 Segura</text>
                <text x="360" y="108" className="fill-slate-500 text-[11px] font-mono">3.0:1 Alta</text>
                <text x="520" y="108" className="fill-slate-500 text-[11px] font-mono">5.0+</text>

                {/* Coax representation */}
                <rect x="70" y="155" width="460" height="26" rx="13" className="fill-slate-800 dark:fill-slate-700" />
                <rect x="70" y="162" width="460" height="12" className="fill-slate-300 dark:fill-slate-400" />
                <line x1="55" y1="168" x2="545" y2="168" className="stroke-amber-500" strokeWidth="3" />
                <text x="300" y="210" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-xs font-mono">
                  λ/4 físico = {formatLen(antennaMetrics.coaxQuarterM)} · λ/2 físico = {formatLen(antennaMetrics.coaxHalfM)} (VF {coaxVf})
                </text>
              </svg>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Consejo práctico: corta los elementos con un margen adicional de 3–5% y ajusta la resonancia mínima con un analizador de antenas o medidor de ROE en tu altura definitiva.
          </p>
        </div>
      </section>
    </div>
  );
};
