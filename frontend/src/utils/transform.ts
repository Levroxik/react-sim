import type { TelemetryPoint, NormalisedPoint } from '../types';

/**
 * Transform raw telemetry for display:
 * - pedals 0..1 → 0..100 (%)
 * - gear: AC format (0=R, 1=N, 2=1st) → display (-1=R, 0=N, 1=1st)
 */
export function transformTelemetry<T extends TelemetryPoint | NormalisedPoint>(data: T[]): T[] {
  return data.map((d) => ({
    ...d,
    throttle: d.throttle * 100,
    brake: d.brake * 100,
    clutch: d.clutch * 100,
    gear: d.gear - 1, // AC: 0=R,1=N,2=1st → -1=R,0=N,1=1st
  }));
}
