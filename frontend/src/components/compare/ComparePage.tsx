import React, { useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useCompare, useBestLap } from '../../api/hooks';
import { formatLapTime, formatCarName } from '../../utils/format';
import { transformTelemetry } from '../../utils/transform';
import Spinner from '../common/Spinner';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';

const LAP_COLORS = ['#00e5ff', '#ff8a3d', '#4ade80', '#fbbf24', '#a855f7'];

interface ChannelDef { key: string; label: string; unit?: string; min?: number; max?: number }
const CHANNELS: ChannelDef[] = [
  { key: 'speed_kmh', label: 'SPEED', unit: 'km/h', min: 0 },
  { key: 'throttle', label: 'THROTTLE', unit: '%', min: 0, max: 100 },
  { key: 'brake', label: 'BRAKE', unit: '%', min: 0, max: 100 },
  { key: 'rpm', label: 'RPM' },
  { key: 'g_lat', label: 'G LAT', unit: 'g' },
  { key: 'gear', label: 'GEAR' },
];

export default function ComparePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawIds = searchParams.get('lap_ids') || '';
  const withBest = searchParams.get('with_best') === '1';
  const car = searchParams.get('car') || undefined;
  const track = searchParams.get('track') || undefined;
  const lapIds = rawIds.split(',').map(Number).filter((n) => !isNaN(n) && n > 0);
  const { data: bestData } = useBestLap(withBest ? car : undefined, withBest ? track : undefined);
  const allIds = Array.from(new Set([...(withBest && bestData?.lap?.id ? [bestData.lap.id] : []), ...lapIds]));
  const { data, isLoading, error } = useCompare(allIds);

  const transformed = useMemo(() =>
    data?.laps?.map((l) => ({ ...l, data: transformTelemetry(l.data) })) ?? [],
    [data],
  );

  if (isLoading) return <div className="flex-1 flex items-center justify-center"><Spinner /></div>;
  if (error || !transformed.length) {
    return (
      <div className="flex-1 flex items-center justify-center font-mono text-[11px] text-telemetry-textTertiary">
        {allIds.length < 2 ? 'Select at least 2 laps to compare.' : 'Failed to load comparison data.'}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-3 bg-telemetry-bg">
      {/* Lap legend */}
      <div className="bg-telemetry-surface border border-telemetry-border mb-3">
        <div className="px-3 py-1.5 border-b border-telemetry-border flex items-center justify-between">
          <span className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">
            COMPARISON · {transformed.length} LAPS
          </span>
          <button
            onClick={() => navigate(-1)}
            className="font-mono text-[10px] text-telemetry-textDim hover:text-telemetry-cyan tracking-[0.1em]"
          >‹ BACK</button>
        </div>
        <div className="grid grid-cols-5 gap-px">
          {transformed.map((lap, idx) => (
            <div key={lap.lapId} className="bg-telemetry-surface p-2 border-r border-telemetry-borderDim last:border-r-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2" style={{ backgroundColor: LAP_COLORS[idx % LAP_COLORS.length] }} />
                <span className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary">LAP {lap.lapId}</span>
              </div>
              <div className="font-mono text-sm" style={{ color: LAP_COLORS[idx % LAP_COLORS.length] }}>
                {formatLapTime(lap.lap_time_ms)}
              </div>
              <div className="font-mono text-[9px] text-telemetry-textDim mt-0.5 truncate">{formatCarName(lap.car)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-2 gap-3">
        {CHANNELS.map((ch) => {
          const merged = transformed[0].data.map((p, i) => {
            const point: Record<string, number> = { distance_pct: p.distance_pct };
            transformed.forEach((lap, lapIdx) => {
              const v = (lap.data[i] as any)?.[ch.key];
              point[`lap_${lapIdx}`] = typeof v === 'number' ? v : 0;
            });
            return point;
          });
          return (
            <div key={ch.key} className="bg-telemetry-surface border border-telemetry-border">
              <div className="px-3 py-1 border-b border-telemetry-border font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">
                {ch.label}{ch.unit ? ` · ${ch.unit}` : ''}
              </div>
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={merged} syncId="cmp" margin={{ top: 6, right: 8, bottom: 4, left: 4 }}>
                    <CartesianGrid stroke="#161616" />
                    <XAxis dataKey="distance_pct" stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} tickFormatter={(v) => `${Math.round(v)}%`} />
                    <YAxis stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} domain={ch.min !== undefined && ch.max !== undefined ? [ch.min, ch.max] : ['auto', 'auto']} width={36} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0c0c0c', border: '1px solid #1f1f1f', borderRadius: 0, fontFamily: 'JetBrains Mono', fontSize: 11 }}
                      labelFormatter={(v: any) => `${Number(v).toFixed(1)}%`}
                    />
                    {transformed.map((lap, idx) => (
                      <Line
                        key={lap.lapId}
                        type="monotone"
                        dataKey={`lap_${idx}`}
                        stroke={LAP_COLORS[idx % LAP_COLORS.length]}
                        strokeWidth={1.2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
