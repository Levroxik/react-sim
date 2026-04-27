import React, { useState, useMemo } from 'react';
import type { Lap } from '../../types';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

interface DayData {
  laps: Lap[];
  bestMs: number | null;
  pb: boolean;
}

interface Props {
  laps: Lap[];
  onSelectDay: (laps: Lap[]) => void;
}

function dateKey(raw: string): string {
  return (raw || '').slice(0, 10);
}

export default function SessionCalendar({ laps, onSelectDay }: Props) {
  const [view, setView] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const { year, month } = view;

  // Compute PB across all laps for delta classification
  const overallPb = useMemo(() => {
    let pb: number | null = null;
    for (const l of laps) {
      if (l.is_valid && l.lap_time_ms !== null) {
        if (pb === null || l.lap_time_ms < pb) pb = l.lap_time_ms;
      }
    }
    return pb;
  }, [laps]);

  // Group laps by day
  const dayMap = useMemo(() => {
    const m = new Map<string, DayData>();
    for (const lap of laps) {
      const k = dateKey(lap.date);
      let d = m.get(k);
      if (!d) {
        d = { laps: [], bestMs: null, pb: false };
        m.set(k, d);
      }
      d.laps.push(lap);
      if (lap.is_valid && lap.lap_time_ms !== null) {
        if (d.bestMs === null || lap.lap_time_ms < d.bestMs) d.bestMs = lap.lap_time_ms;
        if (overallPb !== null && lap.lap_time_ms === overallPb) d.pb = true;
      }
    }
    return m;
  }, [laps, overallPb]);

  // Build cells (Mon-first grid)
  const firstDay = new Date(year, month, 1);
  const firstWeekday = (firstDay.getDay() + 6) % 7; // shift Sun=0 → Mon=0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: { day: number; key: string; inMonth: boolean }[] = [];
  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = firstWeekday - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const m = month === 0 ? 11 : month - 1;
    const y = month === 0 ? year - 1 : year;
    cells.push({ day: d, key: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, key: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, inMonth: true });
  }
  let trail = 1;
  while (cells.length < 42) {
    const m = month === 11 ? 0 : month + 1;
    const y = month === 11 ? year + 1 : year;
    cells.push({ day: trail, key: `${y}-${String(m + 1).padStart(2, '0')}-${String(trail).padStart(2, '0')}`, inMonth: false });
    trail++;
  }

  // Month summary
  const monthSummary = useMemo(() => {
    let sessionDays = 0;
    let totalLaps = 0;
    let pbCount = 0;
    const sessionIds = new Set<number>();
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    for (const [k, v] of Array.from(dayMap.entries())) {
      if (!k.startsWith(monthPrefix)) continue;
      sessionDays++;
      totalLaps += v.laps.length;
      if (v.pb) pbCount++;
      for (const l of v.laps) sessionIds.add(l.session_id);
    }
    return { sessionDays, sessions: sessionIds.size, totalLaps, pbCount };
  }, [dayMap, year, month]);

  const nav = (dir: -1 | 1) => {
    setView((v) => {
      let { year, month } = v;
      month += dir;
      if (month < 0) { month = 11; year--; }
      else if (month > 11) { month = 0; year++; }
      return { year, month };
    });
  };

  return (
    <div className="bg-telemetry-surface border border-telemetry-border">
      {/* Month header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-telemetry-border">
        <div className="font-mono text-[11px] tracking-[0.15em] text-telemetry-text uppercase">
          {MONTHS[month]} {year}
        </div>
        <div className="flex gap-1">
          <button onClick={() => nav(-1)} className="w-6 h-6 border border-telemetry-border text-telemetry-textDim hover:text-telemetry-cyan hover:border-telemetry-cyan font-mono text-xs">‹</button>
          <button onClick={() => nav(1)} className="w-6 h-6 border border-telemetry-border text-telemetry-textDim hover:text-telemetry-cyan hover:border-telemetry-cyan font-mono text-xs">›</button>
        </div>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 border-b border-telemetry-border">
        {DAYS.map((d) => (
          <div key={d} className="px-2 py-1 text-center font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary border-r border-telemetry-borderDim last:border-r-0">
            {d}
          </div>
        ))}
      </div>

      {/* Cells */}
      <div className="grid grid-cols-7">
        {cells.map((cell, idx) => {
          const data = dayMap.get(cell.key);
          const dots: string[] = [];
          if (data) {
            for (const lap of data.laps.slice(0, 3)) {
              if (!lap.is_valid || lap.lap_time_ms === null) {
                dots.push('bg-telemetry-textTertiary');
              } else if (overallPb !== null) {
                const delta = lap.lap_time_ms - overallPb;
                if (delta < 100) dots.push('bg-telemetry-green');
                else if (delta < 1000) dots.push('bg-telemetry-amber');
                else dots.push('bg-telemetry-red');
              } else {
                dots.push('bg-telemetry-text');
              }
            }
          }
          const hasData = data && data.laps.length > 0;
          return (
            <button
              key={idx}
              onClick={() => data && onSelectDay(data.laps)}
              disabled={!hasData}
              className={`relative h-16 px-2 py-1.5 border-r border-b border-telemetry-borderDim text-left transition-colors ${
                !cell.inMonth ? 'opacity-30' : ''
              } ${hasData ? 'hover:bg-[#111] cursor-pointer' : 'cursor-default'} ${
                data?.pb ? 'border-l-2 border-l-telemetry-purple' : ''
              }`}
            >
              <span className={`font-mono text-xs ${hasData ? 'text-telemetry-text' : 'text-telemetry-textDim'}`}>
                {String(cell.day).padStart(2, '0')}
              </span>
              {dots.length > 0 && (
                <div className="flex gap-0.5 mt-1.5">
                  {dots.map((c, i) => (
                    <span key={i} className={`w-1.5 h-1.5 ${c}`} />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Month summary */}
      <div className="grid grid-cols-3 border-t border-telemetry-border">
        <SummaryCell label="SESSIONS" value={String(monthSummary.sessions)} />
        <SummaryCell label="LAPS" value={String(monthSummary.totalLaps)} />
        <SummaryCell label="PB DAYS" value={String(monthSummary.pbCount)} valueColor="text-telemetry-purple" />
      </div>
    </div>
  );
}

function SummaryCell({ label, value, valueColor = 'text-telemetry-text' }: { label: string; value: string; valueColor?: string }) {
  return (
    <div className="px-3 py-2 border-r border-telemetry-borderDim last:border-r-0">
      <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary">{label}</div>
      <div className={`font-mono text-lg ${valueColor}`}>{value}</div>
    </div>
  );
}
