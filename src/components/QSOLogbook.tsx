import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Clock, Download, FileText, Plus, Search, Trash2 } from 'lucide-react';
import type {
  HamBand,
  OperatingMode,
  OperatorProfile,
  PropagationSpot,
  QSLStatus,
  QSORecord,
} from '../types/ham';
import {
  calculateGreatCircle,
  exportQSOsToADIF,
  HAM_BANDS,
  maidenheadToLatLon,
} from '../utils/hamMath';
import { CollapsibleSection } from './CollapsibleSection';

interface QSOLogbookProps {
  operator: OperatorProfile;
  qsos: QSORecord[];
  onSaveQSOs: (next: QSORecord[]) => void;
  prefillSpot: PropagationSpot | null;
  onClearPrefill: () => void;
  onCreateQSLFromQSO: (qso: QSORecord) => void;
}

const MODES: OperatingMode[] = ['SSB', 'CW', 'FT8', 'FT4', 'RTTY', 'JS8', 'FM'];
const QSL_STATES: QSLStatus[] = ['Pendiente', 'Enviada', 'Confirmada'];

function getDefaultRst(mode: OperatingMode): string {
  if (mode === 'FT8' || mode === 'FT4' || mode === 'JS8') return '-08';
  if (mode === 'CW' || mode === 'RTTY') return '599';
  return '59';
}

export const QSOLogbook: React.FC<QSOLogbookProps> = ({
  operator,
  qsos,
  onSaveQSOs,
  prefillSpot,
  onClearPrefill,
  onCreateQSLFromQSO,
}) => {
  const nowIso = new Date().toISOString();
  const [callsign, setCallsign] = useState('');
  const [dateUtc, setDateUtc] = useState(nowIso.slice(0, 10));
  const [timeUtc, setTimeUtc] = useState(nowIso.slice(11, 16));
  const [band, setBand] = useState<HamBand>('20m');
  const [freqMHz, setFreqMHz] = useState('14.200');
  const [mode, setMode] = useState<OperatingMode>('SSB');
  const [rstSent, setRstSent] = useState('59');
  const [rstRcvd, setRstRcvd] = useState('59');
  const [grid, setGrid] = useState('');
  const [qth, setQth] = useState('');
  const [name, setName] = useState('');
  const [powerWatts, setPowerWatts] = useState<number>(100);
  const [qslStatus, setQslStatus] = useState<QSLStatus>('Pendiente');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [formOpen, setFormOpen] = useState<boolean>(() => qsos.length === 0 || Boolean(prefillSpot));

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBand, setFilterBand] = useState<'Todas' | HamBand>('Todas');
  const [filterMode, setFilterMode] = useState<'Todos' | OperatingMode>('Todos');
  const [filterQsl, setFilterQsl] = useState<'Todos' | QSLStatus>('Todos');

  useEffect(() => {
    if (!prefillSpot) return;
    setFormOpen(true);
    const t = new Date().toISOString();
    setCallsign(prefillSpot.dxCallsign);
    setDateUtc(t.slice(0, 10));
    setTimeUtc(t.slice(11, 16));
    setBand(prefillSpot.band);
    setFreqMHz(prefillSpot.freqMHz.toFixed(3));
    setMode(prefillSpot.mode);
    const rst =
      prefillSpot.mode === 'FT8' || prefillSpot.mode === 'FT4' || prefillSpot.mode === 'JS8'
        ? `${prefillSpot.snrDb >= 0 ? '+' : ''}${String(prefillSpot.snrDb).padStart(2, '0')}`
        : getDefaultRst(prefillSpot.mode);
    setRstSent(rst);
    setRstRcvd(rst);
    setGrid(prefillSpot.dxGrid);
    setQth(prefillSpot.dxQth);
    setNotes(prefillSpot.comment);
    onClearPrefill();
  }, [prefillSpot, onClearPrefill]);

  const setNowUtc = () => {
    const t = new Date().toISOString();
    setDateUtc(t.slice(0, 10));
    setTimeUtc(t.slice(11, 16));
  };

  const handleBandChange = (nextBand: HamBand) => {
    setBand(nextBand);
    const def = HAM_BANDS.find((b) => b.band === nextBand);
    if (def) {
      if (mode === 'FT8' || mode === 'FT4') setFreqMHz(def.ft8MHz.toFixed(3));
      else if (mode === 'CW') setFreqMHz(def.cwMHz.toFixed(3));
      else setFreqMHz(def.ssbMHz.toFixed(3));
    }
  };

  const handleModeChange = (nextMode: OperatingMode) => {
    setMode(nextMode);
    const defRst = getDefaultRst(nextMode);
    setRstSent(defRst);
    setRstRcvd(defRst);
    const def = HAM_BANDS.find((b) => b.band === band);
    if (def) {
      if (nextMode === 'FT8' || nextMode === 'FT4') setFreqMHz(def.ft8MHz.toFixed(3));
      else if (nextMode === 'CW') setFreqMHz(def.cwMHz.toFixed(3));
      else setFreqMHz(def.ssbMHz.toFixed(3));
    }
  };

  const handleAddQSO = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCall = callsign.trim().toUpperCase();
    if (!cleanCall || cleanCall.length < 3) {
      setFormError('Ingresa un indicativo válido del corresponsal.');
      return;
    }

    let distanceKm: number | undefined;
    let bearingDeg: number | undefined;
    const coords = grid.trim() ? maidenheadToLatLon(grid.trim()) : null;
    if (coords) {
      const gc = calculateGreatCircle(operator.location.lat, operator.location.lon, coords.lat, coords.lon);
      distanceKm = gc.distanceKm;
      bearingDeg = gc.bearingDeg;
    }

    const record: QSORecord = {
      id: `qso-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      callsign: cleanCall,
      dateUtc,
      timeUtc,
      band,
      freqMHz: freqMHz.trim() || '14.200',
      mode,
      rstSent: rstSent.trim() || '59',
      rstRcvd: rstRcvd.trim() || '59',
      grid: grid.trim().slice(0, 6),
      qth: qth.trim(),
      name: name.trim(),
      powerWatts: Number(powerWatts) || 100,
      distanceKm,
      bearingDeg,
      qslStatus,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    onSaveQSOs([record, ...qsos]);
    setCallsign('');
    setGrid('');
    setQth('');
    setName('');
    setNotes('');
    setFormError('');
    setNowUtc();
  };

  const handleLoadSamples = () => {
    const today = new Date().toISOString().slice(0, 10);
    const samples: Array<Omit<QSORecord, 'id' | 'createdAt' | 'distanceKm' | 'bearingDeg'>> = [
      {
        callsign: 'EA4URE',
        dateUtc: today,
        timeUtc: '18:42',
        band: '15m',
        freqMHz: '21.255',
        mode: 'SSB',
        rstSent: '59',
        rstRcvd: '57',
        grid: 'IN80dj',
        qth: 'Madrid, España',
        name: 'Elena',
        powerWatts: 100,
        qslStatus: 'Confirmada',
        notes: 'Señal clara en 15m',
      },
      {
        callsign: 'JA1RL',
        dateUtc: today,
        timeUtc: '13:15',
        band: '20m',
        freqMHz: '14.074',
        mode: 'FT8',
        rstSent: '-09',
        rstRcvd: '-12',
        grid: 'PM95vq',
        qth: 'Tokio, Japón',
        name: 'Kenji',
        powerWatts: 50,
        qslStatus: 'Enviada',
        notes: 'Apertura paso largo',
      },
      {
        callsign: 'K1TTT',
        dateUtc: today,
        timeUtc: '20:10',
        band: '40m',
        freqMHz: '7.028',
        mode: 'CW',
        rstSent: '599',
        rstRcvd: '589',
        grid: 'FN32kk',
        qth: 'Massachusetts, EE. UU.',
        name: 'David',
        powerWatts: 100,
        qslStatus: 'Confirmada',
        notes: 'CQ DX 25 WPM',
      },
      {
        callsign: 'LU1FM',
        dateUtc: today,
        timeUtc: '22:05',
        band: '10m',
        freqMHz: '28.420',
        mode: 'SSB',
        rstSent: '59',
        rstRcvd: '59',
        grid: 'FF98pj',
        qth: 'Santa Fe, Argentina',
        name: 'Martín',
        powerWatts: 100,
        qslStatus: 'Pendiente',
        notes: 'Propagación Norte-Sur excelente',
      },
    ];

    const enriched: QSORecord[] = samples.map((s, idx) => {
      const c = maidenheadToLatLon(s.grid);
      const gc = c ? calculateGreatCircle(operator.location.lat, operator.location.lon, c.lat, c.lon) : null;
      return {
        ...s,
        id: `sample-${Date.now()}-${idx}`,
        distanceKm: gc?.distanceKm,
        bearingDeg: gc?.bearingDeg,
        createdAt: new Date().toISOString(),
      };
    });

    onSaveQSOs([...enriched, ...qsos]);
  };

  const handleCycleQsl = (id: string) => {
    const next = qsos.map((q) => {
      if (q.id !== id) return q;
      const idx = QSL_STATES.indexOf(q.qslStatus);
      const nextStatus = QSL_STATES[(idx + 1) % QSL_STATES.length];
      return { ...q, qslStatus: nextStatus };
    });
    onSaveQSOs(next);
  };

  const handleDeleteQSO = (id: string) => {
    onSaveQSOs(qsos.filter((q) => q.id !== id));
  };

  const filteredQsos = useMemo(() => {
    const s = searchTerm.trim().toUpperCase();
    return qsos.filter((q) => {
      if (filterBand !== 'Todas' && q.band !== filterBand) return false;
      if (filterMode !== 'Todos' && q.mode !== filterMode) return false;
      if (filterQsl !== 'Todos' && q.qslStatus !== filterQsl) return false;
      if (s) {
        const hay = `${q.callsign} ${q.grid} ${q.qth} ${q.name} ${q.notes}`.toUpperCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [qsos, searchTerm, filterBand, filterMode, filterQsl]);

  const stats = useMemo(() => {
    const uniqueCalls = new Set(qsos.map((q) => q.callsign)).size;
    const uniqueGrids = new Set(qsos.map((q) => q.grid.slice(0, 4)).filter(Boolean)).size;
    const maxDx = qsos.reduce((max, q) => Math.max(max, q.distanceKm ?? 0), 0);
    const confirmed = qsos.filter((q) => q.qslStatus === 'Confirmada').length;
    return { total: qsos.length, uniqueCalls, uniqueGrids, maxDx, confirmed };
  }, [qsos]);

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportADIF = () => {
    const adif = exportQSOsToADIF(filteredQsos, operator.callsign, operator.location.grid);
    downloadFile(`log_${operator.callsign}.adi`, adif, 'text/plain;charset=utf-8');
  };

  const handleExportCSV = () => {
    const header = 'Fecha_UTC,Hora_UTC,Indicativo,Banda,Frec_MHz,Modo,RST_Env,RST_Rec,Grid,QTH,Nombre,Potencia_W,Distancia_km,Azimut,QSL,Notas';
    const lines = filteredQsos.map((q) =>
      [
        q.dateUtc,
        q.timeUtc,
        q.callsign,
        q.band,
        q.freqMHz,
        q.mode,
        q.rstSent,
        q.rstRcvd,
        q.grid,
        `"${q.qth.replace(/"/g, '""')}"`,
        `"${q.name.replace(/"/g, '""')}"`,
        q.powerWatts,
        q.distanceKm ?? '',
        q.bearingDeg ?? '',
        q.qslStatus,
        `"${q.notes.replace(/"/g, '""')}"`,
      ].join(',')
    );
    downloadFile(`log_${operator.callsign}.csv`, [header, ...lines].join('\n'), 'text/csv;charset=utf-8');
  };

  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 14;

    const drawHeader = (pageNum: number) => {
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, pageW, 22, 'F');
      doc.setTextColor(248, 250, 252);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(`HamRadio-Toolbox · Libro de Guardia QSO (${operator.callsign})`, margin, 10);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(
        `Operador: ${operator.operatorName} | Grid: ${operator.location.grid} | QTH: ${operator.location.cityLabel} | Total QSOs: ${filteredQsos.length}`,
        margin,
        17
      );
      doc.text(`Pág. ${pageNum}`, pageW - margin - 14, 17);

      // Table column headers
      const yHead = 28;
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, yHead - 5, pageW - margin * 2, 7, 'F');
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('Fecha/Hora UTC', margin + 2, yHead);
      doc.text('Indicativo', margin + 35, yHead);
      doc.text('Banda', margin + 62, yHead);
      doc.text('Frec MHz', margin + 78, yHead);
      doc.text('Modo', margin + 100, yHead);
      doc.text('RST E/R', margin + 116, yHead);
      doc.text('Grid', margin + 138, yHead);
      doc.text('Dist / Az', margin + 158, yHead);
      doc.text('QSL', margin + 186, yHead);
      doc.text('Notas / QTH', margin + 210, yHead);
    };

    let pageNum = 1;
    drawHeader(pageNum);
    let y = 36;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);

    filteredQsos.forEach((q, idx) => {
      if (y > pageH - 14) {
        doc.addPage();
        pageNum += 1;
        drawHeader(pageNum);
        y = 36;
      }

      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y - 4.2, pageW - margin * 2, 6.2, 'F');
      }

      doc.setTextColor(15, 23, 42);
      doc.text(`${q.dateUtc} ${q.timeUtc}z`, margin + 2, y);
      doc.setFont('helvetica', 'bold');
      doc.text(q.callsign.slice(0, 12), margin + 35, y);
      doc.setFont('helvetica', 'normal');
      doc.text(q.band, margin + 62, y);
      doc.text(String(q.freqMHz).slice(0, 9), margin + 78, y);
      doc.text(q.mode, margin + 100, y);
      doc.text(`${q.rstSent}/${q.rstRcvd}`, margin + 116, y);
      doc.text(q.grid || '—', margin + 138, y);
      doc.text(q.distanceKm ? `${q.distanceKm}km ${q.bearingDeg ?? 0}°` : '—', margin + 158, y);
      doc.text(q.qslStatus, margin + 186, y);
      const extra = [q.qth, q.notes].filter(Boolean).join(' · ').slice(0, 38);
      doc.text(extra || '—', margin + 210, y);

      y += 6.2;
    });

    doc.save(`libro_guardia_${operator.callsign}.pdf`);
  };

  return (
    <div className="space-y-4">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            Libro de Guardia QSO ({operator.callsign})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredQsos.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111622] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportADIF}
            disabled={filteredQsos.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111622] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ADIF (.adi)</span>
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            disabled={filteredQsos.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      {/* Compact 4-column KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total QSOs', value: stats.total.toLocaleString('es-ES'), sub: `${stats.confirmed} QSL confirmadas` },
          { label: 'Indicativos Únicos', value: stats.uniqueCalls.toLocaleString('es-ES'), sub: 'Estaciones únicas' },
          { label: 'Cuadrículas', value: stats.uniqueGrids.toLocaleString('es-ES'), sub: 'Campos Maidenhead' },
          {
            label: 'DX Máximo',
            value: stats.maxDx > 0 ? `${stats.maxDx.toLocaleString('es-ES')} km` : '—',
            sub: `Desde ${operator.location.grid}`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] px-4 py-3"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{kpi.label}</div>
            <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
              {kpi.value}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Collapsible QSO Log Entry Form */}
      <CollapsibleSection
        title="Registrar Nuevo Contacto QSO"
        summary={formOpen ? 'Completa los campos' : 'Clic para abrir formulario'}
        controlledOpen={formOpen}
        onControlledToggle={() => setFormOpen((v) => !v)}
        rightAction={
          formOpen ? (
            <button
              type="button"
              onClick={setNowUtc}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
            >
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span>UTC ahora</span>
            </button>
          ) : null
        }
      >
        <form onSubmit={handleAddQSO} className="space-y-3">

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <div className="col-span-2 sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Indicativo *
            </label>
            <input
              type="text"
              value={callsign}
              onChange={(e) => {
                setCallsign(e.target.value.toUpperCase());
                setFormError('');
              }}
              placeholder="Ej. EA4URE"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-sm font-bold uppercase text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Fecha UTC</label>
            <input
              type="date"
              value={dateUtc}
              onChange={(e) => setDateUtc(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Hora UTC</label>
            <input
              type="time"
              value={timeUtc}
              onChange={(e) => setTimeUtc(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Banda</label>
            <select
              value={band}
              onChange={(e) => handleBandChange(e.target.value as HamBand)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs text-slate-900 dark:text-white"
            >
              {HAM_BANDS.map((b) => (
                <option key={b.band} value={b.band}>
                  {b.band}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Frec (MHz)</label>
            <input
              type="text"
              value={freqMHz}
              onChange={(e) => setFreqMHz(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs tabular-nums text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Modo</label>
            <select
              value={mode}
              onChange={(e) => handleModeChange(e.target.value as OperatingMode)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs text-slate-900 dark:text-white"
            >
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Potencia (W)</label>
            <input
              type="number"
              min={1}
              max={2000}
              value={powerWatts}
              onChange={(e) => setPowerWatts(Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs tabular-nums text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">RST Env.</label>
            <input
              type="text"
              value={rstSent}
              onChange={(e) => setRstSent(e.target.value)}
              maxLength={6}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">RST Rec.</label>
            <input
              type="text"
              value={rstRcvd}
              onChange={(e) => setRstRcvd(e.target.value)}
              maxLength={6}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Grid QTH</label>
            <input
              type="text"
              value={grid}
              onChange={(e) => setGrid(e.target.value)}
              placeholder="IN80dj"
              maxLength={6}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Ciudad / País</label>
            <input
              type="text"
              value={qth}
              onChange={(e) => setQth(e.target.value)}
              placeholder="Madrid, EA"
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Nombre</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Operador"
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">QSL</label>
            <select
              value={qslStatus}
              onChange={(e) => setQslStatus(e.target.value as QSLStatus)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-xs text-slate-900 dark:text-white"
            >
              {QSL_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Notas</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Antena, propagación..."
                className="flex-1 min-w-0 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Guardar QSO</span>
              </button>
            </div>
          </div>
        </div>

        {formError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>}
      </form>
      </CollapsibleSection>

      {/* Filter & Logbook Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar indicativo, grid, notas..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={filterBand}
              onChange={(e) => setFilterBand(e.target.value as 'Todas' | HamBand)}
              aria-label="Filtrar por banda"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14]"
            >
              <option value="Todas">Todas las bandas</option>
              {HAM_BANDS.map((b) => (
                <option key={b.band} value={b.band}>
                  {b.band}
                </option>
              ))}
            </select>

            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as 'Todos' | OperatingMode)}
              aria-label="Filtrar por modo"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14]"
            >
              <option value="Todos">Todos los modos</option>
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={filterQsl}
              onChange={(e) => setFilterQsl(e.target.value as 'Todos' | QSLStatus)}
              aria-label="Filtrar por estado QSL"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14]"
            >
              <option value="Todos">Estado QSL: Todos</option>
              {QSL_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {qsos.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Aún no hay contactos registrados para {operator.callsign}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Utiliza el formulario superior para registrar tu primer QSO, selecciona una estación desde el Mapa de Propagación o carga ejemplos para explorar el libro.
            </p>
            <button
              type="button"
              onClick={handleLoadSamples}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cargar 4 contactos QSO de ejemplo
            </button>
          </div>
        ) : filteredQsos.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Ningún contacto coincide con los filtros actuales.
          </div>
        ) : (
          <>
            {/* Mobile compact QSO cards */}
            <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
              {filteredQsos.map((q) => (
                <div key={q.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                        {q.callsign}
                      </span>
                      <span className="font-mono text-xs text-amber-700 dark:text-amber-400">
                        {q.band} {q.mode}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {q.dateUtc} {q.timeUtc}z
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>
                      RST {q.rstSent}/{q.rstRcvd} · {q.grid || '—'} {q.distanceKm ? `· ${q.distanceKm} km` : ''}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleCycleQsl(q.id)}
                        className="font-medium underline"
                      >
                        {q.qslStatus}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCreateQSLFromQSO(q)}
                        className="text-amber-700 dark:text-amber-400 font-semibold"
                      >
                        QSL
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQSO(q.id)}
                        className="text-rose-500"
                        aria-label={`Eliminar ${q.callsign}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop scrollable table */}
            <div className="hidden md:block overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0D111A] border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                  <tr>
                    <th className="py-2.5 px-4">Fecha / Hora UTC</th>
                    <th className="py-2.5 px-4">Indicativo</th>
                    <th className="py-2.5 px-4">Banda / Frec</th>
                    <th className="py-2.5 px-4">Modo</th>
                    <th className="py-2.5 px-4">RST E/R</th>
                    <th className="py-2.5 px-4">Grid / QTH</th>
                    <th className="py-2.5 px-4 text-right">Dist. / Az</th>
                    <th className="py-2.5 px-4">Estado QSL</th>
                    <th className="py-2.5 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredQsos.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-2 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {q.dateUtc} {q.timeUtc}z
                      </td>
                      <td className="py-2 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {q.callsign}
                        {q.name && <span className="font-sans font-normal text-slate-500 ml-1.5">({q.name})</span>}
                      </td>
                      <td className="py-2 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {q.band} · {q.freqMHz}
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-700 dark:text-slate-300">{q.mode}</td>
                      <td className="py-2 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {q.rstSent} / {q.rstRcvd}
                      </td>
                      <td className="py-2 px-4 text-slate-600 dark:text-slate-300">
                        <span className="font-mono">{q.grid || '—'}</span>
                        {q.qth && <span className="ml-1.5 text-slate-500">{q.qth}</span>}
                      </td>
                      <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300">
                        {q.distanceKm ? `${q.distanceKm.toLocaleString('es-ES')} km · ${q.bearingDeg}°` : '—'}
                      </td>
                      <td className="py-2 px-4">
                        <button
                          type="button"
                          onClick={() => handleCycleQsl(q.id)}
                          title="Clic para cambiar estado QSL"
                          className={`font-medium hover:underline ${
                            q.qslStatus === 'Confirmada'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : q.qslStatus === 'Enviada'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {q.qslStatus}
                        </button>
                      </td>
                      <td className="py-2 px-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onCreateQSLFromQSO(q)}
                            className="text-amber-700 dark:text-amber-400 hover:underline font-semibold whitespace-nowrap"
                          >
                            Crear QSL
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQSO(q.id)}
                            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                            aria-label={`Eliminar contacto con ${q.callsign}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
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
