import type { OperatorProfile, QSLCardConfig, QSORecord, ThemeMode } from '../types/ham';

const KEY_THEME = 'hamtools_theme';
const KEY_CURRENT_CALL = 'hamtools_current_callsign';
const KEY_OPERATORS = 'hamtools_operators_v1';

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(KEY_THEME);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage failures
  }
  return 'dark';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEY_THEME, theme);
  } catch {
    // ignore
  }
}

export function loadOperatorsMap(): Record<string, OperatorProfile> {
  try {
    const raw = localStorage.getItem(KEY_OPERATORS);
    if (raw) return JSON.parse(raw) as Record<string, OperatorProfile>;
  } catch {
    // ignore
  }
  return {};
}

export function saveOperatorProfile(profile: OperatorProfile): void {
  try {
    const map = loadOperatorsMap();
    map[profile.callsign.toUpperCase()] = profile;
    localStorage.setItem(KEY_OPERATORS, JSON.stringify(map));
    localStorage.setItem(KEY_CURRENT_CALL, profile.callsign.toUpperCase());
  } catch {
    // ignore
  }
}

export function loadCurrentOperator(): OperatorProfile | null {
  try {
    const call = localStorage.getItem(KEY_CURRENT_CALL);
    if (!call) return null;
    const map = loadOperatorsMap();
    return map[call.toUpperCase()] || null;
  } catch {
    return null;
  }
}

export function clearCurrentOperator(): void {
  try {
    localStorage.removeItem(KEY_CURRENT_CALL);
  } catch {
    // ignore
  }
}

export function loadQSOs(callsign: string): QSORecord[] {
  try {
    const raw = localStorage.getItem(`hamtools_qsos_${callsign.toUpperCase()}`);
    if (raw) return JSON.parse(raw) as QSORecord[];
  } catch {
    // ignore
  }
  return [];
}

export function saveQSOs(callsign: string, qsos: QSORecord[]): void {
  try {
    localStorage.setItem(`hamtools_qsos_${callsign.toUpperCase()}`, JSON.stringify(qsos));
  } catch {
    // ignore
  }
}

export function loadQSLTemplate(callsign: string): Partial<QSLCardConfig> | null {
  try {
    const raw = localStorage.getItem(`hamtools_qsl_${callsign.toUpperCase()}`);
    if (raw) return JSON.parse(raw) as Partial<QSLCardConfig>;
  } catch {
    // ignore
  }
  return null;
}

export function saveQSLTemplate(callsign: string, config: Partial<QSLCardConfig>): void {
  try {
    localStorage.setItem(`hamtools_qsl_${callsign.toUpperCase()}`, JSON.stringify(config));
  } catch {
    // ignore
  }
}
