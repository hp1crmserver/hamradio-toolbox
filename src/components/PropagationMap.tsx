import React, { useEffect, useMemo, useRef, useState } from 'react';
import { geoAzimuthalEquidistant, geoCircle, geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import {
  Compass,
  Crosshair,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { HamBand, OperatingMode, OperatorProfile, PropagationSpot, SolarIndices } from '../types/ham';
import {
  calculateGreatCircle,
  evaluateBandConditions,
  generateLivePropagationSpots,
  getSubsolarPoint,
  latLonToMaidenhead,
} from '../utils/hamMath';
import { CollapsibleSection } from './CollapsibleSection';

interface PropagationMapProps {
  operator: OperatorProfile;
  solar: SolarIndices;
  onRefreshSolar: () => void;
  onPrefillQSO: (spot: PropagationSpot) => void;
}

const BAND_FILTERS: Array<'Todas' | HamBand> = [
  'Todas',
  '160m',
  '80m',
  '40m',
  '30m',
  '20m',
  '17m',
  '15m',
  '12m',
  '10m',
  '6m',
  '2m',
];

const MODE_FILTERS: Array<'Todos' | OperatingMode> = [
  'Todos',
  'FT8',
  'FT4',
  'CW',
  'SSB',
  'RTTY',
  'JS8',
  'FM',
];

const REGION_FILTERS: Array<'Todas' | PropagationSpot['region']> = [
  'Todas',
  'América Latina',
  'América del Norte',
  'Europa',
  'Asia-Pacífico',
  'África',
];

const MAP_WIDTH = 960;
const MAP_HEIGHT = 500;

function clampPan(pan: { x: number; y: number }, zoom: number) {
  if (zoom <= 1) return { x: 0, y: 0 };
  const minX = MAP_WIDTH - MAP_WIDTH * zoom;
  const minY = MAP_HEIGHT - MAP_HEIGHT * zoom;
  return {
    x: Math.min(0, Math.max(minX, pan.x)),
    y: Math.min(0, Math.max(minY, pan.y)),
  };
}

export const PropagationMap: React.FC<PropagationMapProps> = ({
  operator,
  solar,
  onRefreshSolar,
  onPrefillQSO,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0, moved: false });

  const [projectionMode, setProjectionMode] = useState<'natural' | 'azimuthal'>('natural');
  const [showGreyline, setShowGreyline] = useState(true);
  const [showMaidenhead, setShowMaidenhead] = useState(true);
  const [showPaths, setShowPaths] = useState(true);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const [utcOffsetHours, setUtcOffsetHours] = useState(0);
  const [tickNow, setTickNow] = useState<number>(() => Date.now());
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Filters
  const [regionFilter, setRegionFilter] = useState<'Todas' | PropagationSpot['region']>('Todas');
  const [distanceFilter, setDistanceFilter] = useState<'all' | 'regional' | 'medium' | 'dx'>('all');
  const [bandFilter, setBandFilter] = useState<'Todas' | HamBand>('Todas');
  const [modeFilter, setModeFilter] = useState<'Todos' | OperatingMode>('Todos');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [hoverTelemetry, setHoverTelemetry] = useState<{
    lat: number;
    lon: number;
    grid: string;
    distanceKm: number;
    bearingDeg: number;
  } | null>(null);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      setTickNow(Date.now());
    }, 30000);
    return () => window.clearInterval(id);
  }, [autoRefresh]);

  const effectiveDate = useMemo(
    () => new Date(tickNow + utcOffsetHours * 3600000),
    [tickNow, utcOffsetHours]
  );

  const subsolar = useMemo(() => getSubsolarPoint(effectiveDate), [effectiveDate]);

  const allSpots = useMemo(
    () => generateLivePropagationSpots(operator.location, solar, effectiveDate),
    [operator.location, solar, effectiveDate]
  );

  const filteredSpots = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();
    return allSpots.filter((spot) => {
      if (regionFilter !== 'Todas' && spot.region !== regionFilter) return false;
      if (bandFilter !== 'Todas' && spot.band !== bandFilter) return false;
      if (modeFilter !== 'Todos' && spot.mode !== modeFilter) return false;

      if (distanceFilter === 'regional' && spot.distanceFromUserKm > 2500) return false;
      if (distanceFilter === 'medium' && (spot.distanceFromUserKm <= 2500 || spot.distanceFromUserKm > 6500)) {
        return false;
      }
      if (distanceFilter === 'dx' && spot.distanceFromUserKm <= 6500) return false;

      if (q) {
        const hay = `${spot.dxCallsign} ${spot.dxGrid} ${spot.dxQth}`.toUpperCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allSpots, regionFilter, distanceFilter, bandFilter, modeFilter, searchQuery]);

  const selectedSpot = useMemo(
    () => filteredSpots.find((s) => s.id === selectedSpotId) ?? filteredSpots[0] ?? null,
    [filteredSpots, selectedSpotId]
  );

  const bandConditions = useMemo(() => evaluateBandConditions(solar), [solar]);

  const worldFeatures = useMemo(() => {
    const topo = countriesAtlas as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    return feature(topo, topo.objects.countries);
  }, []);

  const projection = useMemo(() => {
    if (projectionMode === 'azimuthal') {
      return geoAzimuthalEquidistant()
        .rotate([-operator.location.lon, -operator.location.lat])
        .scale(152)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2])
        .clipAngle(179);
    }
    return geoNaturalEarth1().fitExtent(
      [
        [16, 16],
        [MAP_WIDTH - 16, MAP_HEIGHT - 16],
      ],
      { type: 'Sphere' }
    );
  }, [projectionMode, operator.location.lat, operator.location.lon]);

  const pathGenerator = useMemo(() => geoPath(projection), [projection]);

  const spherePath = useMemo(() => pathGenerator({ type: 'Sphere' }) || '', [pathGenerator]);
  const graticulePath = useMemo(() => pathGenerator(geoGraticule10()) || '', [pathGenerator]);
  const landPath = useMemo(() => pathGenerator(worldFeatures) || '', [pathGenerator, worldFeatures]);

  const nightPolygonPath = useMemo(() => {
    const antiLat = -subsolar.lat;
    const antiLon = subsolar.lon > 0 ? subsolar.lon - 180 : subsolar.lon + 180;
    const nightGeo = geoCircle().center([antiLon, antiLat]).radius(90)();
    return pathGenerator(nightGeo) || '';
  }, [subsolar, pathGenerator]);

  const maidenheadLines = useMemo(() => {
    if (!showMaidenhead) return [];
    const lines: string[] = [];
    for (let lon = -180; lon <= 180; lon += 20) {
      const coords: Array<[number, number]> = [];
      for (let lat = -80; lat <= 80; lat += 10) coords.push([lon, lat]);
      const p = pathGenerator({ type: 'LineString', coordinates: coords });
      if (p) lines.push(p);
    }
    for (let lat = -80; lat <= 80; lat += 10) {
      const coords: Array<[number, number]> = [];
      for (let lon = -180; lon <= 180; lon += 20) coords.push([lon, lat]);
      const p = pathGenerator({ type: 'LineString', coordinates: coords });
      if (p) lines.push(p);
    }
    return lines;
  }, [showMaidenhead, pathGenerator]);

  const userProjected = useMemo(
    () => projection([operator.location.lon, operator.location.lat]),
    [projection, operator.location.lon, operator.location.lat]
  );

  const sunProjected = useMemo(
    () => projection([subsolar.lon, subsolar.lat]),
    [projection, subsolar.lon, subsolar.lat]
  );

  const applyZoom = (nextZoomRaw: number, focalSvg?: { x: number; y: number }) => {
    const nextZoom = Math.min(6, Math.max(1, Number(nextZoomRaw.toFixed(2))));
    if (nextZoom === 1) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const cx = focalSvg?.x ?? MAP_WIDTH / 2;
    const cy = focalSvg?.y ?? MAP_HEIGHT / 2;
    const mapX = (cx - pan.x) / zoom;
    const mapY = (cy - pan.y) / zoom;
    const nextPan = clampPan({ x: cx - mapX * nextZoom, y: cy - mapY * nextZoom }, nextZoom);
    setZoom(nextZoom);
    setPan(nextPan);
  };

  const centerOnUserQth = () => {
    if (!userProjected) return;
    const targetZoom = 2.6;
    const nextPan = clampPan(
      {
        x: MAP_WIDTH / 2 - userProjected[0] * targetZoom,
        y: MAP_HEIGHT / 2 - userProjected[1] * targetZoom,
      },
      targetZoom
    );
    setZoom(targetZoom);
    setPan(nextPan);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const viewX = ((e.clientX - rect.left) / rect.width) * MAP_WIDTH;
    const viewY = ((e.clientY - rect.top) / rect.height) * MAP_HEIGHT;
    const delta = e.deltaY < 0 ? 1.25 : 0.8;
    const targetZoom = zoom * delta;
    if ((e.deltaY > 0 && zoom <= 1) || (e.deltaY < 0 && zoom >= 6)) {
      return;
    }
    e.preventDefault();
    applyZoom(targetZoom, { x: viewX, y: viewY });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || zoom <= 1) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      moved: false,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();

    if (dragStateRef.current.active) {
      const dxPx = e.clientX - dragStateRef.current.startX;
      const dyPx = e.clientY - dragStateRef.current.startY;
      if (Math.abs(dxPx) > 3 || Math.abs(dyPx) > 3) {
        dragStateRef.current.moved = true;
      }
      const dxSvg = (dxPx / rect.width) * MAP_WIDTH;
      const dySvg = (dyPx / rect.height) * MAP_HEIGHT;
      setPan(
        clampPan(
          {
            x: dragStateRef.current.origPanX + dxSvg,
            y: dragStateRef.current.origPanY + dySvg,
          },
          zoom
        )
      );
      return;
    }

    if (!projection.invert) return;
    const viewX = ((e.clientX - rect.left) / rect.width) * MAP_WIDTH;
    const viewY = ((e.clientY - rect.top) / rect.height) * MAP_HEIGHT;
    const mapX = (viewX - pan.x) / zoom;
    const mapY = (viewY - pan.y) / zoom;

    const inverted = projection.invert([mapX, mapY]);
    if (!inverted) return;
    const [lon, lat] = inverted;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 89.9 || Math.abs(lon) > 180) {
      return;
    }
    const gc = calculateGreatCircle(operator.location.lat, operator.location.lon, lat, lon);
    setHoverTelemetry({
      lat,
      lon,
      grid: latLonToMaidenhead(lat, lon, 6),
      distanceKm: gc.distanceKm,
      bearingDeg: gc.bearingDeg,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
  };

  const resetFilters = () => {
    setRegionFilter('Todas');
    setDistanceFilter('all');
    setBandFilter('Todas');
    setModeFilter('Todos');
    setSearchQuery('');
    setUtcOffsetHours(0);
  };

  const activeFilterSummary = [
    regionFilter !== 'Todas' ? regionFilter : null,
    bandFilter !== 'Todas' ? bandFilter : null,
    modeFilter !== 'Todos' ? modeFilter : null,
  ]
    .filter(Boolean)
    .join(' · ') || `${filteredSpots.length} activas`;

  const invScale = 1 / Math.pow(zoom, 0.45);
  const invStroke = 1 / Math.sqrt(zoom);

  return (
    <div className="space-y-4">
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            Mapa de Propagación en Tiempo Real
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              autoRefresh
                ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111622] text-slate-600 dark:text-slate-300'
            }`}
          >
            {autoRefresh ? 'Auto-sync 30s' : 'En pausa'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTickNow(Date.now());
              onRefreshSolar();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Split: 330px Sidebar + Flex-1 Map */}
      <div className="grid grid-cols-1 lg:grid-cols-[330px_minmax(0,1fr)] gap-4 items-start">
        {/* Left Collapsible Controls Column */}
        <aside className="space-y-3 order-2 lg:order-1">
          <CollapsibleSection
            title="Filtros de Propagación"
            summary={activeFilterSummary}
            defaultOpen={true}
            rightAction={
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Limpiar</span>
              </button>
            }
          >
            <div className="space-y-3.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="prop-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Indicativo, grid o ciudad..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="prop-region" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Región DX
                  </label>
                  <select
                    id="prop-region"
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value as 'Todas' | PropagationSpot['region'])}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14]"
                  >
                    {REGION_FILTERS.map((r) => (
                      <option key={r} value={r}>
                        {r === 'Todas' ? 'Todas' : r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prop-distance" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Alcance QTH
                  </label>
                  <select
                    id="prop-distance"
                    value={distanceFilter}
                    onChange={(e) => setDistanceFilter(e.target.value as 'all' | 'regional' | 'medium' | 'dx')}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14]"
                  >
                    <option value="all">Cualquier dist.</option>
                    <option value="regional">&lt; 2,500 km</option>
                    <option value="medium">2.5k – 6.5k km</option>
                    <option value="dx">&gt; 6,500 km</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Banda
                </span>
                <div className="flex flex-wrap gap-1">
                  {BAND_FILTERS.map((b) => {
                    const active = bandFilter === b;
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBandFilter(b)}
                        className={`px-2 py-1 text-[11px] font-mono font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                            : 'bg-slate-50 dark:bg-[#0B0E14] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Modo
                </span>
                <div className="flex flex-wrap gap-1">
                  {MODE_FILTERS.map((m) => {
                    const active = modeFilter === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setModeFilter(m)}
                        className={`px-2 py-1 text-[11px] font-mono font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                            : 'bg-slate-50 dark:bg-[#0B0E14] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Proyección, Capas y Hora"
            summary={`${projectionMode === 'natural' ? 'Planisferio' : 'Azimutal'} · ${effectiveDate.toISOString().slice(11, 16)}z`}
            defaultOpen={true}
            autoCollapseMobile={true}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-400">Proyección</span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-[#0B0E14]">
                  <button
                    type="button"
                    onClick={() => {
                      setProjectionMode('natural');
                      applyZoom(1);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      projectionMode === 'natural'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Planisferio
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProjectionMode('azimuthal');
                      applyZoom(1);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      projectionMode === 'azimuthal'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Azimutal QTH
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showGreyline}
                    onChange={(e) => setShowGreyline(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <span>Línea gris</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showMaidenhead}
                    onChange={(e) => setShowMaidenhead(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <span>Grid</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPaths}
                    onChange={(e) => setShowPaths(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <span>Arcos DX</span>
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Simulación UTC</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {utcOffsetHours === 0
                      ? `En vivo (${effectiveDate.toISOString().slice(11, 16)}z)`
                      : `${utcOffsetHours > 0 ? '+' : ''}${utcOffsetHours}h (${effectiveDate.toISOString().slice(11, 16)}z)`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={utcOffsetHours}
                  onChange={(e) => setUtcOffsetHours(Number(e.target.value))}
                  className="w-full accent-amber-600"
                  aria-label="Desplazamiento horario UTC"
                />
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Estado Ionosférico"
            summary={`SFI ${solar.sfi} · Kp ${solar.kp}`}
            defaultOpen={false}
          >
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {bandConditions.map((row) => (
                <div key={row.group} className="py-1.5 flex items-center justify-between gap-2">
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200">{row.group}</span>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span
                      className={
                        row.day === 'Abierta'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : row.day === 'Moderada'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      D: {row.day}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">/</span>
                    <span
                      className={
                        row.night === 'Abierta'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : row.night === 'Moderada'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      N: {row.night}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleSection>
        </aside>

        {/* Main Interactive Map Stage */}
        <section className="space-y-3 order-1 lg:order-2 min-w-0">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {filteredSpots.length} estaciones
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">QTH {operator.location.grid}</span>
              </div>
              <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Fuerte (&ge; -5 dB)</span>
                <span aria-hidden="true">·</span>
                <span>Estable (-6 a -14 dB)</span>
                <span aria-hidden="true">·</span>
                <span>Marginal (&lt; -14 dB)</span>
              </div>
            </div>

            <div className="relative bg-sky-50 dark:bg-[#070B12]">
              {/* Map Zoom & Pan Controls Overlay */}
              <div className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-lg border border-slate-300/90 dark:border-slate-700/90 bg-white/95 dark:bg-[#0F141E]/95 p-1 shadow-sm">
                <button
                  type="button"
                  onClick={() => applyZoom(zoom * 1.35)}
                  disabled={zoom >= 6}
                  className="p-1.5 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  title="Acercar mapa"
                  aria-label="Acercar mapa"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom / 1.35)}
                  disabled={zoom <= 1}
                  className="p-1.5 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  title="Alejar mapa"
                  aria-label="Alejar mapa"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300">
                  {zoom.toFixed(1)}×
                </span>
                <button
                  type="button"
                  onClick={centerOnUserQth}
                  className="p-1.5 rounded text-amber-700 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Centrar en mi QTH"
                  aria-label="Centrar mapa en mi ubicación QTH"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                </button>
                {zoom > 1 && (
                  <button
                    type="button"
                    onClick={() => applyZoom(1)}
                    className="px-2 py-1 text-[11px] font-medium rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Restablecer zoom 1×"
                  >
                    1×
                  </button>
                )}
              </div>

              <svg
                ref={svgRef}
                viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
                onWheel={handleWheel}
                onPointerDown={handlePointerDown}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={() => {
                  setHoverTelemetry(null);
                  if (dragStateRef.current.active) {
                    dragStateRef.current.active = false;
                    setIsDragging(false);
                  }
                }}
                className={`w-full h-auto block select-none touch-none ${
                  zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-crosshair'
                }`}
                role="img"
                aria-label="Mapa mundial de propagación amateur interactivo"
              >
                <defs>
                  <clipPath id="world-sphere-clip">
                    <path d={spherePath} />
                  </clipPath>
                </defs>

                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {/* Ocean Sphere */}
                  <path
                    d={spherePath}
                    className="fill-sky-100 dark:fill-[#0B1220] stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth={1.2 * invStroke}
                  />

                  <g clipPath="url(#world-sphere-clip)">
                    {/* Graticule */}
                    <path
                      d={graticulePath}
                      fill="none"
                      className="stroke-slate-300/60 dark:stroke-slate-700/40"
                      strokeWidth={0.5 * invStroke}
                    />

                    {/* Continents */}
                    <path
                      d={landPath}
                      className="fill-slate-200 dark:fill-[#1A2436] stroke-slate-400/70 dark:stroke-slate-600/70"
                      strokeWidth={0.6 * invStroke}
                    />

                    {/* Maidenhead Grid */}
                    {maidenheadLines.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        fill="none"
                        className="stroke-amber-700/20 dark:stroke-amber-400/15"
                        strokeWidth={0.6 * invStroke}
                        strokeDasharray={`${3 * invStroke} ${3 * invStroke}`}
                      />
                    ))}

                    {/* Night Shadow Terminator */}
                    {showGreyline && nightPolygonPath && (
                      <path
                        d={nightPolygonPath}
                        className="fill-slate-900/25 dark:fill-black/50 stroke-amber-500/80"
                        strokeWidth={1.5 * invStroke}
                      />
                    )}

                    {/* Great-circle DX paths */}
                    {showPaths &&
                      filteredSpots.map((spot) => {
                        const arcPath = pathGenerator({
                          type: 'LineString',
                          coordinates: [
                            [operator.location.lon, operator.location.lat],
                            [spot.dxLon, spot.dxLat],
                          ],
                        });
                        if (!arcPath) return null;
                        const isSel = selectedSpot?.id === spot.id;
                        const strokeClass =
                          spot.pathCondition === 'Fuerte'
                            ? 'stroke-emerald-600 dark:stroke-emerald-400'
                            : spot.pathCondition === 'Estable'
                            ? 'stroke-amber-600 dark:stroke-amber-400'
                            : 'stroke-slate-500 dark:stroke-slate-400';
                        return (
                          <path
                            key={`arc-${spot.id}`}
                            d={arcPath}
                            fill="none"
                            className={strokeClass}
                            strokeWidth={(isSel ? 2.4 : 1.1) * invStroke}
                            strokeOpacity={isSel ? 1 : 0.45}
                            strokeDasharray={
                              spot.pathCondition === 'Marginal'
                                ? `${4 * invStroke} ${4 * invStroke}`
                                : undefined
                            }
                          />
                        );
                      })}

                    {/* Subsolar point */}
                    {sunProjected && (
                      <g transform={`translate(${sunProjected[0]}, ${sunProjected[1]}) scale(${invScale})`}>
                        <circle r={6} className="fill-amber-400/30 stroke-amber-500" strokeWidth={1.2} />
                        <circle r={2.5} className="fill-amber-500" />
                      </g>
                    )}

                    {/* DX Spot Pins */}
                    {filteredSpots.map((spot) => {
                      const pt = projection([spot.dxLon, spot.dxLat]);
                      if (!pt) return null;
                      const isSel = selectedSpot?.id === spot.id;
                      const fillClass =
                        spot.pathCondition === 'Fuerte'
                          ? 'fill-emerald-600 dark:fill-emerald-400'
                          : spot.pathCondition === 'Estable'
                          ? 'fill-amber-600 dark:fill-amber-400'
                          : 'fill-slate-500 dark:fill-slate-400';

                      return (
                        <g
                          key={spot.id}
                          transform={`translate(${pt[0]}, ${pt[1]}) scale(${invScale})`}
                          onClick={() => {
                            if (!dragStateRef.current.moved) setSelectedSpotId(spot.id);
                          }}
                          className="cursor-pointer"
                        >
                          {isSel && (
                            <circle
                              r={10}
                              className="fill-none stroke-amber-500 dark:stroke-amber-300"
                              strokeWidth={1.6}
                            />
                          )}
                          <circle
                            r={isSel ? 5 : 3.8}
                            className={`${fillClass} stroke-white dark:stroke-slate-950`}
                            strokeWidth={1.2}
                          />
                          {(isSel || zoom >= 2.2) && (
                            <text
                              x={8}
                              y={-5}
                              className="fill-slate-900 dark:fill-white text-[10px] font-mono font-bold"
                            >
                              {spot.dxCallsign}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* User QTH Pin */}
                    {userProjected && (
                      <g transform={`translate(${userProjected[0]}, ${userProjected[1]}) scale(${invScale})`}>
                        <circle r={7} className="fill-sky-600/25 stroke-sky-600 dark:stroke-sky-400" strokeWidth={1.5} />
                        <circle r={3.5} className="fill-sky-600 dark:fill-sky-400 stroke-white dark:stroke-slate-950" strokeWidth={1.2} />
                        <text
                          x={9}
                          y={4}
                          className="fill-sky-900 dark:fill-sky-200 text-[11px] font-mono font-bold"
                        >
                          {operator.callsign}
                        </text>
                      </g>
                    )}
                  </g>
                </g>
              </svg>

              {/* Crosshair Telemetry Bar */}
              <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F141E]/95 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {hoverTelemetry ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span>
                      Grid: <strong className="text-slate-900 dark:text-slate-100">{hoverTelemetry.grid}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {hoverTelemetry.lat.toFixed(2)}°, {hoverTelemetry.lon.toFixed(2)}°
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{hoverTelemetry.distanceKm.toLocaleString('es-ES')} km</span>
                    <span aria-hidden="true">·</span>
                    <span>Az {hoverTelemetry.bearingDeg}°</span>
                  </div>
                ) : (
                  <span>
                    {zoom > 1
                      ? 'Arrastra para mover el mapa · Rueda o botones +/- para zoom.'
                      : 'Rueda del ratón o botones +/- para zoom · Cursor mide Grid, distancia y azimut.'}
                  </span>
                )}
                <span className="hidden sm:inline">
                  Sol: {subsolar.lat.toFixed(1)}°, {subsolar.lon.toFixed(1)}°
                </span>
              </div>
            </div>
          </div>

          {/* Selected Spot Detail Strip */}
          {selectedSpot && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {selectedSpot.dxCallsign}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    {selectedSpot.freqMHz.toFixed(3)} MHz ({selectedSpot.band})
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{selectedSpot.mode}</span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-slate-600 dark:text-slate-400 truncate">
                    {selectedSpot.dxQth} ({selectedSpot.dxGrid})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                    SP {selectedSpot.bearingFromUserDeg}° / LP {(selectedSpot.bearingFromUserDeg + 180) % 360}°
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedSpot.distanceFromUserKm.toLocaleString('es-ES')} km</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    SNR {selectedSpot.snrDb >= 0 ? `+${selectedSpot.snrDb}` : selectedSpot.snrDb} dB ({selectedSpot.pathCondition})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onPrefillQSO(selectedSpot)}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap shrink-0"
              >
                Registrar en Libro QSO
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Collapsible Filtered DX Spots Table / Mobile Cards */}
      <CollapsibleSection
        title="Reportes de Propagación Filtrados"
        summary={`${filteredSpots.length} de ${allSpots.length} estaciones`}
        defaultOpen={true}
        autoCollapseMobile={true}
      >
        {filteredSpots.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No hay estaciones que coincidan con los filtros seleccionados.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <>
            {/* Mobile compact card list */}
            <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800 -mx-4 -my-4">
              {filteredSpots.slice(0, 18).map((spot) => (
                <div
                  key={spot.id}
                  onClick={() => setSelectedSpotId(spot.id)}
                  className="px-4 py-3 flex items-center justify-between gap-3 active:bg-slate-100 dark:active:bg-slate-800/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {spot.dxCallsign}
                      </span>
                      <span className="font-mono text-amber-700 dark:text-amber-400">
                        {spot.band} {spot.mode}
                      </span>
                      <span className="font-mono text-slate-500">
                        {spot.snrDb >= 0 ? `+${spot.snrDb}` : spot.snrDb} dB
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {spot.dxQth} · {spot.distanceFromUserKm.toLocaleString('es-ES')} km · {spot.bearingFromUserDeg}°
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPrefillQSO(spot);
                    }}
                    className="px-2.5 py-1.5 text-[11px] font-semibold rounded border border-amber-600/40 text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0"
                  >
                    Log QSO
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop scrollable table */}
            <div className="hidden md:block overflow-x-auto max-h-[320px] overflow-y-auto -mx-4 -my-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0D111A] border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                  <tr>
                    <th className="py-2.5 px-4">UTC</th>
                    <th className="py-2.5 px-4">Indicativo</th>
                    <th className="py-2.5 px-4 text-right">Frec (MHz)</th>
                    <th className="py-2.5 px-4">Banda</th>
                    <th className="py-2.5 px-4">Modo</th>
                    <th className="py-2.5 px-4">Ubicación / Grid</th>
                    <th className="py-2.5 px-4 text-right">Distancia</th>
                    <th className="py-2.5 px-4 text-right">Azimut</th>
                    <th className="py-2.5 px-4 text-right">SNR</th>
                    <th className="py-2.5 px-4">Estado</th>
                    <th className="py-2.5 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredSpots.map((spot) => {
                    const isSel = selectedSpot?.id === spot.id;
                    return (
                      <tr
                        key={spot.id}
                        onClick={() => setSelectedSpotId(spot.id)}
                        className={`cursor-pointer transition-colors ${
                          isSel
                            ? 'bg-amber-500/10'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-2 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {spot.timestampUtc}
                        </td>
                        <td className="py-2 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                          {spot.dxCallsign}
                        </td>
                        <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-800 dark:text-slate-200">
                          {spot.freqMHz.toFixed(3)}
                        </td>
                        <td className="py-2 px-4 font-mono text-slate-700 dark:text-slate-300">{spot.band}</td>
                        <td className="py-2 px-4 font-mono text-slate-700 dark:text-slate-300">{spot.mode}</td>
                        <td className="py-2 px-4 text-slate-600 dark:text-slate-300">
                          {spot.dxQth} · <span className="font-mono">{spot.dxGrid}</span>
                        </td>
                        <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                          {spot.distanceFromUserKm.toLocaleString('es-ES')} km
                        </td>
                        <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                          {spot.bearingFromUserDeg}°
                        </td>
                        <td className="py-2 px-4 font-mono tabular-nums text-right font-semibold text-slate-900 dark:text-slate-100">
                          {spot.snrDb >= 0 ? `+${spot.snrDb}` : spot.snrDb} dB
                        </td>
                        <td className="py-2 px-4 font-medium">
                          <span
                            className={
                              spot.pathCondition === 'Fuerte'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : spot.pathCondition === 'Estable'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {spot.pathCondition}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPrefillQSO(spot);
                            }}
                            className="text-amber-700 dark:text-amber-400 hover:underline font-semibold whitespace-nowrap"
                          >
                            Log QSO
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CollapsibleSection>
    </div>
  );
};
