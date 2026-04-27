import React, { useMemo } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts';
import type { CompareLap } from '../../types';
import type { ChannelConfig } from '../../utils/channels';
import { LAP_COLORS } from '../../utils/channels';
import { formatLapTime } from '../../utils/format';

interface Props {
  laps: CompareLap[];
  channel: ChannelConfig;
  syncId?: string;
}

export default function CompareChart({ laps, channel, syncId }: Props) {
  const mergedData = useMemo(() => {
    if (!laps.length || !laps[0].data.length) return [];
    return laps[0].data.map((_, i) => {
      const point: Record<string, number> = { distance_pct: laps[0].data[i].distance_pct };
      laps.forEach((lap, lapIdx) => {
        const val = lap.data[i]?.[channel.key as keyof typeof lap.data[0]];
        point[`lap_${lapIdx}`] = typeof val === 'number' ? val : 0;
      });
      return point;
    });
  }, [laps, channel.key]);

  return (
    <div className="glass-card p-4 mb-4">
      <h3 className="text-[10px] font-bold text-surface-500 uppercase tracking-[0.15em] mb-3">
        {channel.label} {channel.unit && `(${channel.unit})`}
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={mergedData} syncId={syncId} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1C1F2E" />
          <XAxis
            dataKey="distance_pct"
            stroke="#353A4D"
            tick={{ fontSize: 10, fill: '#6B7280' }}
            tickFormatter={(v: number) => `${v.toFixed(0)}%`}
          />
          <YAxis
            stroke="#353A4D"
            tick={{ fontSize: 10, fill: '#6B7280' }}
            domain={channel.min !== undefined && channel.max !== undefined ? [channel.min, channel.max] : ['auto', 'auto']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#141620',
              border: '1px solid #272B3B',
              borderRadius: '0.75rem',
              boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
              fontSize: 12,
            }}
            labelFormatter={(v: any) => `Distance: ${Number(v).toFixed(1)}%`}
          />
          <Legend wrapperStyle={{ fontSize: 11, opacity: 0.7 }} />
          {laps.map((lap, idx) => (
            <Line
              key={lap.lapId}
              type="monotone"
              dataKey={`lap_${idx}`}
              stroke={LAP_COLORS[idx % LAP_COLORS.length]}
              dot={false}
              strokeWidth={1.5}
              name={`Lap ${lap.lapId} (${formatLapTime(lap.lap_time_ms)})`}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
