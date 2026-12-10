import React, { useMemo, useRef, useState } from 'react';
import { Play, Search, Square } from 'lucide-react';
import type { ResourceTab } from '../types/ham';
import { CollapsibleSection } from './CollapsibleSection';

interface ResourcesHubProps {
  activeTab: ResourceTab;
}

const Q_CODES: Array<{ code: string; question: string; answer: string }> = [
  { code: 'QRA', question: '¿Cuál es el nombre o indicativo de tu estación?', answer: 'El nombre de mi estación es...' },
  { code: 'QRG', question: '¿Cuál es mi frecuencia exacta?', answer: 'Tu frecuencia exacta es ... kHz/MHz.' },
  { code: 'QRL', question: '¿Está ocupada esta frecuencia?', answer: 'Sí, la frecuencia está ocupada.' },
  { code: 'QRM', question: '¿Tiene interferencia de otras estaciones?', answer: 'Tengo interferencia artificial (1 nula a 5 extrema).' },
  { code: 'QRN', question: '¿Tiene estática o ruido atmosférico?', answer: 'Tengo ruido atmosférico / estática (1 a 5).' },
  { code: 'QRO', question: '¿Debo aumentar la potencia de transmisión?', answer: 'Aumenta la potencia (alta potencia).' },
  { code: 'QRP', question: '¿Debo disminuir la potencia de transmisión?', answer: 'Disminuye la potencia (baja potencia ≤ 5W CW / 10W SSB).' },
  { code: 'QRQ', question: '¿Debo transmitir más rápido (CW)?', answer: 'Transmite más rápido (... WPM).' },
  { code: 'QRS', question: '¿Debo transmitir más lento (CW)?', answer: 'Transmite más lento.' },
  { code: 'QRT', question: '¿Debo cesar la transmisión?', answer: 'Ceso la transmisión / me retiro del aire.' },
  { code: 'QRU', question: '¿Tiene algo para mí?', answer: 'No tengo nada para ti.' },
  { code: 'QRV', question: '¿Está listo para recibir?', answer: 'Estoy listo y atento en frecuencia.' },
  { code: 'QRX', question: '¿Cuándo volverá a llamarme?', answer: 'Espera un momento, volveré a llamarte a las ...' },
  { code: 'QRZ', question: '¿Quién me llama?', answer: 'Te está llamando ...' },
  { code: 'QSA', question: '¿Cuál es la intensidad de mi señal?', answer: 'La intensidad de tu señal es de 1 a 5.' },
  { code: 'QSB', question: '¿Se desvanece mi señal (fading)?', answer: 'Tu señal sufre desvanecimiento ionosférico.' },
  { code: 'QSL', question: '¿Puede acusar recibo / confirmar contacto?', answer: 'Acuso recibo / confirmo QSO y envío tarjeta QSL.' },
  { code: 'QSO', question: '¿Puede comunicar directamente con ...?', answer: 'Puedo comunicar con ... (contacto bilateral).' },
  { code: 'QSP', question: '¿Puede retransmitir un mensaje a ...?', answer: 'Retransmitiré gratuitamente el mensaje a ...' },
  { code: 'QSY', question: '¿Debo cambiar a otra frecuencia?', answer: 'Cambia de transmisión a ... kHz/MHz.' },
  { code: 'QTC', question: '¿Cuántos mensajes tiene para transmitir?', answer: 'Tengo ... mensajes para transmitir.' },
  { code: 'QTH', question: '¿Cuál es su ubicación geográfica?', answer: 'Mi ubicación (ciudad / grid Maidenhead) es ...' },
  { code: 'QTR', question: '¿Cuál es la hora exacta?', answer: 'La hora exacta UTC es ...' },
];

const BANDPLAN_ROWS: Array<{
  band: string;
  r1: string;
  r2: string;
  r3: string;
  cw: string;
  digital: string;
  phone: string;
  notes: string;
}> = [
  { band: '160m', r1: '1.810–2.000', r2: '1.800–2.000', r3: '1.800–2.000', cw: '1.800–1.838', digital: '1.838–1.843', phone: '1.843–2.000', notes: 'Banda nocturna de onda media DX' },
  { band: '80m', r1: '3.500–3.800', r2: '3.500–4.000', r3: '3.500–3.900', cw: '3.500–3.570', digital: '3.570–3.600', phone: '3.600–4.000', notes: 'Alta actividad regional nocturna NVIS' },
  { band: '60m', r1: '5.3515–5.3665', r2: '5.3515–5.3665', r3: '5.3515–5.3665', cw: '5.3515–5.354', digital: '5.354–5.360', phone: '5.360–5.3665', notes: 'Banda secundaria WRC-15 máx 15W EIRP' },
  { band: '40m', r1: '7.000–7.200', r2: '7.000–7.300', r3: '7.000–7.200', cw: '7.000–7.040', digital: '7.040–7.080', phone: '7.080–7.300', notes: 'Banda todo-terreno día regional / noche DX' },
  { band: '30m', r1: '10.100–10.150', r2: '10.100–10.150', r3: '10.100–10.150', cw: '10.100–10.130', digital: '10.130–10.150', phone: 'No permitida', notes: 'Banda WARC exclusiva CW y Digital' },
  { band: '20m', r1: '14.000–14.350', r2: '14.000–14.350', r3: '14.000–14.350', cw: '14.000–14.070', digital: '14.070–14.099', phone: '14.101–14.350', notes: 'Principal banda DX mundial; 14.100 balizas' },
  { band: '17m', r1: '18.068–18.168', r2: '18.068–18.168', r3: '18.068–18.168', cw: '18.068–18.095', digital: '18.095–18.109', phone: '18.111–18.168', notes: 'Banda WARC sin concursos' },
  { band: '15m', r1: '21.000–21.450', r2: '21.000–21.450', r3: '21.000–21.450', cw: '21.000–21.070', digital: '21.070–21.149', phone: '21.151–21.450', notes: 'Gran rendimiento DX diurno con SFI medio/alto' },
  { band: '12m', r1: '24.890–24.990', r2: '24.890–24.990', r3: '24.890–24.990', cw: '24.890–24.915', digital: '24.915–24.929', phone: '24.931–24.990', notes: 'Banda WARC sensible a actividad solar' },
  { band: '10m', r1: '28.000–29.700', r2: '28.000–29.700', r3: '28.000–29.700', cw: '28.000–28.070', digital: '28.070–28.190', phone: '28.300–29.700', notes: 'SSB, Esporádica E, satélites y FM en 29.6' },
  { band: '6m', r1: '50.000–52.000', r2: '50.000–54.000', r3: '50.000–54.000', cw: '50.000–50.100', digital: '50.300–50.400', phone: '50.100–54.000', notes: 'Banda Mágica VHF: Es, TEP y F2 solar' },
  { band: '2m', r1: '144.000–146.000', r2: '144.000–148.000', r3: '144.000–148.000', cw: '144.000–144.150', digital: '144.170–144.900', phone: '144.200–148.000', notes: 'Local FM, repetidores, satélites y APRS' },
  { band: '70cm', r1: '430.000–440.000', r2: '420.000–450.000', r3: '430.000–440.000', cw: '432.000–432.100', digital: '432.100–432.400', phone: '432.100–450.000', notes: 'UHF repetidores, enlaces digitales y satélites' },
];

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '/': '-..-.', '?': '..--..', '.': '.-.-.-', ',': '--..--',
};

const MORSE_PROSIGNS: Array<{ sign: string; code: string; meaning: string }> = [
  { sign: 'AR', code: '.-.-.', meaning: 'Fin de mensaje' },
  { sign: 'AS', code: '.-...', meaning: 'Espera / QRX' },
  { sign: 'BT', code: '-...-', meaning: 'Separador de bloque (=)' },
  { sign: 'KN', code: '-.--.', meaning: 'Cambio exclusivo a estación indicada' },
  { sign: 'SK', code: '...-.-', meaning: 'Fin definitivo de comunicado' },
];

const FORMULAS: Array<{ title: string; equation: string; units: string; example: string }> = [
  {
    title: 'Longitud de onda en el vacío (λ)',
    equation: 'λ = 299.792 / f(MHz)',
    units: 'λ en metros, f en MHz',
    example: 'En 14.200 MHz → λ = 299.792 / 14.200 = 21.11 m',
  },
  {
    title: 'Dipolo de media onda (λ/2)',
    equation: 'L(m) = (150 × k) / f(MHz)',
    units: 'k = factor de acortamiento (~0.95)',
    example: 'Para 7.100 MHz → (150 × 0.95) / 7.1 = 20.07 m total (10.03 m/brazo)',
  },
  {
    title: 'Vertical cuarto de onda (λ/4)',
    equation: 'L(m) = (75 × k) / f(MHz)',
    units: 'Radiales = L × 1.05',
    example: 'Para 14.150 MHz → 71.25 / 14.15 = 5.03 m irradiante',
  },
  {
    title: 'Coeficiente de reflexión (ρ) y ROE (SWR)',
    equation: 'ρ = √(Pr / Pd)  |  SWR = (1 + ρ) / (1 - ρ)',
    units: 'Pd = potencia directa, Pr = potencia reflejada',
    example: '100 W directa y 4 W reflejada → ρ = 0.2 → SWR = 1.50 : 1',
  },
  {
    title: 'Pérdida de retorno (Return Loss)',
    equation: 'RL(dB) = -20 × log10(ρ)',
    units: 'Resultado positivo en dB (mayor es mejor)',
    example: 'SWR 1.5:1 (ρ = 0.2) → RL = 13.98 dB',
  },
  {
    title: 'Potencia en dBm y Ganancia en dB',
    equation: 'P(dBm) = 10 × log10(P_mW)  |  G(dB) = 10 × log10(P2 / P1)',
    units: '1 W = 30 dBm · 100 W = 50 dBm · +3 dB = 2× potencia',
    example: 'Pasar de 25 W a 100 W equivale a +6.02 dB',
  },
  {
    title: 'Frecuencia de resonancia circuito LC',
    equation: 'f = 1 / (2π × √(L × C))',
    units: 'f en Hz, L en Henrios, C en Faradios',
    example: 'L = 10 µH y C = 25.3 pF → f ≈ 10.0 MHz',
  },
  {
    title: 'Pérdida en Espacio Libre (FSPL)',
    equation: 'FSPL(dB) = 32.44 + 20 log10(d_km) + 20 log10(f_MHz)',
    units: 'd en km, f en MHz',
    example: 'En 145 MHz a 50 km → FSPL = 32.44 + 33.98 + 43.23 = 109.65 dB',
  },
];

const ABBREVIATIONS: Array<{ abbr: string; full: string; meaning: string }> = [
  { abbr: '73', full: 'Best regards', meaning: 'Saludos cordiales entre radioaficionados' },
  { abbr: '88', full: 'Love and kisses', meaning: 'Abrazos y besos (uso afectivo/familiar)' },
  { abbr: '72', full: 'QRP best regards', meaning: 'Saludos cordiales de baja potencia QRP' },
  { abbr: 'CQ', full: 'Seek you', meaning: 'Llamada general a cualquier estación que escuche' },
  { abbr: 'DE', full: 'From / De', meaning: 'Identifica a la estación que transmite (CQ DE HP1CRM)' },
  { abbr: 'DX', full: 'Distance', meaning: 'Comunicación a larga distancia o país extranjero' },
  { abbr: 'RST', full: 'Readability Strength Tone', meaning: 'Reporte de legibilidad (1-5), señal (1-9) y tono CW (1-9)' },
  { abbr: 'OM / YL / XYL', full: 'Old Man / Young Lady / Ex-YL', meaning: 'Operador varón / operadora / esposa del operador' },
  { abbr: 'FB', full: 'Fine Business', meaning: 'Excelente, muy bien, conforme' },
  { abbr: 'TNX / TU', full: 'Thanks / Thank You', meaning: 'Muchas gracias' },
  { abbr: 'PSE', full: 'Please', meaning: 'Por favor' },
  { abbr: 'UR', full: 'Your / You are', meaning: 'Tu / Tú estás' },
  { abbr: 'WX', full: 'Weather', meaning: 'Condiciones meteorológicas locales' },
  { abbr: 'RIG / ANT', full: 'Transceiver / Antenna', meaning: 'Equipo transceptor / Antena utilizada' },
  { abbr: 'AGN', full: 'Again', meaning: 'Repite de nuevo por favor' },
  { abbr: 'CFM', full: 'Confirm', meaning: 'Confirmo / Confirmado' },
  { abbr: 'ES', full: 'And', meaning: 'Conjunción "y" en telegrafía CW' },
  { abbr: 'HI', full: 'Laughter', meaning: 'Risa amistosa en CW' },
  { abbr: 'HW?', full: 'How copy?', meaning: '¿Cómo me recibes?' },
  { abbr: 'CUL', full: 'See you later', meaning: 'Hasta luego' },
  { abbr: 'SRI', full: 'Sorry', meaning: 'Lo siento' },
  { abbr: 'VY', full: 'Very', meaning: 'Muy (ej. VY 73 = muy cordiales saludos)' },
];

const GLOSSARY: Array<{ term: string; definition: string }> = [
  { term: 'Azimut (Short Path / Long Path)', definition: 'Ángulo geográfico respecto al norte verdadero para orientar una antena direccional por el camino más corto (SP) o el opuesto alrededor del mundo (LP).' },
  { term: 'Balun', definition: 'Transformador de impedancia y simetría (Balanced to Unbalanced) que acopla una línea coaxial desbalanceada con una antena simétrica como un dipolo.' },
  { term: 'Capa F2', definition: 'Región más alta de la ionosfera (250–400 km) responsable de la mayoría de los rebotes DX intercontinentales en HF.' },
  { term: 'Esporádica E (Es)', definition: 'Nubes ionizadas densas a ~100 km de altura que permiten contactos de 500 a 2,200 km en 10m, 6m y ocasionalmente 2m.' },
  { term: 'FT8 / FT4', definition: 'Modos digitales de señal débil creados por Joe Taylor (K1JT) sincronizados por reloj UTC capaces de decodificar señales muy por debajo del ruido audible.' },
  { term: 'Índice Kp', definition: 'Escala geomagnética de 0 a 9 que mide perturbaciones en el campo magnético terrestre; valores ≤ 2 indican condiciones tranquilas favorables para HF.' },
  { term: 'Línea Gris (Greyline)', definition: 'Franja de amanecer y atardecer alrededor de la Tierra donde la absorción ionosférica D disminuye, facilitando trayectos DX de baja frecuencia (40m–160m).' },
  { term: 'Localizador Maidenhead (Grid)', definition: 'Sistema alfanumérico de cuadrículas mundiales (ej. EJ08fx) usado en radioafición para calcular distancias y azimuts sin enviar coordenadas extensas.' },
  { term: 'MUF (Frecuencia Máxima Utilizable)', definition: 'Frecuencia más alta que la ionosfera puede refractar entre dos puntos dados en un momento determinado.' },
  { term: 'ROE / SWR', definition: 'Relación de Ondas Estacionarias entre la línea de transmisión y la antena; 1.0:1 es adaptación perfecta y por debajo de 1.5:1 se considera óptima.' },
  { term: 'SFI (Solar Flux Index)', definition: 'Flujo de radio solar en 10.7 cm (2800 MHz); valores por encima de 120 favorecen aperturas consistentes en 15m, 12m y 10m.' },
  { term: 'Simplex / Repetidor', definition: 'En Simplex ambas estaciones transmiten y reciben en la misma frecuencia; un Repetidor recibe en una frecuencia y retransmite simultáneamente en otra con desplazamiento (offset).' },
];

export const ResourcesHub: React.FC<ResourcesHubProps> = ({ activeTab }) => {
  const [search, setSearch] = useState('');

  // Morse Audio State
  const [morseInput, setMorseInput] = useState('CQ CQ DE HP1CRM K');
  const [wpm, setWpm] = useState(18);
  const [toneHz, setToneHz] = useState(700);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stopFlagRef = useRef<boolean>(false);

  const q = search.trim().toLowerCase();

  const filteredQCodes = useMemo(
    () =>
      Q_CODES.filter(
        (item) =>
          !q ||
          item.code.toLowerCase().includes(q) ||
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredBandplan = useMemo(
    () =>
      BANDPLAN_ROWS.filter(
        (b) =>
          !q ||
          b.band.toLowerCase().includes(q) ||
          b.notes.toLowerCase().includes(q) ||
          b.digital.toLowerCase().includes(q) ||
          b.phone.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredAbbrs = useMemo(
    () =>
      ABBREVIATIONS.filter(
        (a) =>
          !q ||
          a.abbr.toLowerCase().includes(q) ||
          a.full.toLowerCase().includes(q) ||
          a.meaning.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredGlossary = useMemo(
    () =>
      GLOSSARY.filter(
        (g) => !q || g.term.toLowerCase().includes(q) || g.definition.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredFormulas = useMemo(
    () =>
      FORMULAS.filter(
        (f) =>
          !q ||
          f.title.toLowerCase().includes(q) ||
          f.equation.toLowerCase().includes(q) ||
          f.example.toLowerCase().includes(q)
      ),
    [q]
  );

  const stopMorseAudio = () => {
    stopFlagRef.current = true;
    setIsPlaying(false);
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const playMorseText = async (textToPlay: string) => {
    stopMorseAudio();
    const clean = textToPlay.toUpperCase().trim();
    if (!clean) return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    stopFlagRef.current = false;
    setIsPlaying(true);

    const dotSec = 1.2 / wpm;
    let time = ctx.currentTime + 0.05;

    const scheduleTone = (duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(toneHz, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.25, time + 0.005);
      gain.gain.setValueAtTime(0.25, time + Math.max(0.006, duration - 0.005));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + duration + 0.002);
      time += duration;
    };

    const chars = clean.split('');
    chars.forEach((ch, idx) => {
      if (ch === ' ') {
        time += dotSec * 4;
        return;
      }
      const code = MORSE_MAP[ch];
      if (!code) return;
      code.split('').forEach((sym, sIdx) => {
        scheduleTone(sym === '.' ? dotSec : dotSec * 3);
        if (sIdx < code.length - 1) time += dotSec;
      });
      if (idx < chars.length - 1 && chars[idx + 1] !== ' ') {
        time += dotSec * 3;
      }
    });

    const totalMs = Math.max(100, (time - ctx.currentTime) * 1000 + 80);
    window.setTimeout(() => {
      if (!stopFlagRef.current) {
        setIsPlaying(false);
        ctx.close().catch(() => {});
        if (audioCtxRef.current === ctx) audioCtxRef.current = null;
      }
    }, totalMs);
  };

  const translatedMorse = useMemo(
    () =>
      morseInput
        .toUpperCase()
        .split('')
        .map((c) => (c === ' ' ? '/' : MORSE_MAP[c] || ''))
        .filter(Boolean)
        .join(' '),
    [morseInput]
  );

  return (
    <div className="space-y-4">
      {/* Header & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            Recursos de Consulta
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Código Q, plan de bandas IARU, entrenador CW, fórmulas RF, abreviaciones y glosario.
          </p>
        </div>

        {activeTab !== 'morse' && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar en esta sección..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111622] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        )}
      </div>

      {/* 1. Q CODE */}
      {activeTab === 'qcode' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden">
          <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800 max-h-[560px] overflow-y-auto">
            {filteredQCodes.map((row) => (
              <div key={row.code} className="p-3.5 space-y-1">
                <div className="font-mono text-sm font-bold text-amber-700 dark:text-amber-400">{row.code}</div>
                <div className="text-xs font-medium text-slate-800 dark:text-slate-200">¿ {row.question}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">→ {row.answer}</div>
              </div>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0D111A]">
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                  <th className="py-2.5 px-4 w-24">Código</th>
                  <th className="py-2.5 px-4">Como pregunta (Q…?)</th>
                  <th className="py-2.5 px-4">Como respuesta o aviso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredQCodes.map((row) => (
                  <tr key={row.code} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-4 font-mono font-bold text-amber-700 dark:text-amber-400">
                      {row.code}
                    </td>
                    <td className="py-2 px-4 text-slate-800 dark:text-slate-200">{row.question}</td>
                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{row.answer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 2. BANDPLAN */}
      {activeTab === 'bandplan' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden">
          <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800 max-h-[560px] overflow-y-auto">
            {filteredBandplan.map((b) => (
              <div key={b.band} className="p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-400">{b.band}</span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">R2: {b.r2} MHz</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  <div>
                    <span className="block text-slate-400 font-sans">CW</span>
                    {b.cw}
                  </div>
                  <div>
                    <span className="block text-slate-400 font-sans">Digital</span>
                    {b.digital}
                  </div>
                  <div>
                    <span className="block text-slate-400 font-sans">Fonía</span>
                    {b.phone}
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  R1 {b.r1} · R3 {b.r3} — {b.notes}
                </div>
              </div>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0D111A]">
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                  <th className="py-2.5 px-4">Banda</th>
                  <th className="py-2.5 px-4">Región 1 (MHz)</th>
                  <th className="py-2.5 px-4">Región 2 (MHz)</th>
                  <th className="py-2.5 px-4">Región 3 (MHz)</th>
                  <th className="py-2.5 px-4">CW</th>
                  <th className="py-2.5 px-4">Digital</th>
                  <th className="py-2.5 px-4">Fonía</th>
                  <th className="py-2.5 px-4">Observaciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {filteredBandplan.map((b) => (
                  <tr key={b.band} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-4 font-bold text-amber-700 dark:text-amber-400">{b.band}</td>
                    <td className="py-2 px-4 text-slate-700 dark:text-slate-300">{b.r1}</td>
                    <td className="py-2 px-4 text-slate-700 dark:text-slate-300">{b.r2}</td>
                    <td className="py-2 px-4 text-slate-700 dark:text-slate-300">{b.r3}</td>
                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{b.cw}</td>
                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{b.digital}</td>
                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{b.phone}</td>
                    <td className="py-2 px-4 font-sans text-slate-700 dark:text-slate-300">{b.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 3. MORSE CODE + INTERACTIVE AUDIO KEYER */}
      {activeTab === 'morse' && (
        <div className="space-y-4">
          <CollapsibleSection
            title="Sintetizador y Práctica de Audio CW"
            summary={`${wpm} WPM · ${toneHz} Hz`}
            defaultOpen={true}
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Velocidad:</span>
                  <input
                    type="range"
                    min={10}
                    max={30}
                    value={wpm}
                    onChange={(e) => setWpm(Number(e.target.value))}
                    className="w-24 accent-amber-600"
                  />
                  <span className="font-mono font-semibold tabular-nums">{wpm} WPM</span>
                </label>
                <label className="flex items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Tono:</span>
                  <input
                    type="range"
                    min={500}
                    max={900}
                    step={25}
                    value={toneHz}
                    onChange={(e) => setToneHz(Number(e.target.value))}
                    className="w-24 accent-amber-600"
                  />
                  <span className="font-mono font-semibold tabular-nums">{toneHz} Hz</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <input
                  type="text"
                  value={morseInput}
                  onChange={(e) => setMorseInput(e.target.value.toUpperCase())}
                  placeholder="Escribe un texto o indicativo para escuchar en CW..."
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E14] font-mono text-sm font-semibold uppercase text-slate-900 dark:text-white"
                />
                {isPlaying ? (
                  <button
                    type="button"
                    onClick={stopMorseAudio}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white whitespace-nowrap shrink-0"
                  >
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Detener CW</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void playMorseText(morseInput)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reproducir CW</span>
                  </button>
                )}
              </div>

              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] font-mono text-sm tracking-widest text-amber-700 dark:text-amber-400 break-words">
                {translatedMorse || '—'}
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Alfabeto Internacional, Números y Prosigns (clic para escuchar)"
            summary="26 letras · 10 dígitos · 5 prosigns"
            autoCollapseMobile={true}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
                {Object.entries(MORSE_MAP).map(([char, code]) => (
                  <button
                    key={char}
                    type="button"
                    onClick={() => void playMorseText(char)}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] hover:border-amber-500 text-center transition-colors"
                  >
                    <div className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">{char}</div>
                    <div className="font-mono text-[11px] text-amber-700 dark:text-amber-400">{code}</div>
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Prosigns Operativos (Señales de Procedimiento)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {MORSE_PROSIGNS.map((p) => (
                    <button
                      key={p.sign}
                      type="button"
                      onClick={() => void playMorseText(p.sign)}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] hover:border-amber-500 text-left transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">{p.sign}</span>
                        <span className="font-mono text-xs text-amber-700 dark:text-amber-400">{p.code}</span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{p.meaning}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </CollapsibleSection>
        </div>
      )}

      {/* 4. FORMULAS */}
      {activeTab === 'formulas' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredFormulas.map((f) => (
            <article
              key={f.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-4 space-y-2"
            >
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">{f.title}</h2>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] font-mono text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-400">
                {f.equation}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{f.units}</p>
              <p className="text-xs font-mono text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-800">
                Ej: {f.example}
              </p>
            </article>
          ))}
        </section>
      )}

      {/* 5. ABBREVIATIONS */}
      {activeTab === 'abbreviations' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden">
          <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800 max-h-[560px] overflow-y-auto">
            {filteredAbbrs.map((a) => (
              <div key={a.abbr} className="p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-400">{a.abbr}</span>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{a.full}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{a.meaning}</p>
              </div>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0D111A]">
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                  <th className="py-2.5 px-4 w-32">Abreviación</th>
                  <th className="py-2.5 px-4 w-56">Origen / Inglés</th>
                  <th className="py-2.5 px-4">Significado en Operación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredAbbrs.map((a) => (
                  <tr key={a.abbr} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-4 font-mono font-bold text-amber-700 dark:text-amber-400">
                      {a.abbr}
                    </td>
                    <td className="py-2 px-4 font-medium text-slate-800 dark:text-slate-200">{a.full}</td>
                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{a.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 6. GLOSSARY */}
      {activeTab === 'glossary' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredGlossary.map((g) => (
            <article
              key={g.term}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-4"
            >
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">{g.term}</h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                {g.definition}
              </p>
            </article>
          ))}
        </section>
      )}
    </div>
  );
};
