import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Download, FileText, Image as ImageIcon, RotateCcw, Trash2, Upload } from 'lucide-react';
import type {
  HamBand,
  OperatingMode,
  OperatorProfile,
  QSLCardConfig,
  QSLCardTheme,
  QSLLogoPosition,
  QSORecord,
} from '../types/ham';
import { HAM_BANDS } from '../utils/hamMath';
import { loadQSLTemplate, saveQSLTemplate } from '../utils/storage';
import { CollapsibleSection } from './CollapsibleSection';
import qslAntennaImg from '../assets/images/qsl_antenna_sunset_1796866493102.jpg';
import qslShackImg from '../assets/images/qsl_shack_night_1796866494240.jpg';
import qslMountainImg from '../assets/images/qsl_mountain_portable_1796866493291.jpg';

interface QSLGeneratorProps {
  operator: OperatorProfile;
  qsos: QSORecord[];
  initialQso: QSORecord | null;
  onClearInitialQso: () => void;
}

const PHOTO_PRESETS = [
  { id: 'antenna', label: 'Torre Yagi al Atardecer', src: qslAntennaImg },
  { id: 'shack', label: 'Estación Nocturna HF', src: qslShackImg },
  { id: 'portable', label: 'Operación Portable SOTA', src: qslMountainImg },
];

const ACCENT_HEX: Record<QSLCardConfig['accentColor'], string> = {
  amber: '#D97706',
  cyan: '#0891B2',
  emerald: '#059669',
  crimson: '#DC2626',
  slate: '#475569',
};

const THEME_DEFAULTS: Record<
  QSLCardTheme,
  { bg: string; primary: string; secondary: string; accent: string }
> = {
  'dx-dark': { bg: '#0B101B', primary: '#F8FAFC', secondary: '#CBD5E1', accent: '#D97706' },
  'vintage-post': { bg: '#F7F3EA', primary: '#1E293B', secondary: '#475569', accent: '#B45309' },
  blueprint: { bg: '#0D213F', primary: '#F8FAFC', secondary: '#BFDBFE', accent: '#06B6D4' },
  photo: { bg: '#0B101B', primary: '#F8FAFC', secondary: '#E2E8F0', accent: '#F59E0B' },
  custom: { bg: '#111827', primary: '#F8FAFC', secondary: '#CBD5E1', accent: '#F59E0B' },
};

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = src;
  });
}

export const QSLGenerator: React.FC<QSLGeneratorProps> = ({
  operator,
  qsos,
  initialQso,
  onClearInitialQso,
}) => {
  const savedTemplate = loadQSLTemplate(operator.callsign);
  const now = new Date().toISOString();
  const initialTheme: QSLCardTheme = savedTemplate?.theme ?? 'dx-dark';
  const themeDef = THEME_DEFAULTS[initialTheme];

  const [config, setConfig] = useState<QSLCardConfig>({
    myCallsign: operator.callsign,
    operatorLine: operator.operatorName,
    myQth: operator.location.cityLabel,
    myGrid: operator.location.grid,
    cqZone: String(operator.cqZone ?? 7),
    ituZone: String(operator.ituZone ?? 11),
    greeting: savedTemplate?.greeting ?? '73 & DX · Confirmando nuestro contacto bilateral',
    rigText: savedTemplate?.rigText ?? operator.rigInfo ?? '100W HF · Dipolo',
    theme: initialTheme,
    accentColor: savedTemplate?.accentColor ?? 'amber',
    customBgColor: savedTemplate?.customBgColor ?? themeDef.bg,
    customAccentHex: savedTemplate?.customAccentHex ?? themeDef.accent,
    customPrimaryTextHex: savedTemplate?.customPrimaryTextHex ?? themeDef.primary,
    customSecondaryTextHex: savedTemplate?.customSecondaryTextHex ?? themeDef.secondary,
    callsignSize: savedTemplate?.callsignSize ?? 116,
    greetingSize: savedTemplate?.greetingSize ?? 32,
    tableSize: savedTemplate?.tableSize ?? 32,
    photoPreset: savedTemplate?.photoPreset ?? PHOTO_PRESETS[0].src,
    customPhotoDataUrl: savedTemplate?.customPhotoDataUrl,
    logoDataUrl: savedTemplate?.logoDataUrl,
    logoPosition: savedTemplate?.logoPosition ?? 'top-right',
    logoSizePx: savedTemplate?.logoSizePx ?? 130,
    showTable: savedTemplate?.showTable ?? true,
    toCallsign: initialQso?.callsign ?? 'EA4URE',
    dateUtc: initialQso?.dateUtc ?? now.slice(0, 10),
    timeUtc: initialQso?.timeUtc ?? now.slice(11, 16),
    band: initialQso?.band ?? '20m',
    freqMHz: initialQso?.freqMHz ?? '14.200',
    mode: initialQso?.mode ?? 'SSB',
    rstSent: initialQso?.rstSent ?? '59',
    qslDirection: 'PSE QSL',
  });

  const [selectedQsoId, setSelectedQsoId] = useState<string>(initialQso?.id ?? '');
  const [exportStatus, setExportStatus] = useState<string>('');

  useEffect(() => {
    if (!initialQso) return;
    setSelectedQsoId(initialQso.id);
    setConfig((prev) => ({
      ...prev,
      toCallsign: initialQso.callsign,
      dateUtc: initialQso.dateUtc,
      timeUtc: initialQso.timeUtc,
      band: initialQso.band,
      freqMHz: initialQso.freqMHz,
      mode: initialQso.mode,
      rstSent: initialQso.rstSent,
    }));
    onClearInitialQso();
  }, [initialQso, onClearInitialQso]);

  const persistTemplate = (next: QSLCardConfig) => {
    saveQSLTemplate(operator.callsign, {
      greeting: next.greeting,
      rigText: next.rigText,
      theme: next.theme,
      accentColor: next.accentColor,
      customBgColor: next.customBgColor,
      customAccentHex: next.customAccentHex,
      customPrimaryTextHex: next.customPrimaryTextHex,
      customSecondaryTextHex: next.customSecondaryTextHex,
      callsignSize: next.callsignSize,
      greetingSize: next.greetingSize,
      tableSize: next.tableSize,
      photoPreset: next.photoPreset,
      logoDataUrl: next.logoDataUrl && next.logoDataUrl.length < 250000 ? next.logoDataUrl : undefined,
      logoPosition: next.logoPosition,
      logoSizePx: next.logoSizePx,
      showTable: next.showTable,
    });
  };

  const updateField = <K extends keyof QSLCardConfig>(key: K, value: QSLCardConfig[K]) => {
    setConfig((prev) => {
      const next = { ...prev, [key]: value };
      persistTemplate(next);
      return next;
    });
  };

  const applyThemePreset = (nextTheme: QSLCardTheme) => {
    const preset = THEME_DEFAULTS[nextTheme];
    setConfig((prev) => {
      const next: QSLCardConfig = {
        ...prev,
        theme: nextTheme,
        customBgColor: preset.bg,
        customPrimaryTextHex: preset.primary,
        customSecondaryTextHex: preset.secondary,
        customAccentHex: preset.accent,
      };
      persistTemplate(next);
      return next;
    });
  };

  const handleLoadQso = (qsoId: string) => {
    setSelectedQsoId(qsoId);
    const found = qsos.find((q) => q.id === qsoId);
    if (!found) return;
    setConfig((prev) => ({
      ...prev,
      toCallsign: found.callsign,
      dateUtc: found.dateUtc,
      timeUtc: found.timeUtc,
      band: found.band,
      freqMHz: found.freqMHz,
      mode: found.mode,
      rstSent: found.rstSent,
    }));
  };

  const handleUploadBackgroundPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setConfig((prev) => ({
          ...prev,
          theme: 'photo',
          customPhotoDataUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('logoDataUrl', reader.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const activePhotoSrc = config.customPhotoDataUrl || config.photoPreset;
  const accent = config.customAccentHex || ACCENT_HEX[config.accentColor];
  const bgHex = config.customBgColor || THEME_DEFAULTS[config.theme].bg;
  const primaryText = config.customPrimaryTextHex || THEME_DEFAULTS[config.theme].primary;
  const secondaryText = config.customSecondaryTextHex || THEME_DEFAULTS[config.theme].secondary;
  const isVintage = config.theme === 'vintage-post';

  const renderQslCanvas = async (): Promise<HTMLCanvasElement> => {
    const W = 1600;
    const H = 1028;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);

    // Optional photo background with measured scrim
    if (config.theme === 'photo' && activePhotoSrc) {
      try {
        const img = await loadImageElement(activePhotoSrc);
        const imgRatio = img.width / img.height;
        const canvasRatio = W / H;
        let dw = W;
        let dh = H;
        let dx = 0;
        let dy = 0;
        if (imgRatio > canvasRatio) {
          dw = H * imgRatio;
          dx = (W - dw) / 2;
        } else {
          dh = W / imgRatio;
          dy = (H - dh) / 2;
        }
        ctx.drawImage(img, dx, dy, dw, dh);
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, 'rgba(7, 11, 20, 0.74)');
        grad.addColorStop(0.55, 'rgba(7, 11, 20, 0.45)');
        grad.addColorStop(1, 'rgba(7, 11, 20, 0.88)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      } catch {
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // Subtle technical grid for dx-dark / blueprint
    if (config.theme === 'blueprint' || config.theme === 'dx-dark') {
      ctx.strokeStyle =
        config.theme === 'blueprint' ? 'rgba(147, 197, 253, 0.12)' : 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y <= H; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
    }

    // Outer frame border & Top accent rule
    ctx.strokeStyle = isVintage ? '#C7BCA8' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.fillStyle = accent;
    ctx.fillRect(36, 36, W - 72, 12);

    // Optional Custom Logo
    let leftTextOffset = 0;
    if (config.logoDataUrl) {
      try {
        const logoImg = await loadImageElement(config.logoDataUrl);
        const maxDim = config.logoSizePx;
        const ratio = logoImg.width / Math.max(1, logoImg.height);
        const lw = ratio >= 1 ? maxDim : maxDim * ratio;
        const lh = ratio >= 1 ? maxDim / ratio : maxDim;

        let lx = W - 92 - lw;
        let ly = 250;
        if (config.logoPosition === 'top-left') {
          lx = 88;
          ly = 92;
          leftTextOffset = lw + 36;
        } else if (config.logoPosition === 'top-right') {
          lx = W - 340 - lw;
          ly = 92;
        } else if (config.logoPosition === 'mid-right') {
          lx = W - 92 - lw;
          ly = 360;
        }
        ctx.drawImage(logoImg, lx, ly, lw, lh);
      } catch {
        // ignore logo draw failure
      }
    }

    // Callsign Header
    const textStartX = 88 + leftTextOffset;
    ctx.fillStyle = primaryText;
    ctx.font = `800 ${config.callsignSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(config.myCallsign.toUpperCase(), textStartX, 200);

    // QTH & Operator line
    ctx.fillStyle = secondaryText;
    ctx.font = '500 30px "DM Sans", system-ui, sans-serif';
    ctx.fillText(`${config.operatorLine}  ·  ${config.myQth}`, textStartX, 260);

    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillStyle = accent;
    ctx.fillText(
      `GRID ${config.myGrid}   ·   CQ ${config.cqZone}   ·   ITU ${config.ituZone}`,
      textStartX,
      310
    );

    // Right stamp / QSL direction box
    ctx.strokeStyle = isVintage ? '#64748B' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(W - 310, 92, 220, 128);
    ctx.fillStyle = primaryText;
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillText(config.qslDirection, W - 275, 165);

    // Greeting & Rig
    ctx.fillStyle = primaryText;
    ctx.font = `600 ${config.greetingSize}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(config.greeting, 88, 465);

    ctx.fillStyle = secondaryText;
    ctx.font = '400 24px "DM Sans", system-ui, sans-serif';
    ctx.fillText(`Estación: ${config.rigText}`, 88, 515);

    // QSO Confirmation Table
    if (config.showTable) {
      const boxY = 620;
      const boxH = 250;
      ctx.fillStyle = isVintage ? 'rgba(255,255,255,0.78)' : 'rgba(15, 23, 42, 0.76)';
      ctx.fillRect(88, boxY, W - 176, boxH);
      ctx.strokeStyle = isVintage ? '#94A3B8' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(88, boxY, W - 176, boxH);

      ctx.beginPath();
      ctx.moveTo(88, boxY + 95);
      ctx.lineTo(W - 88, boxY + 95);
      ctx.stroke();

      const cols = [
        { label: 'PARA / TO RADIO', val: config.toCallsign.toUpperCase(), x: 120 },
        { label: 'FECHA UTC', val: config.dateUtc, x: 440 },
        { label: 'HORA UTC', val: `${config.timeUtc}z`, x: 700 },
        { label: 'BANDA / FREQ', val: `${config.band} · ${config.freqMHz}`, x: 920 },
        { label: 'MODO', val: config.mode, x: 1220 },
        { label: 'RST', val: config.rstSent, x: 1380 },
      ];

      cols.forEach((c) => {
        ctx.fillStyle = secondaryText;
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.fillText(c.label, c.x, boxY + 55);
        ctx.fillStyle = primaryText;
        ctx.font = `700 ${config.tableSize}px "JetBrains Mono", monospace`;
        ctx.fillText(c.val, c.x, boxY + 180);
      });
    }

    // Footer
    ctx.fillStyle = secondaryText;
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText('CONFIRMACIÓN DE COMUNICADO BILATERAL · HAMRADIO-TOOLBOX · 73', 88, H - 68);

    return canvas;
  };

  const handleExportPng = async () => {
    setExportStatus('Generando imagen PNG...');
    const canvas = await renderQslCanvas();
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `QSL_${config.myCallsign}_to_${config.toCallsign}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setExportStatus(`Tarjeta QSL_${config.myCallsign}_to_${config.toCallsign}.png descargada.`);
  };

  const handleExportPdf = async () => {
    setExportStatus('Generando tarjeta QSL en PDF (140 × 90 mm)...');
    const canvas = await renderQslCanvas();
    const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [140, 90],
    });
    doc.addImage(dataUrl, 'JPEG', 0, 0, 140, 90);
    doc.save(`QSL_${config.myCallsign}_to_${config.toCallsign}.pdf`);
    setExportStatus(`Tarjeta QSL_${config.myCallsign}_to_${config.toCallsign}.pdf descargada.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            Estudio de Tarjetas QSL
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111622] text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      {exportStatus && (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{exportStatus}</p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Collapsible Customization Controls (order-2 on mobile so preview sits on top) */}
        <aside className="xl:col-span-5 order-2 xl:order-1 space-y-3">
          {/* 1. Station & QSO Data */}
          <CollapsibleSection
            title="Datos de Estación y QSO"
            summary={`${config.myCallsign} → ${config.toCallsign} · ${config.band} ${config.mode}`}
            defaultOpen={true}
          >
            <div className="space-y-3">
              {qsos.length > 0 && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Cargar desde Libro QSO
                  </label>
                  <select
                    value={selectedQsoId}
                    onChange={(e) => handleLoadQso(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-slate-900 dark:text-white"
                  >
                    <option value="">Seleccionar QSO guardado...</option>
                    {qsos.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.callsign} · {q.dateUtc} {q.timeUtc}z · {q.band} {q.mode}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Mi Indicativo
                  </label>
                  <input
                    type="text"
                    value={config.myCallsign}
                    onChange={(e) => updateField('myCallsign', e.target.value.toUpperCase())}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs font-bold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Cuadrícula Grid
                  </label>
                  <input
                    type="text"
                    value={config.myGrid}
                    onChange={(e) => updateField('myGrid', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    QTH / Ciudad
                  </label>
                  <input
                    type="text"
                    value={config.myQth}
                    onChange={(e) => updateField('myQth', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Equipo / Antena
                  </label>
                  <input
                    type="text"
                    value={config.rigText}
                    onChange={(e) => updateField('rigText', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Mensaje de Saludo
                </label>
                <input
                  type="text"
                  value={config.greeting}
                  onChange={(e) => updateField('greeting', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-xs"
                />
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Datos del Comunicado
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showTable}
                      onChange={(e) => updateField('showTable', e.target.checked)}
                      className="accent-amber-600"
                    />
                    <span>Mostrar tabla</span>
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Para</label>
                    <input
                      type="text"
                      value={config.toCallsign}
                      onChange={(e) => updateField('toCallsign', e.target.value.toUpperCase())}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs font-bold uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Fecha UTC</label>
                    <input
                      type="date"
                      value={config.dateUtc}
                      onChange={(e) => updateField('dateUtc', e.target.value)}
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Hora UTC</label>
                    <input
                      type="time"
                      value={config.timeUtc}
                      onChange={(e) => updateField('timeUtc', e.target.value)}
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Banda</label>
                    <select
                      value={config.band}
                      onChange={(e) => updateField('band', e.target.value as HamBand)}
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs"
                    >
                      {HAM_BANDS.map((b) => (
                        <option key={b.band} value={b.band}>
                          {b.band}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Modo</label>
                    <select
                      value={config.mode}
                      onChange={(e) => updateField('mode', e.target.value as OperatingMode)}
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs"
                    >
                      {(['SSB', 'CW', 'FT8', 'FT4', 'RTTY', 'JS8', 'FM'] as OperatingMode[]).map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">RST</label>
                    <input
                      type="text"
                      value={config.rstSent}
                      onChange={(e) => updateField('rstSent', e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {(['PSE QSL', 'TNX QSL'] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => updateField('qslDirection', dir)}
                      className={`flex-1 py-1 text-xs font-mono font-semibold rounded border ${
                        config.qslDirection === dir
                          ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {dir}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </CollapsibleSection>

          {/* 2. Theme & Photo */}
          <CollapsibleSection
            title="Estilo y Fondo Fotográfico"
            summary={config.theme}
            defaultOpen={false}
            rightAction={
              <button
                type="button"
                onClick={() => applyThemePreset(config.theme)}
                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Restablecer</span>
              </button>
            }
          >
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'dx-dark', label: 'Expedición DX' },
                  { id: 'vintage-post', label: 'Postal Clásica' },
                  { id: 'blueprint', label: 'Plano Técnico' },
                  { id: 'photo', label: 'Fotografía' },
                  { id: 'custom', label: 'Color Sólido' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => applyThemePreset(t.id as QSLCardTheme)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      config.theme === t.id
                        ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                        : 'bg-slate-50 dark:bg-[#0B0E14] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {config.theme === 'photo' && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {PHOTO_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            photoPreset: p.src,
                            customPhotoDataUrl: undefined,
                          }))
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border ${
                          !config.customPhotoDataUrl && config.photoPreset === p.src
                            ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <ImageIcon className="w-3 h-3" aria-hidden="true" />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Subir foto de fondo propia</span>
                    <input type="file" accept="image/*" onChange={handleUploadBackgroundPhoto} className="hidden" />
                  </label>
                </div>
              )}
            </div>
          </CollapsibleSection>

          {/* 3. Colors & Typography */}
          <CollapsibleSection
            title="Colores y Tamaños de Texto"
            summary={`${config.callsignSize}px · ${accent}`}
            defaultOpen={false}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Fondo</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={bgHex}
                      onChange={(e) => {
                        updateField('customBgColor', e.target.value);
                        if (config.theme === 'photo') updateField('theme', 'custom');
                      }}
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent p-0"
                    />
                    <span className="font-mono text-[10px] uppercase">{bgHex}</span>
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Acento</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={accent}
                      onChange={(e) => updateField('customAccentHex', e.target.value)}
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent p-0"
                    />
                    <span className="font-mono text-[10px] uppercase">{accent}</span>
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Texto</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={primaryText}
                      onChange={(e) => updateField('customPrimaryTextHex', e.target.value)}
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent p-0"
                    />
                    <span className="font-mono text-[10px] uppercase">{primaryText}</span>
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Etiquetas</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={secondaryText}
                      onChange={(e) => updateField('customSecondaryTextHex', e.target.value)}
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent p-0"
                    />
                    <span className="font-mono text-[10px] uppercase">{secondaryText}</span>
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    <span>Indicativo</span>
                    <span className="font-mono tabular-nums">{config.callsignSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={72}
                    max={152}
                    step={4}
                    value={config.callsignSize}
                    onChange={(e) => updateField('callsignSize', Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    <span>Saludo</span>
                    <span className="font-mono tabular-nums">{config.greetingSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={44}
                    step={2}
                    value={config.greetingSize}
                    onChange={(e) => updateField('greetingSize', Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    <span>Tabla QSO</span>
                    <span className="font-mono tabular-nums">{config.tableSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={22}
                    max={40}
                    step={2}
                    value={config.tableSize}
                    onChange={(e) => updateField('tableSize', Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </div>
              </div>
            </div>
          </CollapsibleSection>

          {/* 4. Custom Logo */}
          <CollapsibleSection
            title="Logotipo Personalizado"
            summary={config.logoDataUrl ? `Activo (${config.logoSizePx}px)` : 'Opcional'}
            defaultOpen={false}
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{config.logoDataUrl ? 'Cambiar logo' : 'Importar imagen de logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleUploadLogo}
                    className="hidden"
                  />
                </label>

                {config.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateField('logoDataUrl', undefined)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Quitar logo</span>
                  </button>
                )}
              </div>

              {config.logoDataUrl && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Posición del logo
                    </label>
                    <select
                      value={config.logoPosition}
                      onChange={(e) => updateField('logoPosition', e.target.value as QSLLogoPosition)}
                      className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-xs"
                    >
                      <option value="top-right">Arriba derecha</option>
                      <option value="top-left">Arriba izquierda</option>
                      <option value="mid-right">Centro derecha</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      <span>Tamaño logo</span>
                      <span className="font-mono tabular-nums">{config.logoSizePx}px</span>
                    </div>
                    <input
                      type="range"
                      min={70}
                      max={230}
                      step={5}
                      value={config.logoSizePx}
                      onChange={(e) => updateField('logoSizePx', Number(e.target.value))}
                      className="w-full accent-amber-600"
                    />
                  </div>
                </div>
              )}
            </div>
          </CollapsibleSection>
        </aside>

        {/* Live QSL Postcard Preview (order-1 on mobile so it stays immediately visible) */}
        <section className="xl:col-span-7 order-1 xl:order-2 space-y-3 xl:sticky xl:top-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-4 sm:p-6">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
              <span className="font-medium">Vista previa en tiempo real (140 × 90 mm)</span>
              <span className="font-mono">PNG 1600×1028 · PDF Postal</span>
            </div>

            <div
              style={{
                backgroundColor: bgHex,
                color: primaryText,
                containerType: 'inline-size',
              }}
              className="relative w-full aspect-[1400/900] rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 shadow-md flex flex-col justify-between p-[5.5%] select-none"
            >
              {/* Photo backdrop if selected */}
              {config.theme === 'photo' && activePhotoSrc && (
                <>
                  <img
                    src={activePhotoSrc}
                    alt="Fondo de tarjeta QSL"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/45 to-slate-950/90" />
                </>
              )}

              {/* Subtle technical grid pattern for dx-dark / blueprint */}
              {(config.theme === 'dx-dark' || config.theme === 'blueprint') && (
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
                    backgroundSize: '36px 36px',
                  }}
                />
              )}

              {/* Top accent bar */}
              <div
                className="absolute top-0 left-0 right-0 h-[1.2%]"
                style={{ backgroundColor: accent }}
              />

              {/* Top Row: Callsign + Custom Logo + Stamp Box */}
              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  {config.logoDataUrl && config.logoPosition === 'top-left' && (
                    <img
                      src={config.logoDataUrl}
                      alt="Logo de estación"
                      style={{
                        width: `${(config.logoSizePx / 1600) * 100}cqw`,
                        height: `${(config.logoSizePx / 1600) * 100}cqw`,
                      }}
                      className="object-contain shrink-0"
                    />
                  )}

                  <div className="min-w-0">
                    <div
                      className="font-display font-extrabold tracking-tight leading-none truncate"
                      style={{
                        fontSize: `${(config.callsignSize / 1600) * 100}cqw`,
                        color: primaryText,
                      }}
                    >
                      {config.myCallsign || 'CALLSIGN'}
                    </div>
                    <div
                      className="mt-2 truncate"
                      style={{
                        fontSize: '1.9cqw',
                        color: secondaryText,
                      }}
                    >
                      {config.operatorLine} · {config.myQth}
                    </div>
                    <div
                      className="font-mono font-semibold mt-1 truncate"
                      style={{ fontSize: '1.65cqw', color: accent }}
                    >
                      GRID {config.myGrid} · CQ {config.cqZone} · ITU {config.ituZone}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 shrink-0">
                  {config.logoDataUrl && config.logoPosition === 'top-right' && (
                    <img
                      src={config.logoDataUrl}
                      alt="Logo de estación"
                      style={{
                        width: `${(config.logoSizePx / 1600) * 100}cqw`,
                        height: `${(config.logoSizePx / 1600) * 100}cqw`,
                      }}
                      className="object-contain shrink-0"
                    />
                  )}
                  <div
                    className="px-3 py-2 border font-mono font-bold tracking-wider shrink-0"
                    style={{
                      fontSize: '2cqw',
                      borderColor: isVintage ? '#64748B' : 'rgba(255,255,255,0.35)',
                      color: primaryText,
                    }}
                  >
                    {config.qslDirection}
                  </div>
                </div>
              </div>

              {/* Middle Greeting + Optional Mid-Right Logo */}
              <div className="relative z-10 my-auto py-2 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p
                    className="font-semibold leading-snug"
                    style={{
                      fontSize: `${(config.greetingSize / 1600) * 100}cqw`,
                      color: primaryText,
                    }}
                  >
                    {config.greeting}
                  </p>
                  <p
                    className="mt-1"
                    style={{
                      fontSize: '1.55cqw',
                      color: secondaryText,
                    }}
                  >
                    Estación: {config.rigText}
                  </p>
                </div>

                {config.logoDataUrl && config.logoPosition === 'mid-right' && (
                  <img
                    src={config.logoDataUrl}
                    alt="Logo de estación"
                    style={{
                      width: `${(config.logoSizePx / 1600) * 100}cqw`,
                      height: `${(config.logoSizePx / 1600) * 100}cqw`,
                    }}
                    className="object-contain shrink-0"
                  />
                )}
              </div>

              {/* Bottom QSO Confirmation Grid */}
              {config.showTable && (
                <div
                  className="relative z-10 rounded border p-[2.2%] grid grid-cols-6 gap-2 text-left font-mono"
                  style={{
                    backgroundColor: isVintage ? 'rgba(255,255,255,0.78)' : 'rgba(15, 23, 42, 0.76)',
                    borderColor: isVintage ? '#94A3B8' : 'rgba(255,255,255,0.28)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '1.1cqw', color: secondaryText }}>PARA / TO</div>
                    <div
                      className="font-bold truncate"
                      style={{ fontSize: `${(config.tableSize / 1600) * 100}cqw`, color: primaryText }}
                    >
                      {config.toCallsign}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.1cqw', color: secondaryText }}>FECHA UTC</div>
                    <div
                      className="font-bold tabular-nums truncate"
                      style={{ fontSize: `${(config.tableSize / 1600) * 100}cqw`, color: primaryText }}
                    >
                      {config.dateUtc}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.1cqw', color: secondaryText }}>HORA UTC</div>
                    <div
                      className="font-bold tabular-nums"
                      style={{ fontSize: `${(config.tableSize / 1600) * 100}cqw`, color: primaryText }}
                    >
                      {config.timeUtc}z
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.1cqw', color: secondaryText }}>BANDA</div>
                    <div
                      className="font-bold tabular-nums truncate"
                      style={{ fontSize: `${(config.tableSize / 1600) * 100}cqw`, color: primaryText }}
                    >
                      {config.band} · {config.freqMHz}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.1cqw', color: secondaryText }}>MODO</div>
                    <div
                      className="font-bold"
                      style={{ fontSize: `${(config.tableSize / 1600) * 100}cqw`, color: primaryText }}
                    >
                      {config.mode}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '1.1cqw', color: secondaryText }}>RST</div>
                    <div
                      className="font-bold tabular-nums"
                      style={{ fontSize: `${(config.tableSize / 1600) * 100}cqw`, color: primaryText }}
                    >
                      {config.rstSent}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
