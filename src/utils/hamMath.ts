import type { HamBand, OperatingMode, PropagationSpot, SolarIndices, UserLocation } from '../types/ham';

export const SPEED_OF_LIGHT_MPS = 299792458;

export interface BandDefinition {
  band: HamBand;
  label: string;
  minMHz: number;
  maxMHz: number;
  defaultFreqMHz: number;
  ft8MHz: number;
  cwMHz: number;
  ssbMHz: number;
}

export const HAM_BANDS: BandDefinition[] = [
  { band: '160m', label: '160 metros (Top Band)', minMHz: 1.8, maxMHz: 2.0, defaultFreqMHz: 1.84, ft8MHz: 1.84, cwMHz: 1.825, ssbMHz: 1.85 },
  { band: '80m', label: '80 metros (HF Nocturna)', minMHz: 3.5, maxMHz: 4.0, defaultFreqMHz: 3.573, ft8MHz: 3.573, cwMHz: 3.525, ssbMHz: 3.75 },
  { band: '60m', label: '60 metros (Canalizada)', minMHz: 5.33, maxMHz: 5.41, defaultFreqMHz: 5.357, ft8MHz: 5.357, cwMHz: 5.354, ssbMHz: 5.371 },
  { band: '40m', label: '40 metros (HF Regional/DX)', minMHz: 7.0, maxMHz: 7.3, defaultFreqMHz: 7.074, ft8MHz: 7.074, cwMHz: 7.025, ssbMHz: 7.15 },
  { band: '30m', label: '30 metros (WARC CW/Digital)', minMHz: 10.1, maxMHz: 10.15, defaultFreqMHz: 10.136, ft8MHz: 10.136, cwMHz: 10.115, ssbMHz: 10.136 },
  { band: '20m', label: '20 metros (DX Principal)', minMHz: 14.0, maxMHz: 14.35, defaultFreqMHz: 14.074, ft8MHz: 14.074, cwMHz: 14.025, ssbMHz: 14.2 },
  { band: '17m', label: '17 metros (WARC DX)', minMHz: 18.068, maxMHz: 18.168, defaultFreqMHz: 18.1, ft8MHz: 18.1, cwMHz: 18.08, ssbMHz: 18.13 },
  { band: '15m', label: '15 metros (HF Diurna)', minMHz: 21.0, maxMHz: 21.45, defaultFreqMHz: 21.074, ft8MHz: 21.074, cwMHz: 21.025, ssbMHz: 21.25 },
  { band: '12m', label: '12 metros (WARC Solar)', minMHz: 24.89, maxMHz: 24.99, defaultFreqMHz: 24.915, ft8MHz: 24.915, cwMHz: 24.9, ssbMHz: 24.95 },
  { band: '10m', label: '10 metros (HF Alta / Es)', minMHz: 28.0, maxMHz: 29.7, defaultFreqMHz: 28.074, ft8MHz: 28.074, cwMHz: 28.025, ssbMHz: 28.4 },
  { band: '6m', label: '6 metros (Banda Mágica VHF)', minMHz: 50.0, maxMHz: 54.0, defaultFreqMHz: 50.313, ft8MHz: 50.313, cwMHz: 50.09, ssbMHz: 50.125 },
  { band: '2m', label: '2 metros (VHF Local/FM)', minMHz: 144.0, maxMHz: 148.0, defaultFreqMHz: 144.174, ft8MHz: 144.174, cwMHz: 144.05, ssbMHz: 144.2 },
  { band: '70cm', label: '70 centímetros (UHF)', minMHz: 420.0, maxMHz: 450.0, defaultFreqMHz: 432.174, ft8MHz: 432.174, cwMHz: 432.05, ssbMHz: 432.2 },
];

export const QTH_PRESETS: Array<{ label: string; lat: number; lon: number; cqZone: number; ituZone: number }> = [
  { label: 'Ciudad de Panamá, Panamá', lat: 8.9824, lon: -79.5199, cqZone: 7, ituZone: 11 },
  { label: 'Madrid, España', lat: 40.4168, lon: -3.7038, cqZone: 14, ituZone: 37 },
  { label: 'Ciudad de México, México', lat: 19.4326, lon: -99.1332, cqZone: 6, ituZone: 10 },
  { label: 'Buenos Aires, Argentina', lat: -34.6037, lon: -58.3816, cqZone: 13, ituZone: 14 },
  { label: 'Bogotá, Colombia', lat: 4.711, lon: -74.0721, cqZone: 9, ituZone: 12 },
  { label: 'Miami, EE. UU.', lat: 25.7617, lon: -80.1918, cqZone: 5, ituZone: 8 },
  { label: 'Santiago, Chile', lat: -33.4489, lon: -70.6693, cqZone: 12, ituZone: 14 },
  { label: 'Tokio, Japón', lat: 35.6762, lon: 139.6503, cqZone: 25, ituZone: 45 },
];

export function isValidCallsign(raw: string): boolean {
  const clean = raw.trim().toUpperCase();
  // Standard ITU callsign: 3 to 10 chars (allows portable suffix like /P or /M)
  return /^[A-Z0-9]{1,3}[0-9][A-Z0-9]{1,4}(\/[A-Z0-9]{1,4})?$/.test(clean);
}

export function latLonToMaidenhead(lat: number, lon: number, precision: 4 | 6 = 6): string {
  const clampedLat = Math.max(-89.9999, Math.min(89.9999, lat));
  const wrappedLon = ((lon + 180) % 360 + 360) % 360;
  const shiftedLat = clampedLat + 90;

  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const a = 'abcdefghijklmnopqrstuvwxyz';

  const fieldLon = Math.floor(wrappedLon / 20);
  const fieldLat = Math.floor(shiftedLat / 10);

  const sqLon = Math.floor((wrappedLon % 20) / 2);
  const sqLat = Math.floor(shiftedLat % 10);

  const base = `${A[fieldLon]}${A[fieldLat]}${sqLon}${sqLat}`;
  if (precision === 4) return base;

  const subLon = Math.floor(((wrappedLon % 2) * 60) / 5);
  const subLat = Math.floor(((shiftedLat % 1) * 60) / 2.5);
  return `${base}${a[Math.min(23, Math.max(0, subLon))]}${a[Math.min(23, Math.max(0, subLat))]}`;
}

export function maidenheadToLatLon(grid: string): { lat: number; lon: number } | null {
  const clean = grid.trim();
  if (!/^[A-Ra-r]{2}[0-9]{2}([A-Xa-x]{2})?$/.test(clean)) {
    return null;
  }
  const upper = clean.toUpperCase();
  let lon = (upper.charCodeAt(0) - 65) * 20 - 180;
  let lat = (upper.charCodeAt(1) - 65) * 10 - 90;
  lon += parseInt(upper[2], 10) * 2;
  lat += parseInt(upper[3], 10) * 1;

  if (clean.length >= 6) {
    const subLon = upper.charCodeAt(4) - 65;
    const subLat = upper.charCodeAt(5) - 65;
    lon += (subLon + 0.5) * (2 / 24);
    lat += (subLat + 0.5) * (1 / 24);
  } else {
    lon += 1;
    lat += 0.5;
  }
  return { lat, lon };
}

export function calculateGreatCircle(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): { distanceKm: number; distanceMi: number; bearingDeg: number; longPathDeg: number } {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;

  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(R * c);
  const distanceMi = Math.round(distanceKm * 0.621371);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const bearingDeg = Math.round(((toDeg(Math.atan2(y, x)) % 360) + 360) % 360);
  const longPathDeg = (bearingDeg + 180) % 360;

  return { distanceKm, distanceMi, bearingDeg, longPathDeg };
}

export function detectAmateurBand(freqMHz: number): {
  band: BandDefinition | null;
  wavelengthM: number;
  segmentHint: string;
} {
  const wavelengthM = freqMHz > 0 ? SPEED_OF_LIGHT_MPS / (freqMHz * 1e6) : 0;
  const match = HAM_BANDS.find((b) => freqMHz >= b.minMHz && freqMHz <= b.maxMHz) || null;

  let segmentHint = 'Fuera de banda de radioaficionado';
  if (match) {
    const ratio = (freqMHz - match.minMHz) / Math.max(0.001, match.maxMHz - match.minMHz);
    if (match.band === '30m') {
      segmentHint = 'CW y Modos Digitales (sin fonía)';
    } else if (ratio < 0.22) {
      segmentHint = 'Sub-banda CW / Telegrafía';
    } else if (ratio < 0.42) {
      segmentHint = 'Modos Digitales (FT8 / FT4 / RTTY)';
    } else {
      segmentHint = match.band === '2m' || match.band === '70cm' ? 'Fonía FM / SSB / Repetidores' : 'Fonía SSB / Contest';
    }
  }

  return { band: match, wavelengthM, segmentHint };
}

export function getSubsolarPoint(date: Date): { lat: number; lon: number } {
  // Accurate astronomical solar declination and equation of time approximation
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000) + 1;
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (utcHours - 12) / 24);

  const declRad =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const eqTimeMin =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const subsolarLat = (declRad * 180) / Math.PI;
  let subsolarLon = 180 - (utcHours * 15 + eqTimeMin * 0.25);
  subsolarLon = ((subsolarLon + 540) % 360) - 180;

  return { lat: subsolarLat, lon: subsolarLon };
}

export function isDaylightAt(lat: number, lon: number, subsolar: { lat: number; lon: number }): boolean {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const cosZenith =
    Math.sin(toRad(lat)) * Math.sin(toRad(subsolar.lat)) +
    Math.cos(toRad(lat)) * Math.cos(toRad(subsolar.lat)) * Math.cos(toRad(lon - subsolar.lon));
  return cosZenith > -0.02; // slight twilight margin
}

export function getNightHemisphereRing(subsolar: { lat: number; lon: number }): Array<[number, number]> {
  // Antipode of subsolar point is center of night hemisphere
  const antiLat = -subsolar.lat;
  const antiLon = subsolar.lon > 0 ? subsolar.lon - 180 : subsolar.lon + 180;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;

  const φ0 = toRad(antiLat);
  const λ0 = toRad(antiLon);
  const angularRadius = Math.PI / 2; // 90 deg circle around antisolar point
  const ring: Array<[number, number]> = [];

  for (let bearing = 0; bearing <= 360; bearing += 3) {
    const θ = toRad(bearing);
    const φ = Math.asin(
      Math.sin(φ0) * Math.cos(angularRadius) +
        Math.cos(φ0) * Math.sin(angularRadius) * Math.cos(θ)
    );
    const λ =
      λ0 +
      Math.atan2(
        Math.sin(θ) * Math.sin(angularRadius) * Math.cos(φ0),
        Math.cos(angularRadius) - Math.sin(φ0) * Math.sin(φ)
      );
    let lonDeg = ((toDeg(λ) + 540) % 360) - 180;
    let latDeg = toDeg(φ);
    ring.push([lonDeg, latDeg]);
  }
  return ring;
}

export async function fetchSolarIndices(): Promise<SolarIndices> {
  const fallback: SolarIndices = {
    sfi: 148,
    kp: 2.3,
    aIndex: 9,
    ssn: 108,
    source: 'Estimado Solar',
    updatedAtUtc: new Date().toISOString().slice(11, 16) + ' UTC',
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const [fluxRes, kpRes] = await Promise.all([
      fetch('https://services.swpc.noaa.gov/json/f107_cm_flux.json', { signal: controller.signal }),
      fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', { signal: controller.signal }),
    ]);
    clearTimeout(timer);

    if (!fluxRes.ok || !kpRes.ok) return fallback;
    const fluxData = (await fluxRes.json()) as Array<{ flux?: number; time_tag?: string }>;
    const kpData = (await kpRes.json()) as Array<[string, string, ...string[]]>;

    const latestFlux = Array.isArray(fluxData) && fluxData.length > 0 ? Number(fluxData[0]?.flux ?? 148) : 148;
    const lastKpRow = Array.isArray(kpData) && kpData.length > 1 ? kpData[kpData.length - 1] : null;
    const latestKp = lastKpRow ? parseFloat(lastKpRow[1]) : 2.3;

    const sfi = Number.isFinite(latestFlux) && latestFlux > 50 ? Math.round(latestFlux) : 148;
    const kp = Number.isFinite(latestKp) ? Number(latestKp.toFixed(1)) : 2.3;
    const ssn = Math.max(0, Math.round((sfi - 63) * 1.12));
    const aIndex = Math.round(kp <= 1 ? 4 : kp <= 2 ? 7 : kp <= 3 ? 15 : kp <= 4 ? 27 : 48);

    return {
      sfi,
      kp,
      aIndex,
      ssn,
      source: 'NOAA SWPC',
      updatedAtUtc: new Date().toISOString().slice(11, 16) + ' UTC',
    };
  } catch {
    return fallback;
  }
}

interface BeaconStation {
  callsign: string;
  lat: number;
  lon: number;
  qth: string;
  region: PropagationSpot['region'];
}

const GLOBAL_DX_STATIONS: BeaconStation[] = [
  { callsign: 'HP1XT', lat: 8.98, lon: -79.52, qth: 'Panamá, PA', region: 'América Latina' },
  { callsign: 'EA4URE', lat: 40.42, lon: -3.7, qth: 'Madrid, EA', region: 'Europa' },
  { callsign: 'K1TTT', lat: 42.45, lon: -73.06, qth: 'Massachusetts, W1', region: 'América del Norte' },
  { callsign: 'LU1FM', lat: -31.62, lon: -60.7, qth: 'Santa Fe, LU', region: 'América Latina' },
  { callsign: 'JA1RL', lat: 35.68, lon: 139.77, qth: 'Tokio, JA', region: 'Asia-Pacífico' },
  { callsign: 'VK2WI', lat: -33.68, lon: 151.02, qth: 'Sídney, VK', region: 'Asia-Pacífico' },
  { callsign: 'DL0IGI', lat: 47.8, lon: 11.02, qth: 'Múnich, DL', region: 'Europa' },
  { callsign: 'ZS6DN', lat: -26.1, lon: 28.05, qth: 'Johannesburgo, ZS', region: 'África' },
  { callsign: 'XE1LM', lat: 19.43, lon: -99.13, qth: 'CDMX, XE', region: 'América Latina' },
  { callsign: 'HK3JCL', lat: 4.71, lon: -74.07, qth: 'Bogotá, HK', region: 'América Latina' },
  { callsign: 'W6WX', lat: 37.35, lon: -122.15, qth: 'California, W6', region: 'América del Norte' },
  { callsign: 'G3TXF', lat: 51.45, lon: -0.97, qth: 'Londres, G', region: 'Europa' },
  { callsign: 'PY2AA', lat: -23.55, lon: -46.63, qth: 'São Paulo, PY', region: 'América Latina' },
  { callsign: 'CN8MC', lat: 33.57, lon: -7.59, qth: 'Casablanca, CN', region: 'África' },
  { callsign: 'VE3NEA', lat: 43.65, lon: -79.38, qth: 'Toronto, VE3', region: 'América del Norte' },
  { callsign: 'CE3AA', lat: -33.45, lon: -70.66, qth: 'Santiago, CE', region: 'América Latina' },
  { callsign: 'ZL1AA', lat: -36.85, lon: 174.76, qth: 'Auckland, ZL', region: 'Asia-Pacífico' },
  { callsign: 'OH2B', lat: 60.17, lon: 24.94, qth: 'Helsinki, OH', region: 'Europa' },
];

const MODES_LIST: OperatingMode[] = ['FT8', 'SSB', 'CW', 'FT4', 'JS8', 'RTTY', 'FM'];

export function generateLivePropagationSpots(
  userLocation: UserLocation,
  solar: SolarIndices,
  utcDate: Date
): PropagationSpot[] {
  const subsolar = getSubsolarPoint(utcDate);
  const minuteSeed = Math.floor(utcDate.getTime() / 60000);
  const spots: PropagationSpot[] = [];

  const bandPool: HamBand[] = ['40m', '20m', '15m', '10m', '17m', '30m', '80m', '12m', '6m', '2m'];

  GLOBAL_DX_STATIONS.forEach((station, idx) => {
    const gc = calculateGreatCircle(userLocation.lat, userLocation.lon, station.lat, station.lon);
    const midLat = (userLocation.lat + station.lat) / 2;
    const midLon = (userLocation.lon + station.lon) / 2;
    const isDayMid = isDaylightAt(midLat, midLon, subsolar);
    const isDayDest = isDaylightAt(station.lat, station.lon, subsolar);

    // Generate 2 realistic spots per DX station on bands matching solar/daylight physics
    for (let k = 0; k < 2; k++) {
      let chosenBand: HamBand;
      if (gc.distanceKm < 600 && k === 1) {
        chosenBand = idx % 2 === 0 ? '2m' : '6m';
      } else if (isDayMid && isDayDest) {
        chosenBand = solar.sfi > 130 ? (k === 0 ? '15m' : '10m') : k === 0 ? '20m' : '17m';
      } else if (isDayMid || isDayDest) {
        chosenBand = k === 0 ? '20m' : '30m';
      } else {
        chosenBand = k === 0 ? '40m' : '80m';
      }

      // Add subtle deterministic variety across stations
      if ((idx + k + minuteSeed) % 7 === 0) {
        chosenBand = bandPool[(idx + k) % bandPool.length];
      }

      const bandDef = HAM_BANDS.find((b) => b.band === chosenBand)!;
      const mode: OperatingMode =
        chosenBand === '2m' && gc.distanceKm < 800
          ? 'FM'
          : MODES_LIST[(idx * 3 + k + (minuteSeed % 5)) % 5];

      let freqMHz = bandDef.ft8MHz;
      if (mode === 'CW') freqMHz = Number((bandDef.cwMHz + ((idx % 5) * 0.004)).toFixed(3));
      else if (mode === 'SSB') freqMHz = Number((bandDef.ssbMHz + ((idx % 6) * 0.015)).toFixed(3));
      else if (mode === 'FT4') freqMHz = Number((bandDef.ft8MHz + 0.006).toFixed(3));
      else if (mode === 'FM') freqMHz = chosenBand === '2m' ? 146.52 : 52.525;

      const snrBase = isDayMid && (chosenBand === '20m' || chosenBand === '15m') ? -4 : -11;
      const kpPenalty = Math.round((solar.kp - 2) * 2.5);
      const distPenalty = Math.round(gc.distanceKm / 2600);
      const snrDb = Math.max(-22, Math.min(18, snrBase - kpPenalty - distPenalty + ((idx + minuteSeed) % 7)));

      const pathCondition: PropagationSpot['pathCondition'] =
        snrDb >= -5 ? 'Fuerte' : snrDb >= -14 ? 'Estable' : 'Marginal';

      const spotDate = new Date(utcDate.getTime() - (idx * 2 + k) * 90000);
      const timestampUtc = `${String(spotDate.getUTCHours()).padStart(2, '0')}:${String(
        spotDate.getUTCMinutes()
      ).padStart(2, '0')}z`;

      spots.push({
        id: `${station.callsign}-${chosenBand}-${k}`,
        dxCallsign: station.callsign,
        spotterCallsign: userLocation.grid.slice(0, 4) + '-SKIM',
        freqMHz,
        band: chosenBand,
        mode,
        dxLat: station.lat,
        dxLon: station.lon,
        dxGrid: latLonToMaidenhead(station.lat, station.lon, 6),
        dxQth: station.qth,
        region: station.region,
        snrDb,
        timestampUtc,
        distanceFromUserKm: gc.distanceKm,
        bearingFromUserDeg: gc.bearingDeg,
        pathCondition,
        comment:
          mode === 'SSB'
            ? 'CQ DX fuerte vía F2'
            : mode === 'CW'
            ? 'CQ DX 26 WPM'
            : mode === 'FM'
            ? 'Llamada directa Simplex'
            : `Decodificado ${snrDb >= 0 ? '+' : ''}${snrDb} dB`,
      });
    }
  });

  return spots.sort((a, b) => b.snrDb - a.snrDb);
}

export function evaluateBandConditions(solar: SolarIndices): Array<{
  group: string;
  day: 'Abierta' | 'Moderada' | 'Cerrada';
  night: 'Abierta' | 'Moderada' | 'Cerrada';
  note: string;
}> {
  const highSfi = solar.sfi >= 135;
  const modSfi = solar.sfi >= 95;
  const quietGeom = solar.kp <= 3;

  return [
    {
      group: '80m – 40m',
      day: 'Moderada',
      night: quietGeom ? 'Abierta' : 'Moderada',
      note: 'Óptima en línea gris y trayectos nocturnos',
    },
    {
      group: '30m – 20m',
      day: quietGeom ? 'Abierta' : 'Moderada',
      night: highSfi && quietGeom ? 'Abierta' : 'Moderada',
      note: 'Columna vertebral DX intercontinental',
    },
    {
      group: '17m – 15m',
      day: modSfi && quietGeom ? 'Abierta' : 'Moderada',
      night: highSfi ? 'Moderada' : 'Cerrada',
      note: 'Alta eficiencia diurna con SFI > 110',
    },
    {
      group: '12m – 10m',
      day: highSfi && quietGeom ? 'Abierta' : modSfi ? 'Moderada' : 'Cerrada',
      night: 'Cerrada',
      note: 'Requiere SFI elevado o Esporádica E',
    },
    {
      group: '6m VHF',
      day: 'Moderada',
      night: 'Cerrada',
      note: 'TEP ecuatorial y saltos Esporádica E',
    },
  ];
}

export function exportQSOsToADIF(qsos: Array<{
  callsign: string;
  dateUtc: string;
  timeUtc: string;
  band: string;
  freqMHz: string;
  mode: string;
  rstSent: string;
  rstRcvd: string;
  grid: string;
  name: string;
  powerWatts: number;
  notes: string;
}>, myCallsign: string, myGrid: string): string {
  const field = (name: string, val: string | number) => {
    const s = String(val ?? '').trim();
    if (!s) return '';
    return `<${name}:${s.length}>${s} `;
  };

  const header = [
    `ADIF Export generated by HamRadio-Toolbox`,
    `<ADIF_VER:5>3.1.4`,
    `<PROGRAMID:15>HamRadioToolbox`,
    `<OPERATOR:${myCallsign.length}>${myCallsign}`,
    `<MY_GRIDSQUARE:${myGrid.length}>${myGrid}`,
    `<EOH>\n`,
  ].join('\n');

  const rows = qsos.map((q) => {
    const cleanDate = q.dateUtc.replace(/-/g, '');
    const cleanTime = q.timeUtc.replace(/:/g, '').slice(0, 4);
    return (
      field('CALL', q.callsign.toUpperCase()) +
      field('QSO_DATE', cleanDate) +
      field('TIME_ON', cleanTime) +
      field('BAND', q.band.toUpperCase()) +
      field('FREQ', q.freqMHz) +
      field('MODE', q.mode) +
      field('RST_SENT', q.rstSent) +
      field('RST_RCVD', q.rstRcvd) +
      field('GRIDSQUARE', q.grid) +
      field('NAME', q.name) +
      field('TX_PWR', q.powerWatts) +
      field('STATION_CALLSIGN', myCallsign) +
      field('COMMENT', q.notes) +
      '<EOR>'
    );
  });

  return header + rows.join('\n');
}
