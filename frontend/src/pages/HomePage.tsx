import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLaps } from '../api/hooks';
import { formatCarName, formatTrackName, formatLapTime } from '../utils/format';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';

interface ComboGroup {
  car: string;
  track: string;
  lapCount: number;
  bestTime: number | null;
  lastDate: string;
}

const DAY_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export default function HomePage() {
  const { data: laps, isLoading } = useLaps();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    if (!laps?.length) return null;
    const groupMap = new Map<string, ComboGroup>();
    let totalTimeMs = 0;
    const trackSet = new Set<string>();

    for (const lap of laps) {
      trackSet.add(lap.track);
      if (lap.lap_time_ms !== null) totalTimeMs += lap.lap_time_ms;
      const key = `${lap.car}|${lap.track}`;
      let g = groupMap.get(key);
      if (!g) {
        g = { car: lap.car, track: lap.track, lapCount: 0, bestTime: null, lastDate: lap.date };
        groupMap.set(key, g);
      }
      g.lapCount++;
      if (lap.date > g.lastDate) g.lastDate = lap.date;
      if (lap.lap_time_ms !== null && lap.is_valid) {
        if (g.bestTime === null || lap.lap_time_ms < g.bestTime) g.bestTime = lap.lap_time_ms;
      }
    }
    const groups = Array.from(groupMap.values()).sort((a, b) =>
      a.bestTime === null ? 1 : b.bestTime === null ? -1 : a.bestTime - b.bestTime,
    );

    // Last 7 days bucket
    const now = new Date();
    const buckets: { label: string; dayKey: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayKey = d.toISOString().slice(0, 10);
      const labelIdx = (d.getDay() + 6) % 7;
      buckets.push({ label: DAY_LABELS[labelIdx], dayKey, count: 0 });
    }
    const keyIdx = new Map(buckets.map((b, i) => [b.dayKey, i]));
    for (const lap of laps) {
      const dayKey = (lap.date || '').slice(0, 10);
      const idx = keyIdx.get(dayKey);
      if (idx !== undefined) buckets[idx].count++;
    }
    const maxFreq = Math.max(1, ...buckets.map((b) => b.count));

    const validLaps = laps.filter((l) => l.lap_time_ms !== null && l.is_valid).sort((a, b) => a.id - b.id);
    let improvementMs: number | null = null;
    if (validLaps.length >= 4) {
      const half = Math.floor(validLaps.length / 2);
      const firstBest = Math.min(...validLaps.slice(0, half).map((l) => l.lap_time_ms!));
      const lastBest = Math.min(...validLaps.slice(half).map((l) => l.lap_time_ms!));
      improvementMs = lastBest - firstBest;
    }

    return {
      groups, buckets, maxFreq,
      totalLaps: laps.length,
      uniqueTracks: trackSet.size,
      totalTimeMs,
      improvementMs,
      validLaps: laps.filter((l) => l.is_valid).length,
    };
  }, [laps]);

  if (isLoading) return <div className="flex-1 flex items-center justify-center"><Spinner /></div>;
  if (!laps?.length || !stats) return <div className="flex-1 flex items-center justify-center"><EmptyState message="No laps yet. Start a session." /></div>;

  const totalHours = Math.floor(stats.totalTimeMs / 3_600_000);
  const totalMinutes = Math.floor((stats.totalTimeMs % 3_600_000) / 60_000);

  return (
    <div className="flex-1 overflow-auto p-4 grid grid-cols-12 gap-3 bg-telemetry-bg">
      {/* Top KPI row */}
      <Stat label="TOTAL LAPS" value={String(stats.totalLaps)} colSpan={3} />
      <Stat label="VALID LAPS" value={`${stats.validLaps} / ${stats.totalLaps}`} colSpan={3} />
      <Stat label="UNIQUE TRACKS" value={String(stats.uniqueTracks)} colSpan={3} />
      <Stat label="TOTAL TIME" value={`${totalHours}h ${totalMinutes}m`} colSpan={3} />

      {/* Activity */}
      <Panel title="ACTIVITY · LAST 7 DAYS" colSpan={8}>
        <div className="grid grid-cols-7 gap-2 p-3">
          {stats.buckets.map((b, i) => {
            const ratio = b.count / stats.maxFreq;
            const isToday = i === stats.buckets.length - 1;
            return (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <div className="w-full h-20 bg-telemetry-borderDim relative flex items-end overflow-hidden">
                  <div
                    className={`w-full transition-[height] ${isToday ? 'bg-telemetry-cyan' : 'bg-telemetry-text'}`}
                    style={{ height: `${Math.max(ratio * 100, b.count > 0 ? 8 : 0)}%`, opacity: isToday ? 1 : 0.7 }}
                  />
                  {b.count > 0 && (
                    <span className="absolute top-1 left-1/2 -translate-x-1/2 font-mono text-[10px] text-telemetry-text">
                      {b.count}
                    </span>
                  )}
                </div>
                <span className={`font-mono text-[9px] tracking-[0.15em] ${isToday ? 'text-telemetry-cyan' : 'text-telemetry-textTertiary'}`}>
                  {b.label}
                </span>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Trend */}
      <Panel title="TREND" colSpan={4}>
        <div className="p-3 space-y-3">
          <Row label="AVG IMPROVEMENT" value={
            stats.improvementMs === null
              ? '—'
              : `${stats.improvementMs > 0 ? '+' : ''}${(stats.improvementMs / 1000).toFixed(3)}s`
          } valueColor={stats.improvementMs !== null && stats.improvementMs < 0 ? 'text-telemetry-green' : 'text-telemetry-red'} />
          <Row label="VALID RATIO" value={`${Math.round((stats.validLaps / stats.totalLaps) * 100)}%`} />
          <Row label="SETUPS" value={String(stats.groups.length)} />
        </div>
      </Panel>

      {/* Combos table */}
      <Panel title={`CAR · TRACK COMBOS · ${stats.groups.length}`} colSpan={12}>
        <table className="w-full font-mono text-[11px]">
          <thead>
            <tr className="text-telemetry-textTertiary text-[9px] tracking-[0.15em]">
              <th className="text-left px-3 py-1.5 border-b border-telemetry-borderDim">CAR</th>
              <th className="text-left px-3 py-1.5 border-b border-telemetry-borderDim">TRACK</th>
              <th className="text-right px-3 py-1.5 border-b border-telemetry-borderDim">LAPS</th>
              <th className="text-right px-3 py-1.5 border-b border-telemetry-borderDim">BEST</th>
              <th className="text-right px-3 py-1.5 border-b border-telemetry-borderDim">LAST</th>
            </tr>
          </thead>
          <tbody>
            {stats.groups.map((g) => (
              <tr
                key={`${g.car}|${g.track}`}
                onClick={() => navigate(`/laps?car=${encodeURIComponent(g.car)}&track=${encodeURIComponent(g.track)}`)}
                className="cursor-pointer hover:bg-[#111] border-b border-telemetry-borderDim"
              >
                <td className="px-3 py-1.5 text-telemetry-text">{formatCarName(g.car)}</td>
                <td className="px-3 py-1.5 text-telemetry-textDim">{formatTrackName(g.track)}</td>
                <td className="px-3 py-1.5 text-right text-telemetry-textDim">{g.lapCount}</td>
                <td className="px-3 py-1.5 text-right text-telemetry-cyan">
                  {g.bestTime !== null ? formatLapTime(g.bestTime) : '—'}
                </td>
                <td className="px-3 py-1.5 text-right text-telemetry-textTertiary">{g.lastDate.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

const COL_SPAN: Record<number, string> = {
  3: 'col-span-3',
  4: 'col-span-4',
  6: 'col-span-6',
  8: 'col-span-8',
  12: 'col-span-12',
};

function Stat({ label, value, colSpan }: { label: string; value: string; colSpan: number }) {
  return (
    <div className={`${COL_SPAN[colSpan]} bg-telemetry-surface border border-telemetry-border p-3`}>
      <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary">{label}</div>
      <div className="font-mono text-2xl text-telemetry-text mt-1">{value}</div>
    </div>
  );
}

function Panel({ title, colSpan, children }: { title: string; colSpan: number; children: React.ReactNode }) {
  return (
    <div className={`${COL_SPAN[colSpan]} bg-telemetry-surface border border-telemetry-border`}>
      <div className="px-3 py-1.5 border-b border-telemetry-border font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">{title}</div>
      {children}
    </div>
  );
}

function Row({ label, value, valueColor = 'text-telemetry-text' }: { label: string; value: string; valueColor?: string }) {
  return (
    <div className="flex items-center justify-between font-mono text-[10px]">
      <span className="text-telemetry-textTertiary tracking-[0.1em]">{label}</span>
      <span className={`text-sm ${valueColor}`}>{value}</span>
    </div>
  );
}
