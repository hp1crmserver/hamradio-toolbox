import React, { useState } from 'react';
import { Crosshair, MapPin, X } from 'lucide-react';
import type { OperatorProfile, UserLocation } from '../types/ham';
import { latLonToMaidenhead, maidenheadToLatLon, QTH_PRESETS } from '../utils/hamMath';

interface LocationModalProps {
  operator: OperatorProfile;
  onClose: () => void;
  onSave: (updated: OperatorProfile) => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({ operator, onClose, onSave }) => {
  const [location, setLocation] = useState<UserLocation>(operator.location);
  const [gridInput, setGridInput] = useState<string>(operator.location.grid);
  const [rigInfo, setRigInfo] = useState<string>(operator.rigInfo ?? '');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [status, setStatus] = useState('');

  const handleGps = () => {
    if (!('geolocation' in navigator)) {
      setStatus('Geolocalización no disponible en este navegador.');
      return;
    }
    setGpsLoading(true);
    setStatus('Consultando GPS...');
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
        setStatus(`Ubicación actualizada vía GPS (${grid}).`);
      },
      () => {
        setGpsLoading(false);
        setStatus('No se pudo obtener GPS. Ingresa tu Grid Maidenhead o elige una ciudad.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleGrid = (val: string) => {
    const clean = val.trim().slice(0, 6);
    setGridInput(clean);
    const coords = maidenheadToLatLon(clean);
    if (coords) {
      const normalized = clean.slice(0, 4).toUpperCase() + clean.slice(4).toLowerCase();
      setLocation({
        lat: Number(coords.lat.toFixed(4)),
        lon: Number(coords.lon.toFixed(4)),
        grid: normalized,
        cityLabel: `Grid ${normalized}`,
        source: 'manual',
        updatedAt: new Date().toISOString(),
      });
      setStatus(`Coordenadas: ${coords.lat.toFixed(2)}°, ${coords.lon.toFixed(2)}°`);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...operator,
      location,
      rigInfo: rigInfo.trim() || operator.rigInfo,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qth-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h2 id="qth-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Ubicación QTH de {operator.callsign}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Actual: <strong className="font-mono text-slate-900 dark:text-slate-100">{location.grid}</strong> ({location.lat.toFixed(2)}°, {location.lon.toFixed(2)}°)
            </span>
            <button
              type="button"
              onClick={handleGps}
              disabled={gpsLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{gpsLoading ? 'Localizando...' : 'Actualizar por GPS'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Grid Maidenhead
              </label>
              <input
                type="text"
                value={gridInput}
                onChange={(e) => handleGrid(e.target.value)}
                maxLength={6}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Ciudad de referencia
              </label>
              <select
                value={QTH_PRESETS.some((p) => p.label === location.cityLabel) ? location.cityLabel : ''}
                onChange={(e) => {
                  const found = QTH_PRESETS.find((p) => p.label === e.target.value);
                  if (!found) return;
                  const g = latLonToMaidenhead(found.lat, found.lon, 6);
                  setLocation({
                    lat: found.lat,
                    lon: found.lon,
                    grid: g,
                    cityLabel: found.label,
                    source: 'preset',
                    updatedAt: new Date().toISOString(),
                  });
                  setGridInput(g);
                }}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-sm"
              >
                <option value="">Elegir QTH...</option>
                {QTH_PRESETS.map((p) => (
                  <option key={p.label} value={p.label}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Equipo y Antena
            </label>
            <input
              type="text"
              value={rigInfo}
              onChange={(e) => setRigInfo(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-sm"
            />
          </div>

          {status && <p className="text-xs text-slate-600 dark:text-slate-300">{status}</p>}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400"
            >
              Guardar ubicación
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
