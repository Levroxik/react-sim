import React, { useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useLaps, useDeleteLap } from '../../api/hooks';
import { formatCarName, formatTrackName, formatLapTime } from '../../utils/format';
import Spinner from '../common/Spinner';
import EmptyState from '../common/EmptyState';
import SessionCalendar from './SessionCalendar';
import type { Lap } from '../../types';

interface SessionGroup {
  sessionId: number;
  car: string;
  track: string;
  laps: Lap[];
  bestLapMs: number | null;
  bestLapId: number | null;
  date: string;
  timeLabel: string;
  validLaps: number;
}

function buildSessions(laps: Lap[]): SessionGroup[] {
  const map = new Map<number, SessionGroup>();
  for (const lap of laps) {
    let g = map.get(lap.session_id);
    if (!g) {
      const t = new Date(lap.date);
      g = {
        sessionId: lap.session_id,
        car: lap.car,
        track: lap.track,
        laps: [],
        bestLapMs: null,
        bestLapId: null,
        date: lap.date.slice(0, 10),
        timeLabel: !isNaN(t.getTime())
          ? `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`
          : '--:--',
        validLaps: 0,
      };
      map.set(lap.session_id, g);
    }
    g.laps.push(lap);
    if (lap.is_valid) g.validLaps++;
    if (lap.is_valid && lap.lap_time_ms !== null) {
      if (g.bestLapMs === null || lap.lap_time_ms < g.bestLapMs) {
        g.bestLapMs = lap.lap_time_ms;
        g.bestLapId = lap.id;
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => (a.date < b.date ? 1 : -1));
}

export default function LapListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const view = searchParams.get('view') === 'calendar' ? 'calendar' : 'list';
  const car = searchParams.get('car') || undefined;
  const track = searchParams.get('track') || undefined;
  const { data: laps, isLoading } = useLaps(car, track);
  const deleteLap = useDeleteLap();

  const sessions = useMemo(() => buildSessions(laps ?? []), [laps]);

  if (isLoading) return <div className="flex-1 flex items-center justify-center"><Spinner /></div>;
  if (!laps?.length) return <div className="flex-1 flex items-center justify-center"><EmptyState message="No laps recorded yet. Start a session in Assetto Corsa." /></div>;

  const setView = (v: 'list' | 'calendar') => {
    const next = new URLSearchParams(searchParams);
    if (v === 'calendar') next.set('view', 'calendar');
    else next.delete('view');
    setSearchParams(next);
  };

  const handleSelectDay = (dayLaps: Lap[]) => {
    if (dayLaps.length === 0) return;
    // Jump to the best lap of the day
    let best: Lap = dayLaps[0];
    for (const l of dayLaps) {
      if (l.is_valid && l.lap_time_ms !== null) {
        if (best.lap_time_ms === null || (l.lap_time_ms < (best.lap_time_ms ?? Infinity))) best = l;
      }
    }
    navigate(`/laps/${best.id}`);
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left column: 280px */}
      <aside className="w-[280px] border-r border-telemetry-border bg-telemetry-surface flex flex-col overflow-hidden">
        <div className="px-3 py-2 border-b border-telemetry-border flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.15em] text-telemetry-textTertiary uppercase">SESSIONS</span>
          <div className="flex">
            <button
              onClick={() => setView('list')}
              className={`px-2 py-0.5 font-mono text-[9px] tracking-[0.1em] border ${view === 'list' ? 'border-telemetry-cyan text-telemetry-cyan' : 'border-telemetry-border text-telemetry-textDim hover:text-telemetry-text'}`}
            >LIST</button>
            <button
              onClick={() => setView('calendar')}
              className={`px-2 py-0.5 font-mono text-[9px] tracking-[0.1em] border-t border-r border-b ${view === 'calendar' ? 'border-telemetry-cyan text-telemetry-cyan' : 'border-telemetry-border text-telemetry-textDim hover:text-telemetry-text'}`}
            >CAL</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {view === 'list' ? (
            sessions.map((s) => (
              <button
                key={s.sessionId}
                onClick={() => s.bestLapId !== null && navigate(`/laps/${s.bestLapId}`)}
                className="w-full text-left px-3 py-2 border-b border-telemetry-borderDim hover:bg-[#111] transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-telemetry-textDim">{s.date}</span>
                  <span className="font-mono text-[9px] text-telemetry-textTertiary">{s.timeLabel}</span>
                </div>
                <div className="font-mono text-xs text-telemetry-text mt-1 truncate">{formatTrackName(s.track)}</div>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-[10px] text-telemetry-textDim truncate max-w-[140px]">{formatCarName(s.car)}</span>
                  <span className="font-mono text-[11px] text-telemetry-cyan">
                    {s.bestLapMs !== null ? formatLapTime(s.bestLapMs) : '—'}
                  </span>
                </div>
                <div className="font-mono text-[9px] text-telemetry-textTertiary mt-0.5">
                  {s.validLaps}/{s.laps.length} VALID
                </div>
              </button>
            ))
          ) : null}
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto p-4">
        {view === 'calendar' ? (
          <div className="max-w-3xl">
            <SessionCalendar laps={laps} onSelectDay={handleSelectDay} />
          </div>
        ) : (
          <div className="bg-telemetry-surface border border-telemetry-border">
            <div className="px-3 py-2 border-b border-telemetry-border font-mono text-[10px] tracking-[0.15em] text-telemetry-textTertiary uppercase flex items-center justify-between">
              <span>ALL LAPS · {laps.length}</span>
              {(car || track) && (
                <button onClick={() => navigate('/laps')} className="text-telemetry-cyan hover:underline">CLEAR FILTER</button>
              )}
            </div>
            <table className="w-full font-mono text-[11px]">
              <thead>
                <tr className="text-telemetry-textTertiary text-[9px] tracking-[0.15em]">
                  <th className="text-left px-3 py-1.5 border-b border-telemetry-borderDim">DATE</th>
                  <th className="text-left px-3 py-1.5 border-b border-telemetry-borderDim">TRACK</th>
                  <th className="text-left px-3 py-1.5 border-b border-telemetry-borderDim">CAR</th>
                  <th className="text-right px-3 py-1.5 border-b border-telemetry-borderDim">LAP</th>
                  <th className="text-right px-3 py-1.5 border-b border-telemetry-borderDim">TIME</th>
                  <th className="text-center px-3 py-1.5 border-b border-telemetry-borderDim">VALID</th>
                  <th className="px-3 py-1.5 border-b border-telemetry-borderDim"></th>
                </tr>
              </thead>
              <tbody>
                {laps.map((lap) => (
                  <tr
                    key={lap.id}
                    onClick={() => navigate(`/laps/${lap.id}`)}
                    className="cursor-pointer hover:bg-[#111] border-b border-telemetry-borderDim group"
                  >
                    <td className="px-3 py-1.5 text-telemetry-textDim">{lap.date.slice(0, 10)}</td>
                    <td className="px-3 py-1.5 text-telemetry-text">{formatTrackName(lap.track)}</td>
                    <td className="px-3 py-1.5 text-telemetry-textDim">{formatCarName(lap.car)}</td>
                    <td className="px-3 py-1.5 text-right text-telemetry-textDim">{lap.lap_number}</td>
                    <td className={`px-3 py-1.5 text-right ${lap.is_best ? 'text-telemetry-purple' : 'text-telemetry-cyan'}`}>
                      {lap.lap_time_ms !== null ? formatLapTime(lap.lap_time_ms) : '—'}
                    </td>
                    <td className="px-3 py-1.5 text-center">
                      <span className={lap.is_valid ? 'text-telemetry-green' : 'text-telemetry-red'}>
                        {lap.is_valid ? '✓' : '✕'}
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => { if (window.confirm(`Delete lap ${lap.lap_number}?`)) deleteLap.mutate(lap.id); }}
                        className="opacity-0 group-hover:opacity-100 text-telemetry-textTertiary hover:text-telemetry-red"
                      >✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
