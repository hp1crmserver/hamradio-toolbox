export type ThemeMode = 'light' | 'dark';

export type NavCategory = 'tools' | 'station' | 'resources';

export type ToolSection =
  | 'propagation'
  | 'antennas'
  | 'frequencies'
  | 'logbook'
  | 'qsl'
  | 'resources';

export type ResourceTab =
  | 'qcode'
  | 'bandplan'
  | 'morse'
  | 'formulas'
  | 'abbreviations'
  | 'glossary';

export type HamBand =
  | '160m'
  | '80m'
  | '60m'
  | '40m'
  | '30m'
  | '20m'
  | '17m'
  | '15m'
  | '12m'
  | '10m'
  | '6m'
  | '2m'
  | '70cm';

export type OperatingMode = 'SSB' | 'CW' | 'FT8' | 'FT4' | 'RTTY' | 'JS8' | 'FM';

export type QSLStatus = 'Pendiente' | 'Enviada' | 'Confirmada';

export interface UserLocation {
  lat: number;
  lon: number;
  grid: string;
  cityLabel: string;
  source: 'gps' | 'manual' | 'preset';
  updatedAt: string;
}

export interface OperatorProfile {
  callsign: string;
  operatorName: string;
  location: UserLocation;
  rigInfo?: string;
  cqZone?: number;
  ituZone?: number;
  lastLoginAt: string;
}

export interface QSORecord {
  id: string;
  callsign: string;
  dateUtc: string;
  timeUtc: string;
  band: HamBand;
  freqMHz: string;
  mode: OperatingMode;
  rstSent: string;
  rstRcvd: string;
  grid: string;
  qth: string;
  name: string;
  powerWatts: number;
  distanceKm?: number;
  bearingDeg?: number;
  qslStatus: QSLStatus;
  notes: string;
  createdAt: string;
}

export interface PropagationSpot {
  id: string;
  dxCallsign: string;
  spotterCallsign: string;
  freqMHz: number;
  band: HamBand;
  mode: OperatingMode;
  dxLat: number;
  dxLon: number;
  dxGrid: string;
  dxQth: string;
  region: 'América del Norte' | 'América Latina' | 'Europa' | 'Asia-Pacífico' | 'África';
  snrDb: number;
  timestampUtc: string;
  distanceFromUserKm: number;
  bearingFromUserDeg: number;
  pathCondition: 'Fuerte' | 'Estable' | 'Marginal';
  comment: string;
}

export interface SolarIndices {
  sfi: number;
  kp: number;
  aIndex: number;
  ssn: number;
  source: 'NOAA SWPC' | 'Estimado Solar';
  updatedAtUtc: string;
}

export type QSLCardTheme = 'dx-dark' | 'vintage-post' | 'blueprint' | 'photo' | 'custom';

export type QSLLogoPosition = 'top-right' | 'top-left' | 'mid-right';

export interface QSLCardConfig {
  myCallsign: string;
  operatorLine: string;
  myQth: string;
  myGrid: string;
  cqZone: string;
  ituZone: string;
  greeting: string;
  rigText: string;
  theme: QSLCardTheme;
  accentColor: 'amber' | 'cyan' | 'emerald' | 'crimson' | 'slate';
  customBgColor: string;
  customAccentHex: string;
  customPrimaryTextHex: string;
  customSecondaryTextHex: string;
  callsignSize: number;
  greetingSize: number;
  tableSize: number;
  photoPreset: string;
  customPhotoDataUrl?: string;
  logoDataUrl?: string;
  logoPosition: QSLLogoPosition;
  logoSizePx: number;
  showTable: boolean;
  toCallsign: string;
  dateUtc: string;
  timeUtc: string;
  band: HamBand;
  freqMHz: string;
  mode: OperatingMode;
  rstSent: string;
  qslDirection: 'PSE QSL' | 'TNX QSL';
}
