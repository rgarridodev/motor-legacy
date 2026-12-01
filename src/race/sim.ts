// Física simples de arrancada: potência pela curva do motor, limite de tração, arrasto e trocas de marcha.
import { create } from 'zustand';

export const GEARS = [3.2, 2.05, 1.45, 1.08, 0.84];
export const FINAL = 3.7;
export const WHEEL_R = 0.31;
export const REDLINE = 6800;
export const IDLE = 900;
export const DIST = 402;
/** Faixa de giro para a largada perfeita. */
export const LAUNCH_MIN = 3800;
export const LAUNCH_MAX = 5200;
/** Fração do giro máximo a partir da qual a troca é perfeita. */
export const SHIFT_PERFECT = 0.88;

export interface Racer {
  cv: number;
  peso: number;
  aderencia: number;
  x: number;
  v: number;
  gear: number;
  rpm: number;
  shiftT: number;
  powerMod: number;
  tracMod: number;
  modT: number;
  finished: number | null;
  topSpeed: number;
  onLimiter: number;
}

export const makeRacer = (cv: number, peso: number, aderencia: number): Racer => ({
  cv, peso, aderencia, x: 0, v: 0, gear: 0, rpm: IDLE, shiftT: 0, powerMod: 1, tracMod: 1, modT: 0,
  finished: null, topSpeed: 0, onLimiter: 0,
});

const curve = (x: number) => Math.max(0.3, 1 - 1.5 * (x - 0.82) ** 2);
export const wheelRpm = (v: number, gear: number) => (v / (2 * Math.PI * WHEEL_R)) * 60 * GEARS[gear] * FINAL;

export function stepRacer(r: Racer, dt: number, t: number) {
  if (r.finished !== null) {
    r.v = Math.max(0, r.v - 6 * dt);
    r.x += r.v * dt;
    return;
  }
  if (r.modT > 0) {
    r.modT -= dt;
    if (r.modT <= 0) { r.powerMod = 1; r.tracMod = 1; }
  }
  // embreagem patinando na saída segura o giro em cima
  let rpm = wheelRpm(r.v, r.gear);
  if (r.gear === 0 && r.v < 7) rpm = Math.max(rpm, 3200 * r.powerMod);
  rpm = Math.max(rpm, IDLE);

  let force = 0;
  if (r.shiftT > 0) {
    r.shiftT -= dt;
  } else if (rpm >= REDLINE) {
    rpm = REDLINE;
    r.onLimiter += dt;
  } else {
    r.onLimiter = 0;
    const power = r.cv * 735.5 * curve(rpm / REDLINE) * 0.85 * r.powerMod;
    const fPower = power / Math.max(r.v, 1.5);
    const fTraction = r.aderencia * r.peso * 9.81 * 0.55 * r.tracMod;
    force = Math.min(fPower, fTraction);
  }
  const drag = 0.46 * r.v * r.v + 0.015 * r.peso * 9.81;
  const a = (force - drag) / r.peso;
  r.v = Math.max(0, r.v + a * dt);
  r.x += r.v * dt;
  r.rpm = rpm;
  r.topSpeed = Math.max(r.topSpeed, r.v);
  if (r.x >= DIST) r.finished = t;
}

export type ShiftResult = 'perfeita' | 'boa' | 'cedo';

export function shift(r: Racer): ShiftResult | null {
  if (r.gear >= GEARS.length - 1 || r.shiftT > 0 || r.finished !== null) return null;
  const frac = r.rpm / REDLINE;
  const q: ShiftResult = frac >= SHIFT_PERFECT ? 'perfeita' : frac >= 0.74 ? 'boa' : 'cedo';
  r.gear += 1;
  r.shiftT = q === 'perfeita' ? 0.14 : q === 'boa' ? 0.3 : 0.45;
  return q;
}

export type LaunchResult = 'perfeita' | 'afogou' | 'patinou';

export function launch(r: Racer, rpm: number): LaunchResult {
  if (rpm < LAUNCH_MIN) {
    r.powerMod = 0.5; r.modT = 0.9;
    return 'afogou';
  }
  if (rpm > LAUNCH_MAX) {
    r.tracMod = 0.55; r.modT = 1.2;
    return 'patinou';
  }
  r.tracMod = 1.08; r.modT = 1.0;
  return 'perfeita';
}

// ------------------------------------------------------------ Estado exibido no painel

export type Phase = 'pre' | 'countdown' | 'racing' | 'done';

interface RaceHudState {
  phase: Phase;
  lights: number; // 0 a 3 amarelas, 4 = verde
  rpm: number;
  gear: number;
  kmh: number;
  playerX: number;
  aiX: number;
  msg: { text: string; kind: 'good' | 'bad' | 'info'; id: number } | null;
  result: { venceu: boolean; tempo: number; tempoAi: number; topKmh: number } | null;
  hold: boolean;
  shiftQueued: boolean;
}

export const useRace = create<RaceHudState>(() => ({
  phase: 'pre', lights: 0, rpm: IDLE, gear: 0, kmh: 0, playerX: 0, aiX: 0, msg: null, result: null,
  hold: false, shiftQueued: false,
}));

let msgId = 0;
export const raceMsg = (text: string, kind: 'good' | 'bad' | 'info') => useRace.setState({ msg: { text, kind, id: ++msgId } });

// Depuração no console (só em desenvolvimento): window.race.getState()
if (import.meta.env?.DEV) (window as unknown as { race: typeof useRace }).race = useRace;
