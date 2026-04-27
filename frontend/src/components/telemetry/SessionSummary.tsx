import React from 'react';
import { formatLapTime } from '../../utils/format';
import type { Lap } from '../../types';

interface Props {
  lap: Lap;
  laps?: Lap[];
  potentialGainMs?: number;
  consistencyPct?: number;
  sectorDeltas?: [number, number, number];
}

interface TyreState {
  inner: number; // °C
  mid: number;
  outer: number;
  psi: number;
  wear: number; // 0..100 %
}

const DEFAULT_TYRES: Record<string, TyreState> = {
  FL: { inner: 92, mid: 88, outer: 84, psi: 27.4, wear: 12 },
  FR: { inner: 95, mid: 91, outer: 87, psi: 27.6, wear: 14 },
  RL: { inner: 88, mid: 85, outer: 82, psi: 26.8, wear: 9 },
  RR: { inner: 90, mid: 87, outer: 84, psi: 26.9, wear: 11 },
};

function tempColor(t: number): string {
  if (t < 70) return '#3b82f6';
  if (t < 85) return '#4ade80';
  if (t < 100) return '#fbbf24';
  return '#ef4444';
}

export default function SessionSummary({
  lap,
  laps = [],
  potentialGainMs = 280,
  consistencyPct = 92,
  sectorDeltas = [-120, 80, -40],
}: Props) {
  const recentLaps = laps.slice(0, 8);
  const overallBest = laps.reduce<number | null>((best, l) => {
    if (l.is_valid && l.lap_time_ms !== null) {
      if (best === null || l.lap_time_ms < best) return l.lap_time_ms;
    }
    return best;
  }, null);

  return (
    <aside className="w-80 border-l border-telemetry-border bg-telemetry-surface flex flex-col overflow-y-auto">
      {/* Potential gain */}
      <div className="p-3 border-b border-telemetry-border">
        <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">POTENTIAL GAIN</div>
        <div className="font-mono text-3xl text-telemetry-green mt-1">−{(potentialGainMs / 1000).toFixed(3)}s</div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <div>
            <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary">CONSISTENCY</div>
            <div className="font-mono text-base text-telemetry-text">{consistencyPct}%</div>
          </div>
          <div>
            <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary">CURRENT</div>
            <div className="font-mono text-base text-telemetry-cyan">{formatLapTime(lap.lap_time_ms)}</div>
          </div>
        </div>
      </div>

      {/* Sector breakdown */}
      <div className="p-3 border-b border-telemetry-border">
        <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase mb-2">SECTOR Δ</div>
        {sectorDeltas.map((d, i) => {
          const max = 500; // ±0.5s scale
          const pct = Math.max(-1, Math.min(1, d / max));
          const widthPct = Math.abs(pct) * 50;
          const color = d < -50 ? '#4ade80' : d > 50 ? '#ef4444' : '#fbbf24';
          return (
            <div key={i} className="flex items-center gap-2 py-1">
              <span className="font-mono text-[10px] text-telemetry-textDim w-6">S{i + 1}</span>
              <div className="flex-1 h-3 bg-telemetry-borderDim relative">
                <div className="absolute top-0 bottom-0 left-1/2 w-px bg-telemetry-border" />
                <div
                  className="absolute top-0 bottom-0"
                  style={{
                    left: pct < 0 ? `${50 - widthPct}%` : '50%',
                    width: `${widthPct}%`,
                    background: color,
                  }}
                />
              </div>
              <span className="font-mono text-[10px] w-14 text-right" style={{ color }}>
                {d >= 0 ? '+' : ''}{(d / 1000).toFixed(3)}
              </span>
            </div>
          );
        })}
      </div>

      {/* Recent laps */}
      <div className="p-3 border-b border-telemetry-border">
        <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase mb-2">RECENT LAPS</div>
        <div className="space-y-px">
          {recentLaps.length === 0 ? (
            <div className="font-mono text-[10px] text-telemetry-textTertiary">No lap data.</div>
          ) : recentLaps.map((l) => {
            const isPb = l.lap_time_ms !== null && overallBest !== null && l.lap_time_ms === overallBest;
            const delta = l.lap_time_ms !== null && overallBest !== null ? l.lap_time_ms - overallBest : 0;
            const isCurrent = l.id === lap.id;
            return (
              <div key={l.id} className={`flex items-center justify-between font-mono text-[10px] py-1 px-1 ${isCurrent ? 'bg-[#0f1517]' : ''}`}>
                <span className="text-telemetry-textDim w-8">L{String(l.lap_number).padStart(2, '0')}</span>
                <span className={isPb ? 'text-telemetry-purple' : 'text-telemetry-text'}>
                  {l.lap_time_ms !== null ? formatLapTime(l.lap_time_ms) : '—'}
                </span>
                <span className={delta === 0 ? 'text-telemetry-purple' : delta < 0 ? 'text-telemetry-green' : 'text-telemetry-red'}>
                  {delta === 0 ? 'PB' : `${delta > 0 ? '+' : ''}${(delta / 1000).toFixed(3)}`}
                </span>
                <span className={l.is_valid ? 'text-telemetry-green' : 'text-telemetry-red'}>
                  {l.is_valid ? '✓' : '✕'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tyres 2x2 */}
      <div className="p-3">
        <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase mb-2">TYRES</div>
        <div className="grid grid-cols-2 gap-2">
          {(['FL', 'FR', 'RL', 'RR'] as const).map((pos) => {
            const t = DEFAULT_TYRES[pos];
            return (
              <div key={pos} className="border border-telemetry-borderDim p-2">
                <div className="flex items-center justify-between font-mono text-[9px] mb-1">
                  <span className="text-telemetry-textDim tracking-[0.15em]">{pos}</span>
                  <span className="text-telemetry-textTertiary">{t.psi.toFixed(1)} PSI</span>
                </div>
                <div className="flex gap-px h-4 mb-1">
                  <div className="flex-1" style={{ background: tempColor(t.inner) }} title={`Inner ${t.inner}°C`} />
                  <div className="flex-1" style={{ background: tempColor(t.mid) }} title={`Mid ${t.mid}°C`} />
                  <div className="flex-1" style={{ background: tempColor(t.outer) }} title={`Outer ${t.outer}°C`} />
                </div>
                <div className="font-mono text-[9px] text-telemetry-textDim flex justify-between">
                  <span>{t.inner}/{t.mid}/{t.outer}°C</span>
                  <span className="text-telemetry-amber">{t.wear}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
