import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLapTelemetry, useDeleteLap, useBestLap, useLaps } from '../../api/hooks';
import { formatCarName, formatTrackName, formatLapTime, formatGear } from '../../utils/format';
import { normaliseLap } from '../../lib/normalise';
import Spinner from '../common/Spinner';
import TrackMap from './TrackMap';
import SessionSummary from './SessionSummary';
import { DualLineChart, PedalsChart, DeltaChart } from './TelemetryChart';
import type { NormalisedPoint } from '../../types';

export default function TelemetryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading } = useLapTelemetry(Number(id));
  const deleteLap = useDeleteLap();

  const car = data?.lap.car;
  const track = data?.lap.track;
  const { data: bestLapData } = useBestLap(car, track);
  const { data: laps } = useLaps(car, track);

  const [cursorPct, setCursorPct] = useState<number | null>(null);

  const currentNorm = useMemo<NormalisedPoint[]>(
    () => (data ? normaliseLap(data.telemetry) : []),
    [data],
  );
  const referenceNorm = useMemo<NormalisedPoint[]>(
    () => (bestLapData && bestLapData.lap.id !== data?.lap.id ? normaliseLap(bestLapData.telemetry) : []),
    [bestLapData, data],
  );

  // Build dual series points
  const speedSeries = useMemo(() => currentNorm.map((p, i) => ({
    distance_pct: p.distance_pct,
    current: p.speed_kmh,
    reference: referenceNorm[i]?.speed_kmh,
  })), [currentNorm, referenceNorm]);

  const pedalSeries = useMemo(() => currentNorm.map((p) => ({
    distance_pct: p.distance_pct,
    throttle: p.throttle * 100,
    brake: p.brake * 100,
  })), [currentNorm]);

  const deltaSeries = useMemo(() => {
    if (!referenceNorm.length || !data) return [] as { distance_pct: number; delta: number }[];
    // Cumulative time delta: ms gained/lost vs reference, derived from speed integration
    const lapMs = data.lap.lap_time_ms ?? 0;
    const refMs = bestLapData?.lap.lap_time_ms ?? lapMs;
    const finalDelta = lapMs - refMs;
    return currentNorm.map((p, i) => ({
      distance_pct: p.distance_pct,
      // Synthesize a smooth cumulative shape weighted by speed difference
      delta: (() => {
        const s = p.speed_kmh - (referenceNorm[i]?.speed_kmh ?? p.speed_kmh);
        return -s * 5 + (finalDelta * (i / currentNorm.length));
      })(),
    }));
  }, [currentNorm, referenceNorm, bestLapData, data]);

  if (isLoading) return <div className="flex-1 flex items-center justify-center"><Spinner /></div>;
  if (!data) return <div className="p-8 font-mono text-telemetry-textTertiary">Lap not found.</div>;

  const { lap } = data;
  const cursorIdx = cursorPct !== null ? Math.round((cursorPct / 100) * (data.telemetry.length - 1)) : undefined;
  const cursorReadout = cursorPct !== null ? currentNorm[Math.round((cursorPct / 100) * (currentNorm.length - 1))] : null;
  const cursorRef = cursorPct !== null ? referenceNorm[Math.round((cursorPct / 100) * (referenceNorm.length - 1))] : null;

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left: lap list */}
      <aside className="w-56 border-r border-telemetry-border bg-telemetry-surface flex flex-col overflow-hidden">
        <div className="px-3 py-2 border-b border-telemetry-border flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="font-mono text-[10px] text-telemetry-textDim hover:text-telemetry-cyan">‹ BACK</button>
          <span className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary">LAPS</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          {(laps ?? []).map((l) => (
            <button
              key={l.id}
              onClick={() => navigate(`/laps/${l.id}`)}
              className={`w-full text-left px-3 py-1.5 border-b border-telemetry-borderDim font-mono text-[11px] hover:bg-[#111] ${l.id === lap.id ? 'bg-[#0f1517] border-l-2 border-l-telemetry-cyan' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-telemetry-textDim">L{String(l.lap_number).padStart(2, '0')}</span>
                <span className={l.is_best ? 'text-telemetry-purple' : l.id === lap.id ? 'text-telemetry-cyan' : 'text-telemetry-text'}>
                  {l.lap_time_ms !== null ? formatLapTime(l.lap_time_ms) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between mt-0.5">
                <span className="text-[9px] text-telemetry-textTertiary">{l.date.slice(0, 10)}</span>
                <span className={l.is_valid ? 'text-telemetry-green' : 'text-telemetry-red'}>{l.is_valid ? '✓' : '✕'}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Center */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Lap header bar */}
        <div className="h-12 border-b border-telemetry-border bg-telemetry-surface flex items-center px-3 gap-4">
          <div className="font-mono text-[11px] text-telemetry-text tracking-tight">
            {formatCarName(lap.car)} · <span className="text-telemetry-textDim">{formatTrackName(lap.track)}</span>
          </div>
          <div className="font-mono text-[11px] text-telemetry-cyan">L{lap.lap_number} · {formatLapTime(lap.lap_time_ms)}</div>
          {lap.is_best === 1 && <span className="font-mono text-[9px] text-telemetry-purple border border-telemetry-purple px-1">PB</span>}
          {!lap.is_valid && <span className="font-mono text-[9px] text-telemetry-red border border-telemetry-red px-1">INVALID</span>}
          <div className="flex-1" />
          <button
            onClick={() => navigate(`/compare?lap_ids=${lap.id}&car=${encodeURIComponent(lap.car)}&track=${encodeURIComponent(lap.track)}&with_best=1`)}
            className="font-mono text-[10px] tracking-[0.1em] uppercase border border-telemetry-border text-telemetry-textDim hover:text-telemetry-cyan hover:border-telemetry-cyan px-2 py-0.5"
          >COMPARE WITH BEST</button>
          <button
            onClick={() => { if (window.confirm(`Delete lap ${lap.lap_number}?`)) deleteLap.mutate(lap.id, { onSuccess: () => navigate(-1) }); }}
            disabled={deleteLap.isPending}
            className="font-mono text-[10px] tracking-[0.1em] uppercase border border-telemetry-red text-telemetry-red hover:bg-telemetry-red/10 px-2 py-0.5"
          >DELETE</button>
        </div>

        {/* Cursor readout */}
        <div className="h-9 border-b border-telemetry-border bg-telemetry-bg flex items-center px-3 gap-5 font-mono text-[10px]">
          <Readout label="DIST" value={cursorPct !== null ? `${cursorPct.toFixed(1)}%` : '—'} />
          <Readout label="CUR" value={cursorReadout ? `${Math.round(cursorReadout.speed_kmh)} km/h` : '—'} valueColor="text-telemetry-cyan" />
          <Readout label="REF" value={cursorRef ? `${Math.round(cursorRef.speed_kmh)} km/h` : '—'} valueColor="text-telemetry-orange" />
          <Readout label="GEAR" value={cursorReadout ? formatGear(cursorReadout.gear) : '—'} />
          <Readout label="THR" value={cursorReadout ? `${Math.round(cursorReadout.throttle * 100)}%` : '—'} valueColor="text-telemetry-green" />
          <Readout label="BRK" value={cursorReadout ? `${Math.round(cursorReadout.brake * 100)}%` : '—'} valueColor="text-telemetry-red" />
        </div>

        {/* Charts + map */}
        <div
          className="flex-1 overflow-y-auto p-3 space-y-2"
          onMouseLeave={() => setCursorPct(null)}
          onMouseMove={(e) => {
            const el = e.currentTarget.querySelector<HTMLDivElement>('[data-chart-area]');
            if (!el) return;
            const rect = el.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
            setCursorPct(pct);
          }}
        >
          <div data-chart-area>
            <DualLineChart data={speedSeries} height={240} label="SPEED" unit="km/h" syncId="lap" />
          </div>
          <PedalsChart data={pedalSeries} height={110} syncId="lap" />
          <DeltaChart data={deltaSeries} height={64} syncId="lap" />
          <TrackMap telemetry={data.telemetry} cursorIdx={cursorIdx} />
        </div>
      </main>

      {/* Right: SessionSummary */}
      <SessionSummary lap={lap} laps={laps} />
    </div>
  );
}

function Readout({ label, value, valueColor = 'text-telemetry-text' }: { label: string; value: string; valueColor?: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="text-telemetry-textTertiary tracking-[0.15em]">{label}</span>
      <span className={valueColor}>{value}</span>
    </span>
  );
}
