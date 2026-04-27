import type { TelemetryPoint, NormalisedPoint } from '../types';

const NUM_POINTS = 500;

const INTERP_FIELDS: (keyof TelemetryPoint)[] = [
  'throttle', 'brake', 'clutch', 'steering_norm', 'steering_deg',
  'speed_kmh', 'rpm', 'g_lat', 'g_lon',
  'tyre_slip_fl', 'tyre_slip_fr', 'tyre_slip_rl', 'tyre_slip_rr',
];

export function normaliseLap(rows: TelemetryPoint[]): NormalisedPoint[] {
  const n = rows.length;
  if (n < 2) return [];

  const dist = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const dx = rows[i].pos_x - rows[i - 1].pos_x;
    const dy = rows[i].pos_y - rows[i - 1].pos_y;
    const dz = rows[i].pos_z - rows[i - 1].pos_z;
    dist[i] = dist[i - 1] + Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  const total = dist[n - 1];
  if (total === 0) return [];
  for (let i = 0; i < n; i++) dist[i] /= total;

  const output: NormalisedPoint[] = new Array(NUM_POINTS);
  let j = 0;
  for (let p = 0; p < NUM_POINTS; p++) {
    const target = p / (NUM_POINTS - 1);
    while (j < n - 2 && dist[j + 1] < target) j++;
    const d0 = dist[j];
    const d1 = dist[j + 1] ?? dist[j];
    const span = d1 - d0;
    const t = span > 0 ? (target - d0) / span : 0;

    const point: any = { distance_pct: target * 100 };
    for (const f of INTERP_FIELDS) {
      const v0 = (rows[j][f] as number) || 0;
      const v1 = rows[j + 1] ? ((rows[j + 1][f] as number) || 0) : v0;
      point[f] = v0 + (v1 - v0) * t;
    }
    point.gear = t < 0.5 ? rows[j].gear : (rows[j + 1] ? rows[j + 1].gear : rows[j].gear);
    output[p] = point as NormalisedPoint;
  }
  return output;
}
