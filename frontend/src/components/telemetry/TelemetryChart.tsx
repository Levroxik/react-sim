import React from 'react';
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip,
} from 'recharts';

export interface DualSeriesPoint {
  distance_pct: number;
  current?: number;
  reference?: number;
}

interface DualLineProps {
  data: DualSeriesPoint[];
  height: number;
  label: string;
  unit?: string;
  domain?: [number | string, number | string];
  syncId?: string;
  yTickCount?: number;
}

export function DualLineChart({ data, height, label, unit, domain, syncId, yTickCount = 4 }: DualLineProps) {
  return (
    <div className="bg-telemetry-surface border border-telemetry-border">
      <div className="px-3 py-1 border-b border-telemetry-border flex items-center justify-between">
        <span className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">
          {label}{unit ? ` · ${unit}` : ''}
        </span>
        <div className="flex gap-3 font-mono text-[9px]">
          <span className="text-telemetry-cyan">— CUR</span>
          <span className="text-telemetry-orange">— REF</span>
        </div>
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} syncId={syncId} margin={{ top: 6, right: 8, bottom: 4, left: 4 }}>
            <CartesianGrid stroke="#161616" strokeDasharray="0" />
            <XAxis dataKey="distance_pct" stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} tickFormatter={(v) => `${Math.round(v)}%`} />
            <YAxis stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} domain={domain ?? ['auto', 'auto']} tickCount={yTickCount} width={36} />
            <Tooltip
              contentStyle={{ backgroundColor: '#0c0c0c', border: '1px solid #1f1f1f', borderRadius: 0, fontFamily: 'JetBrains Mono', fontSize: 11 }}
              labelFormatter={(v: any) => `${Number(v).toFixed(1)}%`}
              formatter={(v: any, name: any) => [Number(v).toFixed(2), name === 'current' ? 'CUR' : 'REF']}
            />
            <Line type="monotone" dataKey="current" stroke="#00e5ff" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="reference" stroke="#ff8a3d" strokeWidth={1} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface PedalsPoint {
  distance_pct: number;
  throttle: number;
  brake: number;
}

export function PedalsChart({ data, height = 110, syncId }: { data: PedalsPoint[]; height?: number; syncId?: string }) {
  return (
    <div className="bg-telemetry-surface border border-telemetry-border">
      <div className="px-3 py-1 border-b border-telemetry-border flex items-center justify-between">
        <span className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">PEDALS · %</span>
        <div className="flex gap-3 font-mono text-[9px]">
          <span className="text-telemetry-green">— THR</span>
          <span className="text-telemetry-red">— BRK</span>
        </div>
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} syncId={syncId} margin={{ top: 6, right: 8, bottom: 4, left: 4 }}>
            <CartesianGrid stroke="#161616" />
            <XAxis dataKey="distance_pct" stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} tickFormatter={(v) => `${Math.round(v)}%`} />
            <YAxis stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} domain={[0, 100]} width={36} />
            <Tooltip
              contentStyle={{ backgroundColor: '#0c0c0c', border: '1px solid #1f1f1f', borderRadius: 0, fontFamily: 'JetBrains Mono', fontSize: 11 }}
              labelFormatter={(v: any) => `${Number(v).toFixed(1)}%`}
            />
            <Area type="monotone" dataKey="throttle" stroke="#4ade80" fill="#4ade80" fillOpacity={0.25} strokeWidth={1} isAnimationActive={false} />
            <Area type="monotone" dataKey="brake" stroke="#ef4444" fill="#ef4444" fillOpacity={0.25} strokeWidth={1} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface DeltaPoint {
  distance_pct: number;
  delta: number; // ms cumulative
}

export function DeltaChart({ data, height = 64, syncId }: { data: DeltaPoint[]; height?: number; syncId?: string }) {
  return (
    <div className="bg-telemetry-surface border border-telemetry-border">
      <div className="px-3 py-1 border-b border-telemetry-border flex items-center justify-between">
        <span className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">Δ CUMULATIVE · s</span>
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} syncId={syncId} margin={{ top: 4, right: 8, bottom: 2, left: 4 }}>
            <CartesianGrid stroke="#161616" />
            <XAxis dataKey="distance_pct" stroke="#1f1f1f" tick={false} />
            <YAxis stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} width={36} tickFormatter={(v) => (v / 1000).toFixed(2)} />
            <Tooltip
              contentStyle={{ backgroundColor: '#0c0c0c', border: '1px solid #1f1f1f', borderRadius: 0, fontFamily: 'JetBrains Mono', fontSize: 11 }}
              formatter={(v: any) => [`${(Number(v) / 1000).toFixed(3)}s`, 'Δ']}
              labelFormatter={(v: any) => `${Number(v).toFixed(1)}%`}
            />
            <Area type="monotone" dataKey="delta" stroke="#00e5ff" fill="#00e5ff" fillOpacity={0.15} strokeWidth={1} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// Legacy multi-channel chart kept for backward compatibility (Compare page may use it)
interface LegacyProps {
  data: Record<string, number>[];
  channels: { key: string; label: string; color: string; unit?: string; min?: number; max?: number }[];
  xKey: string;
  syncId?: string;
  xFormatter?: (v: number) => string;
}

export default function TelemetryChart({ data, channels, xKey, syncId, xFormatter }: LegacyProps) {
  if (!channels.length) return null;
  return (
    <div className="bg-telemetry-surface border border-telemetry-border mb-2">
      <div className="px-3 py-1 border-b border-telemetry-border flex gap-3 font-mono text-[9px]">
        {channels.map((c) => (
          <span key={c.key} style={{ color: c.color }}>— {c.label.toUpperCase()}</span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} syncId={syncId} margin={{ top: 6, right: 8, bottom: 4, left: 4 }}>
          <CartesianGrid stroke="#161616" />
          <XAxis dataKey={xKey} stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} tickFormatter={xFormatter} />
          <YAxis stroke="#1f1f1f" tick={{ fontSize: 9, fill: '#555' }} width={36} />
          <Tooltip
            contentStyle={{ backgroundColor: '#0c0c0c', border: '1px solid #1f1f1f', borderRadius: 0, fontFamily: 'JetBrains Mono', fontSize: 11 }}
            labelFormatter={(v: any) => xFormatter ? xFormatter(Number(v)) : String(v)}
          />
          {channels.map((ch) => (
            <Line key={ch.key} type="monotone" dataKey={ch.key} stroke={ch.color} strokeWidth={1.2} dot={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
