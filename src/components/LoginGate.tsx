import React, { useState } from 'react';
import { Crosshair, MapPin, Moon, Radio, Sun } from 'lucide-react';
import type { OperatorProfile, ThemeMode, UserLocation } from '../types/ham';
import {
  isValidCallsign,
  latLonToMaidenhead,
  maidenheadToLatLon,
  QTH_PRESETS,
} from '../utils/hamMath';
import { loadOperatorsMap } from '../utils/storage';
import qslAntennaImg from '../assets/images/qsl_antenna_sunset_1796866493102.jpg';

interface LoginGateProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogin: (profile: OperatorProfile) => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({ theme, onToggleTheme, onLogin }) => {
  const savedOperators = Object.values(loadOperatorsMap());

  const [callsign, setCallsign] = useState<string>(savedOperators[0]?.callsign ?? '');
  const [operatorName, setOperatorName] = useState<string>(savedOperators[0]?.operatorName ?? '');
  const [rigInfo, setRigInfo] = useState<string>(savedOperators[0]?.rigInfo ?? '100W HF / Dipolo');
  const [gridInput, setGridInput] = useState<string>(savedOperators[0]?.location.grid ?? 'EJ08fx');
  const [location, setLocation] = useState<UserLocation>(
    savedOperators[0]?.location ?? {
      lat: 8.9824,
      lon: -79.5199,
      grid: 'EJ08fx',
      cityLabel: 'Ciudad de Panamá, Panamá',
      source: 'preset',
      updatedAt: new Date().toISOString(),
    }
  );
  const [cqZone, setCqZone] = useState<number>(savedOperators[0]?.cqZone ?? 7);
  const [ituZone, setItuZone] = useState<number>(savedOperators[0]?.ituZone ?? 11);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleLocateGps = () => {
    setErrorMsg('');
    if (!('geolocation' in navigator)) {
      setGpsStatus('El navegador no soporta geolocalización. Usa un QTH manual o cuadrícula.');
      return;
    }

    setGpsLoading(true);
    setGpsStatus('Obteniendo coordenadas GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const grid = latLonToMaidenhead(lat, lon, 6);
        setLocation({
          lat,
          lon,
          grid,
          cityLabel: `GPS (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
          source: 'gps',
          updatedAt: new Date().toISOString(),
        });
        setGridInput(grid);
        setGpsLoading(false);
        setGpsStatus(`Ubicación establecida vía GPS · Grid ${grid}`);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatus('Permiso de ubicación denegado. Selecciona un QTH o ingresa tu Grid Maidenhead.');
        } else {
          setGpsStatus('No se pudo obtener GPS preciso. Selecciona un QTH o ingresa tu Grid Maidenhead.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleGridChange = (val: string) => {
    const formatted = val.trim().slice(0, 6);
    setGridInput(formatted);
    const coords = maidenheadToLatLon(formatted);
    if (coords) {
      setLocation({
        lat: Number(coords.lat.toFixed(4)),
        lon: Number(coords.lon.toFixed(4)),
        grid: formatted.slice(0, 4).toUpperCase() + formatted.slice(4).toLowerCase(),
        cityLabel: `Grid ${formatted.slice(0, 4).toUpperCase()}${formatted.slice(4).toLowerCase()}`,
        source: 'manual',
        updatedAt: new Date().toISOString(),
      });
      setGpsStatus(`Coordenadas calculadas desde Grid: ${coords.lat.toFixed(2)}°, ${coords.lon.toFixed(2)}°`);
    }
  };

  const handlePresetSelect = (presetLabel: string) => {
    const found = QTH_PRESETS.find((p) => p.label === presetLabel);
    if (!found) return;
    const grid = latLonToMaidenhead(found.lat, found.lon, 6);
    setLocation({
      lat: found.lat,
      lon: found.lon,
      grid,
      cityLabel: found.label,
      source: 'preset',
      updatedAt: new Date().toISOString(),
    });
    setGridInput(grid);
    setCqZone(found.cqZone);
    setItuZone(found.ituZone);
    setGpsStatus(`QTH seleccionado: ${found.label} (${grid})`);
  };

  const handleQuickOperator = (op: OperatorProfile) => {
    setCallsign(op.callsign);
    setOperatorName(op.operatorName);
    setRigInfo(op.rigInfo ?? '');
    setLocation(op.location);
    setGridInput(op.location.grid);
    setCqZone(op.cqZone ?? 7);
    setItuZone(op.ituZone ?? 11);
    setErrorMsg('');
    setGpsStatus(`Perfil cargado para ${op.callsign} (${op.location.grid})`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCall = callsign.trim().toUpperCase();
    if (!cleanCall) {
      setErrorMsg('Ingresa tu ID de radioaficionado (indicativo) para continuar.');
      return;
    }
    if (!isValidCallsign(cleanCall)) {
      setErrorMsg('Formato de indicativo inválido. Ejemplo válido: HP1CRM, EA4URE, K1ABC, LU1FM.');
      return;
    }

    onLogin({
      callsign: cleanCall,
      operatorName: operatorName.trim() || cleanCall,
      rigInfo: rigInfo.trim() || '100W HF / Dipolo',
      location,
      cqZone,
      ituZone,
      lastLoginAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Minimal clean top bar */}
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0F141E]/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <Radio className="w-5 h-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span className="font-display text-lg font-bold tracking-tight">HamRadio-Toolbox</span>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>
        </div>
      </header>

      {/* Main 2-column balanced layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        {/* Left editorial & station briefing column */}
        <section className="lg:col-span-6 flex flex-col justify-between rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
          <div className="relative h-72 lg:h-80 w-full bg-slate-900">
            <img
              src={qslAntennaImg}
              alt="Torre direccional HF Yagi al atardecer"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <p className="text-xs font-mono uppercase tracking-wider text-amber-300 mb-2">
                Estación de Operaciones HF / VHF / UHF
              </p>
              <h1 className="font-display text-3xl lg:text-4xl font-bold leading-tight text-balance">
                Herramientas de precisión para tu estación de radioaficionado
              </h1>
            </div>
          </div>

          <div className="p-6 lg:p-8 flex-1 flex flex-col justify-between gap-6">
            <p className="text-sm lg:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Inicia sesión con tu indicativo oficial y calibra tu ubicación Maidenhead para obtener trayectos de propagación en tiempo real, cálculos exactos de antenas, registro ADIF y tarjetas QSL listas para enviar.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Propagación en Tiempo Real
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Línea gris solar, índices SFI/Kp y filtros por banda, modo y ubicación.
                </p>
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Antenas & Frecuencias
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Dipolos, verticales, Yagi, líneas coaxiales, ROE y plan de bandas.
                </p>
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Libro de Guardia QSO
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Registro rápido con cálculo automático de distancia, azimut y exportación ADIF.
                </p>
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Estudio de Tarjetas QSL
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Diseño personalizable conectado a tus contactos con descarga PNG.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right login & geolocation form */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 lg:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Acceso de Operador
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Identifícate con tu indicativo y establece tu ubicación QTH
                </p>
              </div>
            </div>

            {savedOperators.length > 0 && (
              <div className="mt-5">
                <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Perfiles guardados en este dispositivo
                </span>
                <div className="flex flex-wrap gap-2">
                  {savedOperators.map((op) => (
                    <button
                      key={op.callsign}
                      type="button"
                      onClick={() => handleQuickOperator(op)}
                      className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        callsign.toUpperCase() === op.callsign
                          ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {op.callsign} · {op.location.grid}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="login-callsign" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    ID de Radioaficionado (Indicativo) *
                  </label>
                  <input
                    id="login-callsign"
                    type="text"
                    value={callsign}
                    onChange={(e) => {
                      setCallsign(e.target.value.toUpperCase());
                      setErrorMsg('');
                    }}
                    placeholder="Ej. HP1CRM"
                    maxLength={12}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-base font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="login-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Nombre del Operador (opcional)
                  </label>
                  <input
                    id="login-name"
                    type="text"
                    value={operatorName}
                    onChange={(e) => setOperatorName(e.target.value)}
                    placeholder="Ej. Carlos Mendoza"
                    maxLength={40}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Location calibration section */}
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0E14]/70 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Ubicación de la Estación (QTH)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLocateGps}
                    disabled={gpsLoading}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{gpsLoading ? 'Localizando...' : 'Establecer mi ubicación (GPS)'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="login-grid" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Cuadrícula Maidenhead (Grid)
                    </label>
                    <input
                      id="login-grid"
                      type="text"
                      value={gridInput}
                      onChange={(e) => handleGridChange(e.target.value)}
                      placeholder="EJ08fx"
                      maxLength={6}
                      className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111622] font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="login-preset" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      O elegir ciudad de referencia
                    </label>
                    <select
                      id="login-preset"
                      value={QTH_PRESETS.some((p) => p.label === location.cityLabel) ? location.cityLabel : ''}
                      onChange={(e) => handlePresetSelect(e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111622] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="">Seleccionar QTH...</option>
                      {QTH_PRESETS.map((p) => (
                        <option key={p.label} value={p.label}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span>
                    Grid: <strong className="text-slate-900 dark:text-slate-100">{location.grid}</strong>
                  </span>
                  <span>
                    Coords:{' '}
                    <strong className="text-slate-900 dark:text-slate-100 tabular-nums">
                      {location.lat.toFixed(3)}°, {location.lon.toFixed(3)}°
                    </strong>
                  </span>
                  <span>
                    CQ {cqZone} / ITU {ituZone}
                  </span>
                </div>

                {gpsStatus && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{gpsStatus}</p>
                )}
              </div>

              <div>
                <label htmlFor="login-rig" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Equipo y Antena (para tarjetas QSL)
                </label>
                <input
                  id="login-rig"
                  type="text"
                  value={rigInfo}
                  onChange={(e) => setRigInfo(e.target.value)}
                  placeholder="Ej. Icom IC-7300 · 100W · Dipolo 40/20m"
                  maxLength={60}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 px-5 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-semibold text-sm transition-colors"
              >
                Entrar a HamRadio-Toolbox
              </button>
            </form>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
            Almacenamiento 100% local en tu navegador (sin nube). Tus contactos QSO, ubicación QTH y plantillas QSL permanecen únicamente en este dispositivo.
          </p>
        </section>
      </main>
    </div>
  );
};
