/**
 * Normalise a lap's telemetry to 500 evenly-spaced points
 * based on cumulative distance, so laps can be overlaid in charts.
 */

const NUM_POINTS = 500;

const INTERP_FIELDS = [
  'throttle', 'brake', 'clutch', 'steering_norm', 'steering_deg',
  'speed_kmh', 'rpm', 'g_lat', 'g_lon',
  'tyre_slip_fl', 'tyre_slip_fr', 'tyre_slip_rl', 'tyre_slip_rr',
];

function normaliseLap(rows) {
  const n = rows.length;
  if (n < 2) return [];

  // Step 1: Cumulative distance from pos_x/y/z
  const dist = new Float64Array(n);
  dist[0] = 0;
  for (let i = 1; i < n; i++) {
    const dx = rows[i].pos_x - rows[i - 1].pos_x;
    const dy = rows[i].pos_y - rows[i - 1].pos_y;
    const dz = rows[i].pos_z - rows[i - 1].pos_z;
    dist[i] = dist[i - 1] + Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  const totalDist = dist[n - 1];
  if (totalDist === 0) return [];

  // Step 2: Normalize to 0..1
  for (let i = 0; i < n; i++) {
    dist[i] /= totalDist;
  }

  // Step 3: Resample to NUM_POINTS evenly-spaced points
  const output = new Array(NUM_POINTS);
  let j = 0; // current index in source data

  for (let p = 0; p < NUM_POINTS; p++) {
    const target = p / (NUM_POINTS - 1); // 0.0 to 1.0

    // Advance j so dist[j] <= target < dist[j+1]
    while (j < n - 2 && dist[j + 1] < target) {
      j++;
    }

    const d0 = dist[j];
    const d1 = dist[j + 1] || dist[j];
    const span = d1 - d0;
    const t = span > 0 ? (target - d0) / span : 0;

    const point = { distance_pct: target * 100 };

    // Linear interpolation for numeric fields
    for (const field of INTERP_FIELDS) {
      const v0 = rows[j][field] || 0;
      const v1 = rows[j + 1] ? (rows[j + 1][field] || 0) : v0;
      point[field] = v0 + (v1 - v0) * t;
    }

    // Nearest-neighbor for gear (integer)
    point.gear = t < 0.5 ? rows[j].gear : (rows[j + 1] ? rows[j + 1].gear : rows[j].gear);

    output[p] = point;
  }

  return output;
}

module.exports = { normaliseLap };
