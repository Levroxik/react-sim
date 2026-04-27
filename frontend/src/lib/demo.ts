/**
 * Demo mode — self-contained mock data for offline presentation.
 * Toggle with REACT_APP_DEMO=1 in .env, otherwise force-enabled here.
 */

import type { Lap, TelemetryPoint, NormalisedPoint, TelemetryFrame, LapCompleteEvent } from '../types';

export const IS_DEMO = (process.env.REACT_APP_DEMO ?? '1') === '1';

// ─── Tiny pub/sub store for live state (sessionActive, lapEvents) ────────────
type Listener = () => void;
class Store<T> {
  private state: T;
  private listeners = new Set<Listener>();
  constructor(initial: T) { this.state = initial; }
  get = () => this.state;
  set = (next: T) => { this.state = next; this.listeners.forEach((l) => l()); };
  subscribe = (l: Listener) => { this.listeners.add(l); return () => this.listeners.delete(l); };
}

export const sessionActiveStore = new Store(false);
export const lapEventsStore = new Store<LapCompleteEvent[]>([]);

// ─── Synthetic lap & telemetry data ──────────────────────────────────────────

const TRACKS = ['spa_francorchamps', 'monza', 'nurburgring_gp', 'silverstone'];
const CARS = ['ferrari_488_gt3', 'porsche_911_gt3_r', 'mercedes_amg_gt3', 'bmw_m4_gt3'];

function pad2(n: number) { return String(n).padStart(2, '0'); }
function isoDateAt(daysAgo: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

interface DemoSessionSeed {
  sessionId: number;
  car: string;
  track: string;
  daysAgo: number;
  hour: number;
  baseLapMs: number; // best lap target (ms)
  count: number;
}

const SESSION_SEEDS: DemoSessionSeed[] = [
  { sessionId: 101, car: CARS[0], track: TRACKS[0], daysAgo: 0,  hour: 19, baseLapMs: 137_420, count: 6 },
  { sessionId: 102, car: CARS[1], track: TRACKS[1], daysAgo: 1,  hour: 20, baseLapMs: 105_880, count: 5 },
  { sessionId: 103, car: CARS[0], track: TRACKS[2], daysAgo: 3,  hour: 18, baseLapMs: 113_240, count: 4 },
  { sessionId: 104, car: CARS[2], track: TRACKS[0], daysAgo: 5,  hour: 21, baseLapMs: 138_910, count: 3 },
  { sessionId: 105, car: CARS[3], track: TRACKS[3], daysAgo: 8,  hour: 17, baseLapMs: 89_520,  count: 5 },
  { sessionId: 106, car: CARS[1], track: TRACKS[0], daysAgo: 12, hour: 19, baseLapMs: 138_050, count: 4 },
];

let lapIdCounter = 1;

function buildLap(sessionId: number, car: string, track: string, dateIso: string, lapNumber: number, lapMs: number, isBest: boolean, isValid: boolean): Lap {
  return {
    id: lapIdCounter++,
    session_id: sessionId,
    lap_number: lapNumber,
    lap_time_ms: lapMs,
    is_valid: isValid ? 1 : 0,
    is_best: isBest ? 1 : 0,
    car,
    track,
    date: dateIso,
  };
}

const ALL_LAPS: Lap[] = (() => {
  const out: Lap[] = [];
  for (const s of SESSION_SEEDS) {
    let bestId = -1;
    let bestMs = Infinity;
    const rows: Lap[] = [];
    for (let i = 0; i < s.count; i++) {
      const valid = i !== 1 || s.count <= 2; // mark second lap invalid sometimes
      const wobble = (Math.sin(i * 1.3 + s.sessionId) * 1500) | 0;
      const drift = i * 220;
      const ms = s.baseLapMs + drift + wobble + (i === 0 ? 4500 : 0); // first lap slower (out lap)
      const dateIso = isoDateAt(s.daysAgo, s.hour, i * 3);
      const lap = buildLap(s.sessionId, s.car, s.track, dateIso, i + 1, valid ? ms : ms + 8000, false, valid);
      if (valid && ms < bestMs) { bestMs = ms; bestId = lap.id; }
      rows.push(lap);
    }
    for (const r of rows) if (r.id === bestId) r.is_best = 1;
    out.push(...rows);
  }
  return out;
})();

export function getDemoLaps(car?: string, track?: string): Lap[] {
  return ALL_LAPS
    .filter((l) => (!car || l.car === car) && (!track || l.track === track))
    .slice()
    .sort((a, b) => (a.lap_time_ms ?? Infinity) - (b.lap_time_ms ?? Infinity));
}

export function getDemoLap(lapId: number): Lap | undefined {
  return ALL_LAPS.find((l) => l.id === lapId);
}

export function getDemoBestLapForComboId(car: string, track: string): number | undefined {
  const candidates = ALL_LAPS.filter((l) => l.car === car && l.track === track && l.is_valid && l.lap_time_ms !== null);
  if (!candidates.length) return undefined;
  return candidates.reduce((best, l) => (l.lap_time_ms! < best.lap_time_ms! ? l : best)).id;
}

// ─── Synthetic telemetry generator ───────────────────────────────────────────

const POINTS_PER_LAP = 1200;

function trackShape(track: string): { x: (t: number) => number; y: (t: number) => number; speedCurve: (t: number) => number } {
  // Different tracks → different SVG-ish closed loops + speed profile
  const seed = track.length;
  return {
    x: (t) => Math.sin(t * 2 * Math.PI) * 200 + Math.sin(t * 6 * Math.PI + seed) * 40,
    y: (t) => Math.cos(t * 2 * Math.PI) * 130 + Math.cos(t * 4 * Math.PI + seed) * 60,
    speedCurve: (t) => {
      // Speed profile: alternating straights and corners
      const corners = Math.sin(t * 2 * Math.PI * 5 + seed) * 0.4 + 0.6;
      const longStraight = t > 0.85 || t < 0.05 ? 1 : 0;
      return 90 + corners * 130 + longStraight * 70; // 90..290 km/h ish
    },
  };
}

export function buildDemoTelemetry(lapId: number): TelemetryPoint[] {
  const lap = getDemoLap(lapId);
  if (!lap) return [];
  const shape = trackShape(lap.track);
  const baseLap = lap.lap_time_ms ?? 120_000;
  const out: TelemetryPoint[] = [];
  for (let i = 0; i < POINTS_PER_LAP; i++) {
    const t = i / (POINTS_PER_LAP - 1);
    const speed = shape.speedCurve(t) * (1 - (lap.lap_time_ms === null ? 0.1 : (lap.lap_time_ms - baseLap) / (baseLap * 50)));
    const isBraking = (Math.sin(t * 2 * Math.PI * 5) < -0.3) ? 1 : 0;
    const throttle = isBraking ? 0 : Math.max(0.2, Math.sin(t * 2 * Math.PI * 5) * 0.5 + 0.6);
    const brake = isBraking ? Math.min(1, -Math.sin(t * 2 * Math.PI * 5) * 1.2) : 0;
    const gear = Math.max(2, Math.min(7, Math.round(2 + speed / 50)));
    const rpm = Math.min(8800, 3500 + speed * 18 + (1 - throttle) * -1500);
    out.push({
      timestamp_ms: Math.round(t * baseLap),
      throttle: Math.max(0, Math.min(1, throttle)),
      brake: Math.max(0, Math.min(1, brake)),
      clutch: 0,
      steering_norm: Math.sin(t * 2 * Math.PI * 5) * 0.5,
      steering_deg: Math.sin(t * 2 * Math.PI * 5) * 90,
      speed_kmh: speed,
      gear,
      rpm,
      pos_x: shape.x(t),
      pos_y: 0,
      pos_z: shape.y(t),
      g_lat: Math.sin(t * 2 * Math.PI * 5) * 1.4,
      g_lon: -brake * 1.6 + (throttle - 0.3) * 0.8,
      tyre_slip_fl: Math.abs(Math.sin(t * 13)) * 0.3,
      tyre_slip_fr: Math.abs(Math.sin(t * 13 + 1)) * 0.3,
      tyre_slip_rl: Math.abs(Math.sin(t * 13 + 2)) * 0.3,
      tyre_slip_rr: Math.abs(Math.sin(t * 13 + 3)) * 0.3,
    });
  }
  return out;
}

export function buildDemoNormalised(lapId: number): NormalisedPoint[] {
  return buildDemoTelemetry(lapId).map((p, i, arr) => ({
    distance_pct: (i / (arr.length - 1)) * 100,
    throttle: p.throttle,
    brake: p.brake,
    clutch: p.clutch,
    steering_norm: p.steering_norm,
    steering_deg: p.steering_deg,
    speed_kmh: p.speed_kmh,
    gear: p.gear,
    rpm: p.rpm,
    g_lat: p.g_lat,
    g_lon: p.g_lon,
    tyre_slip_fl: p.tyre_slip_fl,
    tyre_slip_fr: p.tyre_slip_fr,
    tyre_slip_rl: p.tyre_slip_rl,
    tyre_slip_rr: p.tyre_slip_rr,
  }));
}

// ─── Live telemetry simulator ────────────────────────────────────────────────

let liveTimer: ReturnType<typeof setInterval> | null = null;
let liveLapStart = 0;
let liveLapNumber = 1;
const liveCallbacks = new Set<(f: TelemetryFrame) => void>();

export function onDemoFrame(cb: (f: TelemetryFrame) => void) {
  liveCallbacks.add(cb);
  return () => liveCallbacks.delete(cb);
}

function startLiveSim() {
  if (liveTimer) return;
  liveLapStart = performance.now();
  const shape = trackShape('demo');
  liveTimer = setInterval(() => {
    if (!sessionActiveStore.get()) return;
    const elapsed = performance.now() - liveLapStart;
    const lapDur = 92_000;
    const t = (elapsed % lapDur) / lapDur;
    const speed = shape.speedCurve(t);
    const isBraking = Math.sin(t * 2 * Math.PI * 5) < -0.3;
    const throttle = isBraking ? 0 : Math.max(0.2, Math.sin(t * 2 * Math.PI * 5) * 0.5 + 0.6);
    const brake = isBraking ? Math.min(1, -Math.sin(t * 2 * Math.PI * 5) * 1.2) : 0;
    const gear = Math.max(2, Math.min(7, Math.round(2 + speed / 50)));
    const rpm = Math.min(8800, 3500 + speed * 18);
    const frame: TelemetryFrame = {
      timestamp_ms: Math.round(elapsed),
      throttle, brake, clutch: 0,
      steering_deg: Math.sin(t * 2 * Math.PI * 5) * 90,
      speed_kmh: speed,
      gear, rpm,
      g_lat: Math.sin(t * 2 * Math.PI * 5) * 1.4,
      g_lon: -brake * 1.6 + (throttle - 0.3) * 0.8,
    };
    liveCallbacks.forEach((cb) => cb(frame));

    // Emit lap complete every lapDur
    if (elapsed > lapDur) {
      const lapMs = lapDur + ((Math.random() - 0.5) * 2000) | 0;
      const evt: LapCompleteEvent = {
        id: 9000 + liveLapNumber,
        lap_number: liveLapNumber,
        lap_time_ms: lapMs,
        is_valid: true,
        is_best: liveLapNumber === 3,
      };
      lapEventsStore.set([evt, ...lapEventsStore.get()].slice(0, 30));
      liveLapNumber += 1;
      liveLapStart = performance.now();
    }
  }, 50); // 20Hz
}

function stopLiveSim() {
  if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
}

sessionActiveStore.subscribe(() => {
  if (sessionActiveStore.get()) startLiveSim();
  else stopLiveSim();
});
