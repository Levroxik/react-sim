import React, { useMemo } from 'react';
import type { TelemetryPoint } from '../../types';

interface Props {
  telemetry: TelemetryPoint[];
  sectorDeltas?: [number, number, number]; // ms vs reference
  cursorIdx?: number;
}

export default function TrackMap({ telemetry, sectorDeltas = [-120, 80, -40], cursorIdx }: Props) {
  const { points, viewBox, sectorBoundaries } = useMemo(() => {
    if (telemetry.length < 2) {
      return { points: [] as { x: number; y: number; idx: number }[], viewBox: '0 0 100 100', sectorBoundaries: [0.33, 0.67] };
    }
    const step = Math.max(1, Math.floor(telemetry.length / 400));
    const pts = telemetry.filter((_, i) => i % step === 0).map((p, i) => ({ x: p.pos_x, y: p.pos_z, idx: i * step }));
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const w = maxX - minX || 1;
    const h = maxY - minY || 1;
    const pad = Math.max(w, h) * 0.05;
    return {
      points: pts,
      viewBox: `${minX - pad} ${minY - pad} ${w + pad * 2} ${h + pad * 2}`,
      sectorBoundaries: [0.33, 0.67],
    };
  }, [telemetry]);

  if (points.length < 2) {
    return (
      <div className="bg-telemetry-surface border border-telemetry-border h-48 flex items-center justify-center">
        <span className="font-mono text-[10px] text-telemetry-textTertiary">NO TRACK DATA</span>
      </div>
    );
  }

  const colorForSector = (delta: number) =>
    delta < -50 ? '#4ade80' : delta > 50 ? '#ef4444' : '#fbbf24';

  // Build per-sector polylines
  const n = points.length;
  const b1 = Math.floor(n * sectorBoundaries[0]);
  const b2 = Math.floor(n * sectorBoundaries[1]);
  const seg1 = points.slice(0, b1 + 1).map((p) => `${p.x},${p.y}`).join(' ');
  const seg2 = points.slice(b1, b2 + 1).map((p) => `${p.x},${p.y}`).join(' ');
  const seg3 = points.slice(b2).map((p) => `${p.x},${p.y}`).join(' ');

  const cursor = cursorIdx !== undefined
    ? points.reduce((closest, p) => (Math.abs(p.idx - cursorIdx) < Math.abs(closest.idx - cursorIdx) ? p : closest), points[0])
    : null;

  return (
    <div className="bg-telemetry-surface border border-telemetry-border">
      <div className="px-3 py-1 border-b border-telemetry-border flex items-center justify-between">
        <span className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">TRACK MAP</span>
        <div className="flex gap-3 font-mono text-[9px]">
          {sectorDeltas.map((d, i) => (
            <span key={i} style={{ color: colorForSector(d) }}>
              S{i + 1} {d >= 0 ? '+' : ''}{(d / 1000).toFixed(2)}
            </span>
          ))}
        </div>
      </div>
      <div className="p-3">
        <svg viewBox={viewBox} className="w-full h-48" preserveAspectRatio="xMidYMid meet">
          {/* Subtle background outline */}
          <polyline points={[...points, points[0]].map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#1f1f1f" strokeWidth={Math.max(1, parseFloat(viewBox.split(' ')[2]) * 0.012)} />
          <polyline points={seg1} fill="none" stroke={colorForSector(sectorDeltas[0])} strokeWidth={Math.max(1, parseFloat(viewBox.split(' ')[2]) * 0.006)} strokeLinejoin="round" />
          <polyline points={seg2} fill="none" stroke={colorForSector(sectorDeltas[1])} strokeWidth={Math.max(1, parseFloat(viewBox.split(' ')[2]) * 0.006)} strokeLinejoin="round" />
          <polyline points={seg3} fill="none" stroke={colorForSector(sectorDeltas[2])} strokeWidth={Math.max(1, parseFloat(viewBox.split(' ')[2]) * 0.006)} strokeLinejoin="round" />
          {/* Start/finish marker */}
          <circle cx={points[0].x} cy={points[0].y} r={Math.max(0.5, parseFloat(viewBox.split(' ')[2]) * 0.01)} fill="#00e5ff" />
          {/* Cursor */}
          {cursor && (
            <circle cx={cursor.x} cy={cursor.y} r={Math.max(0.7, parseFloat(viewBox.split(' ')[2]) * 0.014)} fill="#eeeeee" stroke="#00e5ff" strokeWidth={Math.max(0.3, parseFloat(viewBox.split(' ')[2]) * 0.003)} />
          )}
        </svg>
      </div>
    </div>
  );
}
