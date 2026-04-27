export interface Car {
  name: string;
  lapCount: number;
}

export interface Track {
  name: string;
  lapCount: number;
}

export interface Lap {
  id: number;
  session_id: number;
  lap_number: number;
  lap_time_ms: number | null;
  is_valid: number;
  is_best: number;
  car: string;
  track: string;
  date: string;
}

export interface TelemetryPoint {
  timestamp_ms: number;
  throttle: number;
  brake: number;
  clutch: number;
  steering_norm: number;
  steering_deg: number;
  speed_kmh: number;
  gear: number;
  rpm: number;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  g_lat: number;
  g_lon: number;
  tyre_slip_fl: number;
  tyre_slip_fr: number;
  tyre_slip_rl: number;
  tyre_slip_rr: number;
}

export interface LapTelemetryResponse {
  lap: Lap;
  telemetry: TelemetryPoint[];
}

export interface NormalisedPoint {
  distance_pct: number;
  throttle: number;
  brake: number;
  clutch: number;
  steering_norm: number;
  steering_deg: number;
  speed_kmh: number;
  gear: number;
  rpm: number;
  g_lat: number;
  g_lon: number;
  tyre_slip_fl: number;
  tyre_slip_fr: number;
  tyre_slip_rl: number;
  tyre_slip_rr: number;
}

export interface CompareLap {
  lapId: number;
  lap_time_ms: number;
  car: string;
  track: string;
  data: NormalisedPoint[];
}

export interface CompareResponse {
  laps: CompareLap[];
}

export interface HealthResponse {
  status: string;
  sessionActive: boolean;
}

export interface SessionResponse {
  sessionId: number;
  car?: string;
  track?: string;
  lapsRecorded?: number;
}

export interface TelemetryFrame {
  timestamp_ms: number;
  throttle: number;
  brake: number;
  clutch: number;
  steering_deg: number;
  speed_kmh: number;
  gear: number;
  rpm: number;
  g_lat: number;
  g_lon: number;
}

export interface LapCompleteEvent {
  id: number;
  lap_number: number;
  lap_time_ms: number;
  is_valid: boolean;
  is_best: boolean;
}
